/* Topic 16 – Ipari robotok típusai, robotválasztás. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NBXRT1HBNF.md only (A2–A4, R1–R11, R42, error table H14, H15, H17, H19, H21–H23).
   Drawing convention in EVERY figure: circle = rotary joint (R), square = sliding joint (T); the letter stands inside.
   model(type, q) gives one 3D skeleton per robot (mm); the side and the top view are both projections of it.
   Arm sizes and joint limits are illustrative. */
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
  function row(kids) { return h("div", { class: "t16-row" }, kids); }
  // Hungarian number format: decimal comma, typographic minus, no "−0".
  function num(v, d) {
    var s = Math.abs(v).toFixed(d);
    return (v < 0 && Number(s) !== 0 ? "−" : "") + s.replace(".", ",");
  }
  function slider(ctx, label, min, max, step, val, fmt, on) {
    var out = h("b", { text: fmt(val) });
    var i = h("input", { type: "range", min: min, max: max, step: step, value: val, "aria-label": label, "aria-valuetext": fmt(val) });
    var s = {
      el: h("label", { class: "t16-sl" }, [h("span", {}, [label + ": ", out]), i]),
      set: function (v) { i.value = v; out.textContent = fmt(v); i.setAttribute("aria-valuetext", fmt(v)); }
    };
    i.addEventListener("input", function () { touch(ctx); s.set(Number(i.value)); on(Number(i.value)); });
    return s;
  }

  // SVG text is 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t16w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t16w *{box-sizing:border-box}" +
    ".t16w .t16-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t16w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t16w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t16w button:disabled{opacity:.45;cursor:default}" +
    ".t16w svg{display:block;width:100%;max-width:460px;height:auto;margin:0 auto}" +
    ".t16w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t16w .t16-sl{display:block;margin:6px 0;font-weight:600}" +
    ".t16w .t16-sl b{color:var(--accent)}" +
    ".t16w .t16-sl input{display:block;width:100%;height:44px;margin:0;accent-color:var(--accent);touch-action:pan-y}" +
    ".t16w .t16-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t16w .t16-box p{margin:0 0 4px}" +
    ".t16w .t16-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t16w .t16-lab{font-weight:700;margin:10px 0 2px}" +
    ".t16w .t16-ok{color:var(--good);font-weight:700}" +
    ".t16w .t16-no{color:var(--bad);font-weight:700}" +
    ".t16w .t16-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:8px;margin:8px 0}" +
    ".t16w .t16-cols button{width:100%;padding:6px 4px;font-size:14px}" +
    ".t16w .t16-four2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:8px 0}" +
    ".t16w dl{display:grid;grid-template-columns:auto 1fr;gap:4px 10px;margin:4px 0 8px}" +
    ".t16w .t16-sls{display:grid;grid-template-columns:1fr 1fr;gap:0 14px;margin:6px 0}" +
    ".t16w .t16-eight{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:8px 0}" +
    ".t16w .t16-res{list-style:none;margin:8px 0;padding:0}" +
    ".t16w .t16-res li{border:1px solid var(--border);background:var(--surface);border-left-width:6px;border-radius:8px;padding:6px 10px;margin:6px 0}" +
    ".t16w .t16-res li.y{border-left-color:var(--good)}" +
    ".t16w .t16-res li.n{border-left-color:var(--bad)}" +
    ".t16w .t16-res li.b{border:2px solid var(--good);border-left-width:6px}" +
    ".t16w .t16-res span{display:block;font-size:14px}" +
    ".t16w dt{color:var(--muted)}" +
    ".t16w dd{margin:0;font-weight:600;min-width:0}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t16w" });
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
  function fig3(name, html) { return html.replace('<div style="margin:14px 0">', '<div class="solid-fig" data-solid="' + name + '">').replace("<p style", "<p data-cap style"); }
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
  function nb(x) { return x.replace(/(\d) (s|kg|%|mm|m|óra|perc|tengely|szabadsági)(?![\wáéíóöőúüű])/g, "$1\u00a0$2"); }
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
    p.el = h("div", { class: "t16-four2" }, [bB, bN, bP, bR]);
    p.stop = stop;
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

  // ---------------------------------------------------------------- robot models (mm, degrees)
  var D2R = Math.PI / 180;
  function cs(a) { return Math.cos(a * D2R); }
  function sn(a) { return Math.sin(a * D2R); }
  function add(a, b, k) { return [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function yaw(p, a) { return [p[0] * cs(a) - p[1] * sn(a), p[0] * sn(a) + p[1] * cs(a), p[2]]; }
  var EX = [1, 0, 0], EY = [0, 1, 0], EZ = [0, 0, 1], DN = [0, 0, -1];
  function mm(v) { return num(v, 0) + " mm"; }

  // j: [letter+number, what it does, min, max, start, unit]
  var ROB = {
    cart: { name: "Descartes (portál)", f: "TTT", j: [["T1", "a híd útja (Y)", 0, 400, 200, "mm"], ["T2", "a kocsi útja (X)", 0, 600, 330, "mm"], ["T3", "a szerszám magassága (Z)", 50, 350, 190, "mm"]], v: { s: 0.395, cx: 300, top: 590 }, t: { s: 0.25, cx: 300, cy: 200 } },
    cyl: { name: "Hengerkoordinátás", f: "RTT", j: [["R1", "forgás a függőleges tengely körül", -150, 150, 30, "°"], ["T2", "fel és le", 150, 450, 330, "mm"], ["T3", "ki és be", 250, 550, 430, "mm"]], v: { s: 0.5, cx: 245, top: 500 }, t: { s: 0.17, cx: 0, cy: 0 } },
    sph: { name: "Gömbkoordinátás", f: "RRT", j: [["R1", "forgás a függőleges tengely körül", -150, 150, 30, "°"], ["R2", "a kar emelése, döntése", -30, 45, 20, "°"], ["T3", "ki és be", 260, 560, 440, "mm"]], v: { s: 0.38, cx: 230, top: 790 }, t: { s: 0.17, cx: 0, cy: 0 } },
    scara: { name: "SCARA", f: "RRTR", j: [["R1", "a belső kar forgása", -120, 120, 35, "°"], ["R2", "a külső kar forgása", -140, 140, -60, "°"], ["T3", "a szerszám süllyesztése", 0, 150, 70, "mm"], ["R4", "a szerszám forgatása", -180, 180, 40, "°"]], v: { s: 0.5, cx: 264, top: 440 }, t: { s: 0.17, cx: 0, cy: 0 } },
    ant: { name: "Antropomorf", f: "RRRRRR", j: [["R1", "a törzs forgása", -170, 170, 25, "°"], ["R2", "a felkar emelése", 30, 110, 75, "°"], ["R3", "a könyök hajlítása", -115, 0, -75, "°"], ["R4", "az alkar csavarása", -180, 180, 0, "°"], ["R5", "a kézcsukló hajlítása", -100, 100, -60, "°"], ["R6", "a szerszám forgatása", -180, 180, 20, "°"]], v: { s: 0.26, cx: 196, top: 1215 }, t: { s: 0.117, cx: 0, cy: 0 } },
    pal: { name: "4 tengelyes palettázó", f: "RRRR", j: [["R1", "a törzs forgása", -150, 150, 25, "°"], ["R2", "a felkar emelése", 40, 95, 70, "°"], ["R3", "a könyök hajlítása", -120, -55, -85, "°"], ["R4", "a szerszám forgatása", -180, 180, 30, "°"]], v: { s: 0.34, cx: 250, top: 900 }, t: { s: 0.17, cx: 0, cy: 0 } },
    delta: { name: "Delta", f: "", j: [["R1", "az 1. felső kar döntése", 0, 70, 25, "°"], ["R2", "a 2. felső kar döntése", 0, 70, 45, "°"], ["R3", "a 3. felső kar döntése", 0, 70, 30, "°"]], v: { s: 0.46, cx: 0, top: 605 }, t: { s: 0.31, cx: 0, cy: 0 } }
  };
  var ORDER = ["cart", "cyl", "sph", "scara", "ant", "delta"];
  function home(t) { return ROB[t].j.map(function (x) { return x[4]; }); }

  var AN = { d: 380, a: 300, b: 280, w: 240, r6: 115 };                    // antropomorf
  var DE = { z: 560, R: 120, r: 40, L: 150, l: 350, tool: 50, az: [30, 150, 270] }; // Delta

  // Delta forward kinematics: the platform centre lies on three spheres around the shifted elbows.
  function deltaFk(q) {
    var c = q.map(function (a, i) { var e = DE.R - DE.r + DE.L * cs(a); return [e * cs(DE.az[i]), e * sn(DE.az[i]), DE.z - DE.L * sn(a)]; });
    var ex = add(c[1], c[0], -1), d = Math.hypot(ex[0], ex[1], ex[2]); ex = ex.map(function (x) { return x / d; });
    var v = add(c[2], c[0], -1), i = v[0] * ex[0] + v[1] * ex[1] + v[2] * ex[2], ey = add(v, ex, -i), j = Math.hypot(ey[0], ey[1], ey[2]);
    ey = ey.map(function (x) { return x / j; });
    var ez = cross(ex, ey), x = d / 2, y = (i * i + j * j) / (2 * j) - i * x / j, z = Math.sqrt(DE.l * DE.l - x * x - y * y);
    if (ez[2] > 0) z = -z;
    return add(add(add(c[0], ex, x), ey, y), ez, z);
  }

  // Skeleton in the frame that turns with joint 1 (yaw). tv: tool direction, jv: direction in which the gripper opens.
  function model(t, q) {
    var m = { t: t, yaw: 0, links: [], joints: [], pas: [], base: true }, a, i;
    function J(n, p, ax, top) { m.joints.push({ n: n, p: p, ax: ax, top: top }); }
    function tool(P, tv, jv, len) { m.P = P; m.tv = tv; m.jv = jv; m.len = len; m.tcp = add(P, tv, len); }
    if (t === "cart") {
      var Y = q[0], X = q[1], Z = q[2];
      m.base = false;
      m.links = [[[-90, 0, 0], [-90, 0, 520], 4, BR], [[690, 0, 0], [690, 0, 520], 4, BR], [[-90, 0, 0], [-90, 400, 0], 4, BR], [[690, 0, 0], [690, 400, 0], 4, BR], [[-90, Y, 520], [690, Y, 520], 6], [[X, Y, 520], [X, Y, Z + 60], 6]];
      J("T1", [-90, Y, 520], EY, true); J("T2", [X, Y, 520], EX, true); J("T3", [X, Y, 440], EZ);
      tool([X, Y, Z + 60], DN, EX, 60);
    } else if (t === "cyl") {
      m.yaw = q[0];
      m.links = [[[0, 0, 0], [0, 0, 480], 7], [[0, 0, q[1]], [q[2] - 60, 0, q[1]], 6]];
      J("R1", [0, 0, 60], EZ, true); J("T2", [0, 0, q[1]], EZ); J("T3", [110, 0, q[1]], EX);
      tool([q[2] - 60, 0, q[1]], EX, EZ, 60);
    } else if (t === "sph") {
      var e = [cs(q[1]), 0, sn(q[1])], S = [0, 0, 350];
      m.yaw = q[0];
      m.links = [[[0, 0, 0], S, 7], [S, add(S, e, q[2] - 60), 6]];
      J("R1", [0, 0, 90], EZ, true); J("R2", S, EY); J("T3", add(S, e, 110), e);
      tool(add(S, e, q[2] - 60), e, [-sn(q[1]), 0, cs(q[1])], 60);
    } else if (t === "scara") {
      var x = 300 + 250 * cs(q[1]), y = 250 * sn(q[1]), z4 = 240 - q[2];
      m.yaw = q[0];
      m.links = [[[0, 0, 0], [0, 0, 370], 7], [[0, 0, 370], [300, 0, 370], 6], [[300, 0, 370], [300, 0, 305], 5], [[300, 0, 305], [x, y, 305], 6], [[x, y, 305], [x, y, z4 - 26], 4]];
      J("R1", [0, 0, 370], EZ, true); J("R2", [300, 0, 370], EZ, true); J("T3", [x, y, 305], EZ); J("R4", [x, y, z4], EZ);
      a = q[1] + q[3]; tool([x, y, z4 - 20], DN, [cs(a), sn(a), 0], 40);
    } else if (t === "ant" || t === "pal") {
      a = q[1]; var b = q[1] + q[2], sh = [0, 0, AN.d], el = add(sh, [cs(a), 0, sn(a)], AN.a), f = [cs(b), 0, sn(b)], n = [-sn(b), 0, cs(b)], wr = add(el, f, AN.b);
      m.yaw = q[0];
      m.links = [[[0, 0, 0], sh, 7], [sh, el, 7], [el, wr, 6]];
      J("R1", [0, 0, 110], EZ, true); J("R2", sh, EY); J("R3", el, EY);
      if (t === "pal") { m.links.push([wr, add(wr, DN, 150), 5]); J("R4", add(wr, DN, 100), EZ); m.pas.push(wr); tool(add(wr, DN, 150), DN, [cs(q[3] || 0), sn(q[3] || 0), 0], 70); return m; }
      var mm1 = add(add([0, 0, 0], n, cs(q[3])), EY, -sn(q[3]));             // n turned about f by R4
      J("R4", add(el, f, AN.b / 2), f); J("R5", wr, cross(mm1, f));        // the R5 axis turns with R4
      var tv = add(add([0, 0, 0], f, cs(q[4])), mm1, sn(q[4])), e1 = add(add([0, 0, 0], f, -sn(q[4])), mm1, cs(q[4])), e2 = cross(tv, e1);
      m.links.push([wr, add(wr, tv, AN.r6 + 50), 5]); J("R6", add(wr, tv, AN.r6), tv);
      tool(add(wr, tv, AN.r6 + 50), tv, add(add([0, 0, 0], e1, cs(q[5])), e2, sn(q[5])), AN.w - AN.r6 - 50);
    } else if (t === "delta") {
      var c = deltaFk(q);
      m.base = false; m.ceil = DE.z;
      m.links.push([[-DE.R - 50, 0, DE.z + 6], [DE.R + 50, 0, DE.z + 6], 7, BR, "side"]);
      for (i = 0; i < 3; i++) {
        var u = [cs(DE.az[i]), sn(DE.az[i]), 0], M = [DE.R * u[0], DE.R * u[1], DE.z], E = add(add(M, u, DE.L * cs(q[i])), DN, DE.L * sn(q[i])), Pp = add(c, u, DE.r);
        m.links.push([[0, 0, DE.z], M, 3, BR, "top"], [M, E, 6], [E, Pp, 3], [c, Pp, 5]); m.pas.push(E, Pp);
        J("R" + (i + 1), M, [-sn(DE.az[i]), cs(DE.az[i]), 0], true);
      }
      tool(c, DN, EX, DE.tool);
    }
    return m;
  }

  // ---------------------------------------------------------------- drawing: symbols and projections
  function f1(x) { return x.toFixed(1); }
  function pt(p) { return f1(p[0]) + "," + f1(p[1]); }
  function SYM(n, x, y, hi, col) { // circle: rotary joint, square: sliding joint
    var R = n.charAt(0) === "R", c = col || (R ? C1 : C2), st = 'style="fill:' + (hi ? c : "var(--surface)") + ";stroke:" + c + ';stroke-width:2.5"/>';
    return (R ? '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="13" ' + st : '<rect x="' + f1(x - 12.5) + '" y="' + f1(y - 12.5) + '" width="25" height="25" ' + st) +
      '<text x="' + f1(x) + '" y="' + f1(y + 4.7) + '" text-anchor="middle" style="font-size:13px;font-weight:700;fill:' + (hi ? "var(--surface)" : "var(--text)") + '">' + n + "</text>";
  }
  function DARROW(x, y, ux, uy, L, c) { // double arrow: sliding direction
    return FA(x, y, f1(x + ux * L), f1(y + uy * L), c) + FA(x, y, f1(x - ux * L), f1(y - uy * L), c);
  }
  function TCPM(x, y, r) { return '<path d="M' + f1(x) + " " + f1(y - r) + " l" + r + " " + r + " l-" + r + " " + r + " l-" + r + " -" + r + ' z" style="fill:var(--sig4);stroke:var(--surface);stroke-width:1"/>'; }
  // o: {L: letters, hi: joint name, col: {joint: colour}, W: width limit, noTcp}
  function arm(m, pr, which, o) {
    o = o || {};
    var s = "", side = which === "side", big = o.L;
    function P(p) { return pr(p); }
    function dir(v, at) { var a = P(at), b = P(add(at, v, 100)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), full = o.s * 100; return l / full < 0.3 ? null : [dx / l, dy / l]; }
    if (side && m.base) { var g = P([0, 0, 0]), w = big ? 26 : 12, hh = big ? 9 : 5; s += '<path d="M' + f1(g[0] - w) + " " + f1(g[1]) + " h" + 2 * w + " l-" + w / 2 + " -" + hh + " h-" + w + ' z" style="fill:var(--muted)"/>'; }
    var ln = m.links.filter(function (k) { return !k[4] || k[4] === which; });
    ln.forEach(function (k) { s += FL(pt(P(k[0])) + " " + pt(P(k[1])), k[3] || TX, big ? k[2] + (k[2] > 4 ? 4 : 0) : Math.max(1.5, k[2] / 2), "stroke-linecap:round;"); });
    // light core: the links look like tubes, so the dashed joint axes stay visible on them
    if (big) ln.forEach(function (k) { if (k[2] > 4 && !k[3]) s += FL(pt(P(k[0])) + " " + pt(P(k[1])), "var(--soft)", k[2] + 0.5, "stroke-linecap:round;"); });
    // gripper: palm and two jaws; the TCP lies between the jaw tips
    var gw = big && side ? 7 / o.s : 5 / o.s, c1 = add(m.P, m.tv, m.len * 0.35), a = add(c1, m.jv, gw), b = add(c1, m.jv, -gw);
    s += FL(pt(P(m.P)) + " " + pt(P(c1)), C3, big ? 3 : 2) + FL([add(a, m.tv, m.len * 0.65), a, b, add(b, m.tv, m.len * 0.65)].map(P).map(pt).join(" "), C3, big ? 3 : 2);
    m.pas.forEach(function (p) { var q = P(p); s += FC(f1(q[0]), f1(q[1]), big ? 4 : 2.5); });
    var used = [];
    // in top views R1 (the turning centre) is drawn last, on top of the joints above it
    var js = side ? m.joints : m.joints.slice().sort(function (a, b) { return (a.n === "R1") - (b.n === "R1"); });
    js.forEach(function (j) {
      var q = P(j.p), R = j.n.charAt(0) === "R", c = (o.col && o.col[j.n]) || (R ? C1 : C2), d = j.ax && dir(j.ax, j.p);
      if (!big || (!side && !j.top)) { s += R ? FC(f1(q[0]), f1(q[1]), !side && j.n === "R1" ? 5 : 3.5, c) : '<rect x="' + f1(q[0] - 3.5) + '" y="' + f1(q[1] - 3.5) + '" width="7" height="7" style="fill:var(--surface);stroke:' + c + ';stroke-width:2"/>'; return; }
      if (d && R) s += FL(f1(q[0] - d[0] * 27) + "," + f1(q[1] - d[1] * 27) + " " + f1(q[0] + d[0] * 27) + "," + f1(q[1] + d[1] * 27), c, 1.8, "stroke-dasharray:6 3;");
      if (d && !R) { var nx = -d[1], ny = d[0]; if (ny > 0.3 || (Math.abs(ny) <= 0.3 && nx < 0)) { nx = -nx; ny = -ny; } s += DARROW(q[0] + nx * 19, q[1] + ny * 19, d[0], d[1], 17, c); }
    });
    if (big) js.forEach(function (j) { if (side || j.top) { var q = P(j.p); used.push(q); s += SYM(j.n, q[0], q[1], o.hi === j.n, o.col && o.col[j.n]); } });
    if (!o.noTcp) {
      var T = P(m.tcp), hid = used.some(function (u) { return Math.hypot(u[0] - T[0], u[1] - T[1]) < 17; }); if (!hid) s += TCPM(T[0], T[1], big ? 5.5 : 4); // hidden under a joint symbol: label only
      if (big) {
        var W = o.W || 340, H = o.H || 400, best = null;
        (hid ? [[17, 26, "start"], [-17, 26, "end"], [17, -17, "start"], [-17, -17, "end"], [32, 5, "start"], [-32, 5, "end"]] : [[9, 5, "start"], [-9, 5, "end"], [0, 20, "middle"], [0, -11, "middle"], [12, 20, "start"], [-12, 20, "end"], [12, -11, "start"], [-12, -11, "end"], [24, 5, "start"], [-24, 5, "end"]]).forEach(function (k, i) {
          var x0 = T[0] + k[0] - (k[2] === "end" ? 28 : k[2] === "middle" ? 14 : 0), y0 = T[1] + k[1], bad = i * 0.1;
          if (x0 < 1 || x0 + 28 > W - 1 || y0 < 12 || y0 > H - 2) bad += 50;
          used.forEach(function (u) { if (u[0] > x0 - 13 && u[0] < x0 + 41 && u[1] > y0 - 23 && u[1] < y0 + 15) bad += 10; });
          ln.forEach(function (K) { var a = P(K[0]), b = P(K[1]); for (var z = 0; z <= 12; z++) { var X = a[0] + (b[0] - a[0]) * z / 12, Yy = a[1] + (b[1] - a[1]) * z / 12; if (X > x0 - 4 && X < x0 + 32 && Yy > y0 - 14 && Yy < y0 + 6) { bad += 3; break; } } });
          (o.avoid || []).forEach(function (r) { if (x0 < r[2] && x0 + 28 > r[0] && y0 - 11 < r[3] && y0 + 3 > r[1]) bad += 10; });
          if (best === null || bad < best[0]) best = [bad, T[0] + k[0], y0, k[2]];
        });
        s += FT(f1(best[1]), f1(best[2]), "TCP", fc(C4) + "paint-order:stroke;stroke:var(--surface);stroke-width:3px;", best[3]);
      }
    }
    return s;
  }
  function GROUND(x1, x2, y, up) { // hatched fixed surface
    y = Number(y); var s = FL(x1 + "," + y + " " + x2 + "," + y, TX, 2), x;
    for (x = x1 + 6; x <= x2; x += 12) s += FL(x + "," + y + " " + (x - 6) + "," + (y + (up ? -7 : 7)), BR, 1.2);
    return s;
  }
  function sideH(t) { var v = ROB[t].v; return Math.round(v.top * v.s) + 26; }
  // Side view: the plane that turns with joint 1. y0: top edge of the drawing in the SVG.
  function sideView(t, m, y0, o, v) {
    v = v || ROB[t].v; var gy = y0 + v.top * v.s + 6, cx = o.cx || 170;
    o.s = v.s;
    var pr = function (p) { return [cx + (p[0] - v.cx) * v.s, gy - p[2] * v.s]; };
    var g = m.ceil ? GROUND(cx - 200 * v.s, cx + 200 * v.s, f1(gy - (m.ceil + 13) * v.s), true) : GROUND(o.gx ? o.gx[0] : 6, o.gx ? o.gx[1] : 334, f1(gy));
    return g + arm(m, pr, "side", o);
  }
  function topPr(t, cx, cy, s, m) { var c = ROB[t].t; return function (p) { var w = yaw(p, m.yaw); return [cx + (w[0] - c.cx) * s, cy - (w[1] - c.cy) * s]; }; }

  // Portrait for the text sections: side view only.
  function portrait(t, q, label, cap, o) {
    var k = t === "pal" ? "ant" : t, v = Object.assign({}, ROB[k].v, (o && o.v) || {}), hh = Math.round(v.top * v.s) + 20;
    if (o && o.hh) hh = o.hh; var m = model(t, q); if (o && o.yaw0 !== false) m.yaw = 0;
    return fig(hh, label, sideView(k, m, 0, Object.assign({ L: true, H: hh }, o || {}), v) + ((o && o.extra) || ""), cap);
  }

  // ---------------------------------------------------------------- widget: robot mover
  function typePicker(ctx, list, cur, on) {
    var bs = {}, el = h("div", { class: "t16-cols", role: "group", "aria-label": "Robottípus" }, list.map(function (t) {
      bs[t[0]] = btn(t[1], function () { touch(ctx); set(t[0]); on(t[0]); }); return bs[t[0]];
    }));
    function set(k) { list.forEach(function (t) { press(bs[t[0]], t[0] === k); }); }
    set(cur); return { el: el, set: set };
  }
  var TYPES6 = ORDER.map(function (t) { return [t, ROB[t].name.replace("Hengerko", "Henger\u00adko")]; });
  var TYPES7 = TYPES6.concat([["pal", ROB.pal.name]]); // the mover also has the palletiser
  function formula(t) { return t === "pal" ? "R R R R (jellemző felépítés)" : t === "delta" ? "3 hajtott R (párhuzamos)" : ROB[t].f.split("").join(" "); }

  function moverWidget(el, ctx) {
    var r = root(el), t = "ant", q = home(t), hi = null, sl = [];
    r.appendChild(typePicker(ctx, TYPES7, t, function (k) { t = k; p.stop(); p.pos = 0; q = home(t); hi = null; build(); show(); draw(); }).el);
    var box = h("div", {}), sk = h("div", {}), v3 = null; r.appendChild(box);
    function show() { if (v3) v3.stop(); v3 = three(box, sk, { label: ROB[t].name + " robot.", ratio: 1.1, cam: wide(t), state: { q: q, hi: hi }, build: function (b, S) { robot(b, t, S.q, { hi: S.hi, still: S.hi === null }); } }, ctx); }
    var grid = h("div", { class: "t16-sls" }); r.appendChild(grid);
    var out = h("div", { class: "t16-box", "aria-live": "polite" });
    var n = function () { return ROB[t].j.length; };
    // Demo: joint after joint goes home -> max -> min -> home.
    var p = player(ctx, {
      end: n, ms: function () { return 3200; }, cont: true, draw: function () { fromPos(); draw(); },
      next: function (x) { return Math.floor(x * 4 + 1e-6) / 4 + 0.25; }, prev: function (x) { return Math.ceil(x * 4 - 1e-6) / 4 - 0.25; }
    });
    p.pos = 0; p.fin = false;
    function fromPos() {
      q = home(t); hi = null;
      if (p.pos <= 0 || p.pos >= n()) { sync(); return; }
      var i = Math.min(n() - 1, Math.ceil(p.pos - 1e-6) - 1), u = p.pos - i, J = ROB[t].j[i], a = J[4], M = J[3], m = J[2];
      q[i] = u < 0.25 ? a + (M - a) * u * 4 : u < 0.75 ? M + (m - M) * (u - 0.25) * 2 : m + (a - m) * (u - 0.75) * 4;
      hi = i; sync();
    }
    function sync() { sl.forEach(function (s, i) { s.set(Math.round(q[i])); }); }
    function build() {
      clear(grid); sl = ROB[t].j.map(function (J, i) {
        var f = function (v) { return num(v, 0) + (J[5] === "°" ? "°" : " mm"); };
        var s = slider(ctx, J[0], J[2], J[3], 1, J[4], f, function (v) { p.stop(); p.pos = 0; q[i] = v; hi = i; draw(); });
        s.el.querySelector("input").setAttribute("aria-label", J[0] + ": " + J[1]);
        grid.appendChild(s.el); return s;
      });
    }
    function draw() {
      var R = ROB[t], m = model(t, q), H1 = sideH(t), c = R.t, th = t === "cart" ? 158 : t === "delta" ? 196 : 206, cx = t === "cart" ? 126 : 106, cy = H1 + 30 + th / 2, H = H1 + 30 + th;
      var name = hi === null ? null : R.j[hi][0];
      var s = sideView(t, m, 14, { L: true, hi: name, H: H1 + 12, avoid: [[0, 0, 150, 18]] }) + FT(4, 13, "Oldalnézet", BOLD, "start") +
        FL("0," + (H1 + 16) + " 340," + (H1 + 16), "var(--border)", 1) + FT(4, H1 + 32, "Felülnézet", BOLD, "start") +
        arm(m, topPr(t, cx, cy + 6, c.s, m), "top", { L: true, s: c.s, hi: name, W: 226, H: H, avoid: [[0, H1 + 18, 76, H1 + 36]] });
      s += FT(236, H1 + 62, "A TCP helye", fc(C4), "start");
      ["X", "Y", "Z"].forEach(function (a, i) { s += FT(236, H1 + 84 + i * 20, a + " = " + mm(m.tcp && (i < 2 ? yaw(m.tcp, m.yaw)[i] : m.tcp[2])), BOLD, "start"); });
      clear(sk); var svg = sv("svg", { viewBox: "0 0 340 " + H, role: "img", "aria-label": R.name + " robot vázlata oldalról és felülről" });
      svg.innerHTML = nb(s); sk.appendChild(svg); if (v3) v3.set({ q: q.slice(), hi: hi });
      clear(out);
      out.appendChild(h("p", {}, [h("strong", { text: R.name + ": " }), formula(t)]));
      out.appendChild(h("p", { text: "A TCP helye: " + ["X", "Y", "Z"].map(function (a, i) { return a + " = " + mm(i < 2 ? yaw(m.tcp, m.yaw)[i] : m.tcp[2]); }).join(", ") }));
      out.appendChild(h("p", { text: hi === null ? "Húzz meg egy csúszkát, vagy indítsd el a bemutatót!" : R.j[hi][0] + ": " + R.j[hi][1] + "." + (t === "delta" ? " A mozgólapot a három kar együtt mozdítja." : t === "pal" && (hi === 1 || hi === 2) ? " A szerszám közben is lefelé néz, mert rudazat tartja." : "") }));
      p.ui(); if (ctx && ctx.reducedMotion) p.el.children[2].style.display = "none";
    }
    r.appendChild(out); r.appendChild(p.el);
    r.appendChild(h("p", { class: "t16-note", text: "Kék: forgó csukló (R, kör jel). Narancs: csúszó csukló (T, négyzet jel). Az ábra vázlatos, a méretek és a mozgáshatárok példák. A Vázlat nézetben a nagy körjelen átmenő szaggatott vonal a forgástengely iránya; ha a nagy körön nincs ilyen vonal, a tengely (közel) merőleges a rajz síkjára. A kis üres, nem színes körök hajtás nélküli csuklók; a kis színes jelek hajtott csuklók, kicsinyítve. Ott az oldalnézet az első csuklóval együtt fordul (a portálnál és a Deltánál áll). Ha a TCP éppen egy csukló jele alatt van, csak a felirata látszik." }));
    build(); show(); draw();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // ---------------------------------------------------------------- working spaces
  function tri(t, n) { var u = (t * n) % 2; return u <= 1 ? u : 2 - u; }
  // raster: cells reached so far; value = first sweep step at which the cell is reached
  var RAS = {};
  function mark(C, x, y, k, G) { var i = Math.floor(x / G), j = Math.floor(y / G), r = C[j] || (C[j] = {}); if (!(i in r) || r[i] > k) r[i] = k; }
  var STEPS = 40;
  function raster(t) {
    if (RAS[t]) return RAS[t];
    var G = t === "ant" ? 12 : 6, S = {}, T = {}, front = {}, back = {}, k, a, b, c, d, w;
    if (t === "ant") {
      for (k = 0; k <= STEPS; k++) for (a = -115; a <= 0; a += 2.5) for (b = -100; b <= 100; b += 5) for (d = 0; d <= 180; d += 30) {
        w = model0([0, 110 - 80 * k / STEPS, a, d, b]); mark(S, w[0], w[2], k, G);
        var rho = Math.floor(Math.hypot(w[0], w[1]) / G), al = Math.abs(Math.atan2(w[1], w[0]) / D2R), Q = al < 90 ? front : back, v = al < 90 ? al : 180 - al;
        if (!(rho in Q) || Q[rho] < v) Q[rho] = v;
      }
      RAS[t] = { G: G, S: S, prof: [prof(front, 0), prof(back, 180)] };
    } else {
      for (k = 0; k <= STEPS; k++) for (b = 0; b <= 70; b += 2) for (c = 0; c <= 70; c += 2) { w = deltaFk([70 * k / STEPS, b, c]); mark(S, w[0], w[2] - DE.tool, k, G); mark(T, w[0], w[1], k, G); }
      RAS[t] = { G: G, S: S, T: T };
    }
    return RAS[t];
    function prof(Q, mid) { return Object.keys(Q).map(Number).sort(function (x, y) { return x - y; }).map(function (i) { return [(i + 0.5) * G, mid - Q[i], mid + Q[i]]; }); }
  }
  function model0(q) { // TCP of the anthropomorphic arm in the arm plane frame, without the skeleton
    var b = q[1] + q[2], cb = cs(b), sb = sn(b), wx = AN.a * cs(q[1]) + AN.b * cb, wz = AN.d + AN.a * sn(q[1]) + AN.b * sb, c5 = cs(q[4]), s5 = sn(q[4]), c4 = cs(q[3]), s4 = sn(q[3]);
    return [wx + AN.w * (c5 * cb - s5 * c4 * sb), -AN.w * s5 * s4, wz + AN.w * (c5 * sb + s5 * c4 * cb)];
  }
  function cellPath(C, K, map, G) { // rows of merged cells; map([x, y]) -> screen
    return Object.keys(C).map(Number).map(function (j) {
      var xs = Object.keys(C[j]).map(Number).filter(function (i) { return C[j][i] <= K; }).sort(function (a, b) { return a - b; }), s = "", i = 0, e;
      while (i < xs.length) {
        e = i; while (e + 1 < xs.length && xs[e + 1] - xs[e] <= 3) e++;
        var a = map([xs[i] * G, j * G]), b = map([(xs[e] + 1) * G, (j + 1) * G]);
        s += "M" + f1(a[0]) + " " + f1(a[1] + 0.3) + "H" + f1(b[0]) + "V" + f1(b[1] - 0.3) + "H" + f1(a[0]) + "Z"; i = e + 1;
      }
      return s;
    }).join("");
  }
  // polar region: for every radius the angles lo+amin … hi+amax are reached
  function polPath(prof, lo, hi, map) {
    function A(r, a) { return map([r * cs(a), r * sn(a)]); }
    var o = [], n = prof.length, i, a, P = prof.map(function (x) { var l = lo + x[1], u = Math.min(hi + x[2], l + 359.9); return [x[0], l, u]; });
    var L = P[n - 1], F = P[0];
    for (i = 0; i <= 60; i++) { a = L[1] + (L[2] - L[1]) * i / 60; o.push(A(L[0], a)); }
    for (i = n - 1; i >= 0; i--) o.push(A(P[i][0], P[i][2]));
    for (i = 0; i <= 60; i++) { a = F[2] + (F[1] - F[2]) * i / 60; o.push(A(F[0], a)); }
    for (i = 0; i < n; i++) o.push(A(P[i][0], P[i][1]));
    return "M" + o.map(function (x) { return f1(x[0]) + " " + f1(x[1]); }).join("L") + "Z";
  }
  function box2(x0, y0, x1, y1, map) { var a = map([x0, y0]), b = map([x1, y1]); return "M" + f1(a[0]) + " " + f1(a[1]) + "H" + f1(b[0]) + "V" + f1(b[1]) + "H" + f1(a[0]) + "Z"; }
  var SCP = (function () { var o = []; for (var a = 140; a >= 0; a -= 4) { var x = 300 + 250 * cs(a), y = 250 * sn(a); o.push([Math.hypot(x, y), Math.atan2(y, x) / D2R]); } return o; })();

  // sd/tp: side and top region at sweep position; qa: phase 1 (in the arm plane), qb: phase 2 (turning round)
  var WS = {
    cart: {
      shape: "téglatest", v: { s: 0.19, cx: 300, top: 590 }, ts: 0.19,
      why: "Három egymásra merőleges egyenes út: hosszúság, szélesség, magasság.",
      qa: function (u) { return [0, 600 * u, 350 - 300 * tri(u, 7)]; }, qb: function (u) { return [400 * u, 600, 50]; },
      sd: function (u, M) { return box2(0, 50, 600 * u, 350, M); }, tp: function (u, M) { return u > 0 ? box2(0, 0, 600, 400 * u, M) : ""; }
    },
    cyl: {
      shape: "hengergyűrű", v: { s: 0.25, cx: 245, top: 500 }, ts: 0.14,
      why: "A fel-le és a ki-be mozgás egy téglalapot jár be, ezt az R1 körbeforgatja.",
      qa: function (u) { return [-150, 150 + 300 * u, 550 - 300 * tri(u, 7)]; }, qb: function (u) { return [-150 + 300 * u, 450, 550]; },
      sd: function (u, M) { return box2(250, 150, 550, 150 + 300 * u, M); }, tp: function (u, M) { return u > 0 ? polPath([[250, 0, 0], [550, 0, 0]], -150, -150 + 300 * u, M) : ""; }
    },
    sph: {
      shape: "gömbhéj része", v: { s: 0.2, cx: 240, top: 790 }, ts: 0.14,
      why: "A dőlő és ki-be csúszó kar egy ívelt sávot jár be, ezt az R1 körbeforgatja.",
      qa: function (u) { return [-150, -30 + 75 * u, 560 - 300 * tri(u, 7)]; }, qb: function (u) { return [-150 + 300 * u, 0, 560]; },
      sd: function (u, M) { return polPath([[260, 0, 0], [560, 0, 0]], -30, -30 + 75 * u, function (p) { return M([p[0], p[1] + 350]); }); },
      tp: function (u, M) { return u > 0 ? polPath([[260 * cs(45), 0, 0], [560, 0, 0]], -150, -150 + 300 * u, M) : ""; }
    },
    scara: {
      shape: "vese alakú alap, függőleges magassággal", v: { s: 0.26, cx: 260, top: 450 }, ts: 0.145,
      why: "A két vízszintesen forgó kar felülnézetben vese alakot rajzol, a T3 ennek ad magasságot.",
      qa: function (u) { return [-120, 140 - 140 * tri(u, 7), 150 * u, 0]; }, qb: function (u) { return [-120 + 240 * u, 0, 150, 0]; },
      sd: function (u, M) { return box2(300 + 250 * cs(140), 180 - 150 * u, 550, 180, M); },
      tp: function (u, M) { return u > 0 ? [1, -1].map(function (g) { return polPath(SCP.map(function (x) { return [x[0], g * x[1], g * x[1]]; }), -120, -120 + 240 * u, M); }).join("") : ""; }
    },
    ant: {
      shape: "gömbszerű, a talp közelében üreggel", v: { s: 0.124, cx: 190, top: 1215 }, ts: 0.097,
      why: "A kar a válla körül nagy ívben nyúl körbe. A talp közelébe nem tud visszahajolni, ott üreg marad.",
      qa: function (u) { return [-170, 110 - 80 * u, -115 * tri(u, 7), 0, 100 - 200 * tri(u, 23), 0]; }, qb: function (u) { return [-170 + 340 * u, 30, -30, 0, 0, 0]; },
      sd: function (u, M) { return cellPath(raster("ant").S, u * STEPS, M, 12); }, tp: function (u, M) { return u > 0 ? raster("ant").prof.map(function (p) { return polPath(p, -170, -170 + 340 * u, M); }).join("") : ""; }
    },
    delta: {
      shape: "lapos, kupolaszerű", v: { s: 0.27, cx: 0, top: 605 }, ts: 0.27, one: true,
      why: "Három kar tartja ugyanazt a mozgólapot, ezért csak oda ér el, ahová mindhárom egyszerre elér. A munkatér a keret alatt van.",
      qa: function (u) { return [70 * u, 70 - 70 * tri(u, 9), 70 - 70 * tri(u, 27)]; },
      sd: function (u, M) { return cellPath(raster("delta").S, u * STEPS, M, 6); }, tp: function (u, M) { return cellPath(raster("delta").T, u * STEPS, M, 6); }
    }
  };
  function RGN(d) { return '<path class="t16-ws" d="' + d + '" style="fill:var(--good);fill-opacity:.38"/>'; }

  // Pictorial sketch of the finished shape (seen from above and in front; the gap of the turning types faces the viewer).
  var solidMemo = {};
  function solid(t) {
    if (solidMemo[t]) return solidMemo[t];
    var CX = 170, s = "", S, gy, i, a;
    function P3(r, th, z) { return [CX + r * cs(th + 90) * S, gy - z * S * 0.9 - r * sn(th + 90) * 0.38 * S]; }
    function arc(r, z, a0, a1) { var o = []; for (var k = 0; k <= 48; k++) o.push(P3(r, a0 + (a1 - a0) * k / 48, z)); return o; }
    function line(p, dash) { return FL(p.map(pt).join(" "), GO, 1.8, dash ? DASH + ";" : ""); }
    function face(p, op) { return '<polygon points="' + p.map(pt).join(" ") + '" style="fill:var(--good);fill-opacity:' + op + ';stroke:var(--good);stroke-width:1.8;stroke-linejoin:round"/>'; }
    if (t === "cart") {
      S = 0.27; gy = 150;
      var Q = function (x, y, z) { return [CX + (x - 300) * S + (y - 200) * S * 0.5, gy - (z - 50) * S * 0.9 - (y - 200) * S * 0.42]; };
      s = line([Q(0, 400, 50), Q(0, 0, 50)], 1) + line([Q(0, 400, 50), Q(600, 400, 50)], 1) + line([Q(0, 400, 50), Q(0, 400, 350)], 1) + face([Q(0, 0, 50), Q(600, 0, 50), Q(600, 0, 350), Q(0, 0, 350)], 0.3) + face([Q(0, 0, 350), Q(600, 0, 350), Q(600, 400, 350), Q(0, 400, 350)], 0.15) + face([Q(600, 0, 50), Q(600, 400, 50), Q(600, 400, 350), Q(600, 0, 350)], 0.45);
    } else if (t === "cyl") {
      S = 0.23; gy = 160;
      s = line(arc(550, 150, -150, 150)) + line(arc(250, 150, -150, 150), 1) + face(arc(550, 450, -150, 150).concat(arc(250, 450, 150, -150)), 0.15);
      [-150, 150].forEach(function (g) { s += face([P3(250, g, 150), P3(550, g, 150), P3(550, g, 450), P3(250, g, 450)], 0.45); });
    } else if (t === "sph") {
      S = 0.19; gy = 158;
      var sh = function (r, f) { return arc(r * cs(f), 350 + r * sn(f), -150, 150); }, mer = function (r, g, f0, f1x) { var o = []; for (var k = 0; k <= 20; k++) { var f = f0 + (f1x - f0) * k / 20; o.push(P3(r * cs(f), g, 350 + r * sn(f))); } return o; };
      s = line(sh(560, -30)) + line(sh(560, 0)) + line(sh(560, 45)) + line(sh(260, 45)) + line(sh(260, -30), 1);
      [-90, 90].forEach(function (g) { s += line(mer(560, g, -30, 45)); });
      [-150, 150].forEach(function (g) { s += face(mer(560, g, -30, 45).concat(mer(260, g, 45, -30)), 0.45); });
    } else if (t === "scara") {
      S = 0.25; gy = 120;
      var ol = function (z) { var o = [], n = SCP.length; for (i = 0; i <= 48; i++) o.push(P3(550, -120 + 5 * i, z)); for (i = n - 1; i >= 0; i--) o.push(P3(SCP[i][0], Math.min(180, 120 + SCP[i][1]), z)); for (i = 0; i <= 48; i++) o.push(P3(SCP[0][0], 180 - 7.5 * i, z)); for (i = 0; i < n; i++) o.push(P3(SCP[i][0], Math.max(-180, -120 - SCP[i][1]), z)); return o; };
      s = face(ol(30), 0.12); [-120, -60, 0, 60, 120].forEach(function (g) { s += line([P3(550, g, 30), P3(550, g, 180)]); }); s += face(ol(180), 0.3);
    } else { // stacked rings from the raster: outer radius per height
      var C = raster(t).S, G = raster(t).G, ks = Object.keys(C).map(Number).sort(function (x, y) { return x - y; }), n = ks.length, L = [], R = [], st = t === "ant" ? 9 : 6, tp = t === "ant" ? 1 : 0;
      S = t === "ant" ? 0.115 : 0.45; gy = t === "ant" ? 164 : 160;
      ks.forEach(function (j, idx) {
        var xs = Object.keys(C[j]).map(Number), r = Math.max.apply(null, xs.map(function (x) { return Math.max(Math.abs(x), Math.abs(x + 1)); })) * G, z = (j + 0.5) * G;
        if (!tp) r = r * 0.97;
        L.push([CX - r * S, gy - z * S * 0.9]); R.unshift([CX + r * S, gy - z * S * 0.9]);
        if (idx % st === 0 || idx === n - 1) s += line(arc(r, z, 0, 360), false).replace("stroke-width:1.8", "stroke-width:1.2");
      });
      s = face(L.concat(R), 0.25) + s;
      if (tp) s += '<ellipse cx="' + CX + '" cy="' + f1(gy - 330 * S * 0.9) + '" rx="16" ry="12" style="fill:var(--surface);stroke:var(--bad);stroke-width:2;stroke-dasharray:3 3"/>' + FL((CX + 16) + "," + f1(gy - 330 * S * 0.9) + " 292,150", BA, 1.3) + FT(296, 155, "üreg", fc(BA), "start");
    }
    return (solidMemo[t] = s);
  }

  function spaceWidget(el, ctx) {
    var r = root(el), t = "cyl";
    r.appendChild(typePicker(ctx, TYPES6, t, function (k) { t = k; p.stop(); p.pos = ctx && ctx.reducedMotion ? e() : 0; p.fin = p.pos > 0; show(); draw(); }).el);
    var box = h("div", {}), sk = h("div", {}), v3 = null, out = h("div", { class: "t16-box", "aria-live": "polite" });
    function e() { return WS[t].one ? 1 : 2; }
    function show() {
      if (v3) v3.stop();
      v3 = three(box, sk, { label: ROB[t].name + " robot és a munkatere.", ratio: 1.1, cam: Object.assign(wide(t), { pitch: 30 }, ROOM[t]), state: { pos: p.pos }, build: function (b, S) {
        var W = WS[t], a = Math.min(1, S.pos), c = Math.max(0, S.pos - 1); robot(b, t, S.pos <= 1 ? W.qa(a) : W.qb(c), { plain: true, still: true }); if (S.pos > 0) volume(b, t, a, c);
      } }, ctx);
    }
    var p = player(ctx, { end: e, ms: function () { return 4000; }, cont: true, draw: draw, next: function (x) { return Math.floor(x * 4 + 1e-6) / 4 + 0.25; }, prev: function (x) { return Math.ceil(x * 4 - 1e-6) / 4 - 0.25; } });
    r.appendChild(box); r.appendChild(p.el); r.appendChild(out);
    r.appendChild(h("p", { class: "t16-note", text: "Zöld: a TCP által elérhető rész. A Vázlat nézetben az oldalnézet az első csuklóval együtt fordul (a portálnál és a Deltánál áll). A méretek és a mozgáshatárok példák: a hézag a kör végén abból adódik, hogy az első csukló nem fordul teljesen körbe." }));
    function draw() {
      var W = WS[t], pos = p.pos, a = Math.min(1, pos), b = Math.max(0, pos - 1), q = pos <= 1 ? W.qa(a) : W.qb(b), m = model(t, q), done = pos >= e(), gy = 190;
      var sM = function (c) { return [84 + (c[0] - W.v.cx) * W.v.s, gy - c[1] * W.v.s]; }, c = ROB[t].t, cx = 256, cy = 108;
      var tM = function (z) { return [cx + (z[0] - c.cx) * W.ts, cy - (z[1] - c.cy) * W.ts]; };
      var s = FT(4, 13, "Oldalnézet", BOLD, "start") + FT(336, 13, "Felülnézet", BOLD, "end") + (pos > 0 ? RGN(W.sd(a, sM)) + RGN(W.tp(W.one ? a : b, tM)) : "");
      s += sideView(t, m, gy - 6 - W.v.top * W.v.s, { cx: 84, gx: [4, 164] }, W.v).replace(/^/, "");
      s += arm(m, topPr(t, cx, cy, W.ts, m), "top", { s: W.ts });
      s += FL("0,206 340,206", "var(--border)", 1);
      if (done) s += FT(170, 226, W.shape, "font-size:15px;" + fc(GO)) + '<g transform="translate(0 232)">' + solid(t) + "</g>";
      else s += FT(170, 300, "Játszd végig, és megjelenik a kész alak.", MUT);
      clear(sk); var svg = sv("svg", { viewBox: "0 0 340 418", role: "img", "aria-label": ROB[t].name + " robot munkatere oldalról, felülről" + (done ? " és térben: " + W.shape : "") });
      svg.innerHTML = s; sk.appendChild(svg); if (v3) v3.set({ pos: pos });
      clear(out);
      out.appendChild(h("p", {}, [h("strong", { text: ROB[t].name + ": " }), done ? W.shape + ". " + W.why : pos <= 0 ? "indítsd el a bejárást!" : W.one ? "a három motor végigjárja a mozgását, a zöld folt nő." : pos <= 1 ? (t === "cart" ? "1. lépés: a T2 és a T3 bejárja az oldalnézet síkját." : t === "scara" ? "1. lépés: az R2 és a T3 mozog, az R1 még áll." : "1. lépés: a kar a saját síkjában mozog, az R1 még áll.") : t === "cart" ? "2. lépés: a T1 ezt a síkot végigtolja oldalra." : "2. lépés: az R1 körbefordítja."]));
      p.ui();
    }
    show(); draw();
    return function () { p.stop(); if (v3) v3.stop(); };
  }

  // ---------------------------------------------------------------- the six motions of a rigid body
  // right-handed: X toward the viewer (down-left), Y right, Z up
  // on: array of six booleans [X, Y, Z, turn about Z, tilt about X, tilt about Y] or null (all shown)
  function dofSvg(on) {
    function c(i, col) { return !on || on[i] ? col : "var(--border)"; }
    function t(i, col) { return !on || on[i] ? fc(col) : MUT; }
    function w(i) { return on && on[i] ? 4 : 2.5; }
    function A(x1, y1, x2, y2, i) { return FA(x1, y1, x2, y2, c(i, C2)).replace(/stroke-width:2/g, "stroke-width:" + w(i)); }
    function ARC(d, x2, y2, ax, ay, i) { return '<path d="' + d + '" style="fill:none;stroke:' + c(i, C1) + ";stroke-width:" + w(i) + '"/>' + FA(ax, ay, x2, y2, c(i, C1)).replace(/stroke-width:2/g, "stroke-width:" + w(i)); }
    var s = '<polygon points="130,96 190,96 190,140 130,140" style="fill:var(--soft);stroke:var(--text);stroke-width:2"/><polygon points="130,96 150,80 210,80 190,96" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/><polygon points="190,96 210,80 210,124 190,140" style="fill:var(--surface);stroke:var(--text);stroke-width:2"/>';
    s += A(202, 110, 296, 110, 1) + FT(306, 115, "Y", t(1, C2)) + A(130, 140, 84, 178, 0) + FT(74, 190, "X", t(0, C2)) + A(170, 88, 170, 18, 2) + FT(158, 20, "Z", t(2, C2));
    s += ARC("M146 52 A24 9 0 1 0 194 52", 194, 51, 190, 57, 3) + FT(204, 50, "forgatás Z körül", t(3, C1), "start");
    s += ARC("M252 90 A9 22 0 1 1 252 131", 251, 131, 258, 128, 5) + FT(262, 150, "dőlés Y körül", t(5, C1));
    s += ARC("M92 146 A20 12 -40 1 0 118 170", 119, 169, 114, 174, 4) + FT(4, 142, "dőlés X körül", t(4, C1), "start");
    return s;
  }

  // ---------------------------------------------------------------- widget: degree-of-freedom check
  var MOT = ["X eltolás", "Y eltolás", "Z eltolás", "Forgatás Z körül", "Dőlés X körül", "Dőlés Y körül"];
  // m: motions that can be set independently of each other
  var CAP = [
    { n: "Descartes (TTT)", d: 3, m: [1, 1, 1, 0, 0, 0] },
    { n: "Hengerkoordinátás (RTT)", d: 3, m: [1, 1, 1, 0, 0, 0], side: "a szerszám iránya a karral együtt fordul" },
    { n: "Gömbkoordinátás (RRT)", d: 3, m: [1, 1, 1, 0, 0, 0], side: "a szerszám iránya a karral együtt fordul és dől" },
    { n: "Descartes + forgató csukló", d: 4, m: [1, 1, 1, 1, 0, 0] },
    { n: "SCARA", d: 4, m: [1, 1, 1, 1, 0, 0] },
    { n: "Delta + forgatás", d: 4, m: [1, 1, 1, 1, 0, 0] },
    { n: "4 tengelyes palettázó", d: 4, m: [1, 1, 1, 1, 0, 0] },
    { n: "Antropomorf, 6 tengely", d: 6, m: [1, 1, 1, 1, 1, 1] },
    { n: "Redundáns antropomorf, 7 tengely", d: 7, m: [1, 1, 1, 1, 1, 1] }
  ];
  function dofWidget(el, ctx) {
    var r = root(el), on = [true, true, true, true, false, false], bs;
    r.appendChild(h("p", { class: "t16-lab", text: "Melyik mozgás kell a feladathoz?" }));
    r.appendChild(h("div", { class: "t16-cols" }, bs = MOT.map(function (x, i) { return btn(x, function () { touch(ctx); on[i] = !on[i]; draw(); }); })));
    r.appendChild(h("p", { class: "t16-lab", text: "Kész példák" }));
    r.appendChild(h("div", { class: "t16-cols" }, [["Beültetés", "111100"], ["Festés", "111111"], ["Ívhegesztés", "111011"], ["Csak átrakás", "111000"], ["Egy dőlés is kell", "111010"]].map(function (x) {
      return btn(x[0], function () { touch(ctx); on = x[1].split("").map(function (c) { return c === "1"; }); draw(); });
    })));
    var svg = sv("svg", { viewBox: "0 0 340 200", role: "img" }), sum = h("div", { class: "t16-box", "aria-live": "polite" }), list = h("ul", { class: "t16-res" });
    var box = h("div", {}), v3 = three(box, svg, { label: "Merev test mozgásai.", ratio: 1.15, floor: false, views: false, cam: SOLIDS.dof.cam, state: on, build: function (b, S) { body6(b, S); } }, ctx);
    r.appendChild(box); r.appendChild(sum); r.appendChild(list);
    r.appendChild(h("p", { class: "t16-note", text: "Alaphelyzetben X feléd mutat, Y jobbra, Z felfelé. Amit nem jelölsz be, azt a feladat nem írja elő. Az ábra csak a mozgásképességet nézi; a teherbírást, a munkateret és a sebességet külön kell ellenőrizni." }));
    function names(f) { return MOT.filter(function (x, i) { return f(i); }).map(function (x) { return x.toLowerCase().replace(/\b([xyz])\b/g, function (c) { return c.toUpperCase(); }); }).join(", "); }
    function draw() {
      bs.forEach(function (b, i) { press(b, on[i]); });
      if (v3) v3.set(on.slice()); svg.innerHTML = dofSvg(on); svg.setAttribute("aria-label", "Kijelölt mozgások: " + (names(function (i) { return on[i]; }) || "nincs"));
      var need = on.filter(Boolean).length, ok = CAP.filter(function (c) { return on.every(function (o, i) { return !o || c.m[i]; }); });
      clear(sum); clear(list);
      if (!need) { sum.appendChild(h("p", { text: "Jelölj ki legalább egy mozgást!" })); return; }
      var best = Math.min.apply(null, ok.map(function (c) { return c.d; })), B = ok.filter(function (c) { return c.d === best; });
      sum.appendChild(h("p", {}, [h("strong", { text: "A feladattér szabadsági foka: " + need + ". " }), "A listából a legkevesebb tengellyel, " + best + " szabadsági fokkal megoldja: " + B.map(function (c) { return c.n; }).join("; ") + "." ]));
      sum.appendChild(h("p", { text: B.length > 1 ? (best === 3 ? "Közülük a Descartes felépítése és irányítása a legegyszerűbb." : "Közülük a teherbírás, a munkatér, a sebesség és az ár dönt.") : "Itt a hat tengely azért kell, mert a listában a kevesebb tengelyűek egyike sem tudja megdönteni a szerszámot." }));
      CAP.forEach(function (c) {
        var y = ok.indexOf(c) >= 0, b = B.indexOf(c) >= 0, miss = names(function (i) { return on[i] && !c.m[i]; }), extra = c.d - need;
        var why = y ? (extra ? "Relatív redundancia: " + extra + " szabadsági fokkal több van a szükségesnél." : "Pontosan annyi szabadsági foka van, amennyi kell.") + (c.d > 6 ? " Abszolút redundancia is: 6-nál több szabadsági fok." : "") + (c.side ? " Vigyázat: " + c.side + "." : "") :
          "Nem tudja önállóan: " + miss + "." + (c.d >= need ? " A szabadsági fokok száma elég lenne, de az irányuk nem megfelelő." : "");
        list.appendChild(h("li", { class: (y ? "y" : "n") + (b ? " b" : "") }, [h("strong", { text: (y ? "✓ " : "✗ ") + c.n }), h("span", { text: c.d + " szabadsági fok" + (b ? ", a legkevesebb, ami elég" : "") }), h("span", { text: why })]));
      });
    }
    draw();
    return function () { if (v3) v3.stop(); };
  }

  // ---------------------------------------------------------------- widget: robot chooser
  var PICK = [["por", "Portál (Descartes + forgató)"], ["sca", "SCARA"], ["del", "Delta"], ["pal", "4 tengelyes palettázó"], ["ant", "Antropomorf, 6 tengely"], ["red", "Redundáns antropomorf"]];
  // verdict: 2 = good choice, 1 = could do it, but not the first choice, 0 = unsuitable
  var TASKS = [
    { n: "Alkatrész-beültetés áramköri lapra", need: ["4: X, Y, Z és forgatás Z körül", "kicsi", "kis, sík terület", "gyors és pontos"],
      v: { por: [2, "Megvan a négy mozgás, merev és pontos."], sca: [2, "Megvan a négy mozgás, vízszintesen gyors, függőlegesen merev."], del: [2, "Forgatással kiegészítve megvan a négy mozgás, és nagyon gyors."], pal: [0, "A mozgásai megvolnának, de zsákok és dobozok rakodására való, nem apró alkatrészhez."], ant: [1, "Képes rá, de két dőlése kihasználatlan. A négytengelyes robot egyszerűbb."], red: [1, "Képes rá, de három szabadsági foka fölösleges."] } },
    { n: "Karosszéria festése", need: ["6: X, Y, Z és három forgatás", "a szórópisztoly", "nagy, ívelt felület körül", "egyenletes pályasebesség"],
      v: { por: [0, "Nem tudja a felületre merőlegesen dönteni a pisztolyt."], sca: [0, "A szerszám tengelye mindig függőleges, nem dönthető."], del: [0, "Nem dönti a szerszámot, és kicsi a munkatere."], pal: [0, "Nem dönti a szerszámot."], ant: [2, "A hat tengely minden irányba beállítja a pisztolyt."], red: [1, "Festésre 6–7 tengelyes kart is használnak, de a hetedik tengely csak akkor indokolt, ha a hozzáféréshez kell."] } },
    { n: "25 kg-os zsákok raklapra rakása", need: ["4: X, Y, Z és forgatás Z körül", "25 kg és a megfogó", "a raklap teljes magassága", "folyamatos ütem"],
      v: { por: [2, "Megvan a négy mozgás, és nagyra építhető."], sca: [0, "A mozgásai megvolnának, de kis alkatrészek átrakására való."], del: [0, "Kicsi a teherbírása és a munkatere."], pal: [2, "Erre a feladatra készül: négy mozgás, zsákok és dobozok rakodása."], ant: [1, "Elég nagy típussal megoldható, de a két dőlés kihasználatlan."], red: [1, "Megoldható lehet, de három szabadsági foka fölösleges."] } },
    { n: "Könnyű csokoládék válogatása futószalagról", need: ["4: X, Y, Z és forgatás Z körül", "nagyon kicsi", "a szalag szélessége", "nagyon gyors"],
      v: { por: [1, "A mozgásai megvannak, de az egész hidat gyorsítania kell, ezért nehezebben tartja az ütemet."], sca: [2, "Alkalmas: kis tárgyakat gyorsan rak át. Ha a tempó még nagyobb, a Delta a jellemző választás."], del: [2, "Tipikus Delta-feladat: kevés a mozgó tömeg, ezért nagyon gyors."], pal: [0, "Nagy terhek rakodására való, nem könnyű darabok gyors válogatására."], ant: [1, "Képes rá, de két dőlése kihasználatlan, és bonyolultabb."], red: [1, "Képes rá, de három szabadsági foka fölösleges."] } },
    { n: "Ívhegesztés változó irányú varraton", need: ["legalább 5: X, Y, Z és két dőlés; jellemzően 6 tengelyes kar", "a hegesztőpisztoly", "a munkadarab körül", "egyenletes pályasebesség"],
      v: { por: [0, "Nem tudja dönteni a pisztolyt."], sca: [0, "A szerszám tengelye mindig függőleges."], del: [0, "Nem dönti a szerszámot."], pal: [0, "Nem dönti a szerszámot."], ant: [2, "Tipikus feladata: helyre viszi és a varrathoz dönti a pisztolyt."], red: [1, "Képes rá, de csak nehéz hozzáférésnél indokolt a hetedik tengely."] } },
    { n: "Szerszámgép kiszolgálása szűk ajtón át, akadályt kerülve", need: ["6 a tárgyhoz, és egy tartalék az akadály miatt", "a munkadarab és a megfogó", "a gép belseje", "a gép ciklusához igazodik"],
      v: { por: [0, "Nem nyúl be akadály mögé, és nem dönti a tárgyat."], sca: [0, "Nem dönti a tárgyat, a karja vízszintes síkban mozog."], del: [0, "Kicsi a munkatere, és nem dönti a tárgyat."], pal: [0, "Nem dönti a tárgyat."], ant: [1, "Ha a hat tengely valamelyik kartartással befér, elég. Ennél a leírásnál a kitéréshez tartalék is kell."], red: [2, "A hetedik tengellyel a kar úgy is kitérhet, hogy a szerszám közben a helyén marad."] } },
    { n: "Ládák áthelyezése egy 15 m hosszú csarnokrészben", need: ["3–4: X, Y, Z, esetleg forgatás", "példa: 80 kg és a megfogó", "nagy téglatest", "közepes"],
      v: { por: [2, "Nagyra építhető, a munkatere téglatest."], sca: [0, "A karja nem ér el ekkora távolságot, és kis terhekre való."], del: [0, "Kicsi a munkatere és a teherbírása."], pal: [0, "A terhet elbírhatja, de egy helyről nem éri át a 15 métert."], ant: [0, "Egy helyről nem éri át a 15 métert."], red: [0, "Egy helyről nem éri át a 15 métert."] } },
    { n: "Apró csavarok behajtása felülről", need: ["a csavarozó helyre vitele: X, Y, Z", "kis csavarozó", "kis, sík terület", "gyors, függőlegesen merev"],
      v: { por: [2, "Alkalmas: merev, pontos, a szerszáma függőleges. A SCARA rendszerint gyorsabb."], sca: [2, "Tipikus feladata: vízszintesen gyors, függőlegesen merev."], del: [1, "A helyre viszi a szerszámot, de erőssége a gyors válogatás, nem a lefelé nyomás."], pal: [0, "Nagy terhek rakodására való."], ant: [1, "Képes rá, de fölöslegesen összetett, és a merevsége függ a karhelyzettől."], red: [1, "Képes rá, de még több fölösleges szabadsági foka van."] } }
  ];
  function chooserWidget(el, ctx) {
    var r = root(el), k = 0, sel = null, score = {}, tb, pb = {};
    r.appendChild(h("p", { class: "t16-lab", text: "Feladat" }));
    r.appendChild(h("div", { class: "t16-eight" }, tb = TASKS.map(function (t, i) { var b = btn(String(i + 1), function () { touch(ctx); k = i; sel = null; draw(); }); b.setAttribute("aria-label", (i + 1) + ". feladat: " + t.n); return b; })));
    var card = h("div", { class: "t16-box" }), fb = h("div", { class: "t16-box", "aria-live": "polite" });
    r.appendChild(card); r.appendChild(h("p", { class: "t16-lab", text: "Melyik robotot választod?" }));
    r.appendChild(h("div", { class: "t16-cols" }, PICK.map(function (p) { return (pb[p[0]] = btn(p[1], function () { touch(ctx); sel = p[0]; if (!(k in score)) score[k] = TASKS[k].v[sel][0] === 2; draw(); })); })));
    r.appendChild(fb);
    r.appendChild(h("p", { class: "t16-note", text: "Példafeladatok. A minősítés a jellemző gyakorlatot tükrözi, egyedi esetben más is lehet jó. Valódi döntés előtt a gyártó adataival is ellenőrizni kell a teherbírást, a kinyúlást és a ciklusidőt." }));
    function draw() {
      var T = TASKS[k]; tb.forEach(function (b, i) { press(b, i === k); });
      PICK.forEach(function (p) { press(pb[p[0]], sel === p[0]); });
      clear(card); clear(fb);
      card.appendChild(h("p", {}, [h("strong", { text: (k + 1) + ". " + T.n })]));
      card.appendChild(h("dl", {}, [].concat.apply([], ["Szabadsági fok", "Teher", "Munkatér", "Sebesség"].map(function (x, i) { return [h("dt", { text: x }), h("dd", { text: T.need[i] })]; }))));
      if (!sel) { fb.appendChild(h("p", { text: "Válassz egy robotot, és megindokoljuk, hogy illik-e a feladathoz." })); return; }
      var v = T.v[sel], good = PICK.filter(function (p) { return T.v[p[0]][0] === 2; }).map(function (p) { return p[1]; });
      fb.appendChild(h("p", {}, [h("strong", { class: v[0] === 2 ? "t16-ok" : v[0] ? "" : "t16-no", text: v[0] === 2 ? "✓ Jó választás. " : v[0] ? "Megoldható, de nem ez az első választás. " : "✗ Nem megfelelő. " }), v[1]]));
      fb.appendChild(h("p", {}, [h("strong", { text: good.length > 1 ? "Elfogadható választások: " : "A jó választás: " }), good.join("; ") + "."]));
      var ks = Object.keys(score); fb.appendChild(h("p", { class: "t16-note", text: "Elsőre jó: " + ks.filter(function (i) { return score[i]; }).length + " / " + ks.length + " megválaszolt feladat." }));
    }
    draw();
  }

  // ---------------------------------------------------------------- 3D figures (assets/solid.js)
  // robot(b, t, q, o): the solid body of model(t, q). Blue parts turn (R), orange parts slide (T), purple: gripper, green: TCP.
  // o: {hi: index of the joint shown moving, plain: no letters, tint: {R4: colour name}, a: opacity, still: no motion arrows}
  function robot(b, t, q, o) {
    o = o || {};
    var m = model(t, q), c = b.c, A = o.a, base = b.f;
    function jc(n) { return (o.tint && o.tint[n] && c[o.tint[n]]) || (n.charAt(0) === "R" ? c.R : c.T); }
    function on(n) { return o.hi !== undefined && o.hi !== null && m.joints[o.hi] && m.joints[o.hi].n === n; }
    function name(n, p, dx, dy) { if (!o.plain) b.label(p, n, n.charAt(0), dx, dy, on(n)); }
    // motion arrows: all joints thin, the moving one thick; none in ghosts
    function turns(n, p, ax, R, from) { if (o.still || (o.hi !== undefined && o.hi !== null && !on(n))) return; b.turn(p, ax, R, on(n) ? 9 : 6, -65, 65, jc(n), from, true); }
    function slides(n, p, v, off, L) { if (o.still || (o.hi !== undefined && o.hi !== null && !on(n))) return; var k = add(p, off, 1); b.arrow(add(k, v, -L), add(k, v, L), on(n) ? 9 : 6, jc(n), true); }
    if (o.at) { b.f = function (p) { return add(base(p), o.at, 1); }; }
    if (m.yaw) { var f0 = b.f, d0 = b.fd, y = m.yaw; b.f = function (p) { return f0(yaw(p, y)); }; b.fd = function (v) { return d0(yaw(v, y)); }; }
    var g = m.joints, P = function (i) { return g[i].p; };
    if (t === "cart") {
      var Y = q[0], X = q[1], z = 520;
      [[-90, -60], [-90, 460], [690, -60], [690, 460]].forEach(function (k) { b.block([k[0], k[1], 250], EX, EZ, [54, 54, 500], c.body, A); b.block([k[0], k[1], 8], EX, EZ, [100, 100, 16], c.dark, A); });
      [-90, 690].forEach(function (x) { b.block([x, 200, z - 4], EY, EZ, [600, 60, 44], c.dark, A); b.block([x, Y, z + 42], EY, EZ, [130, 84, 50], c.T, A); });
      b.block([300, Y, z + 88], EX, EZ, [880, 74, 54], c.body, A); b.block([X, Y - 58, z + 80], EX, EZ, [120, 50, 120], c.T, A);
      b.block([X, Y - 112, (Z0(q[2]) + 700) / 2], EX, EZ, [46, 46, 700 - Z0(q[2])], c.steel, A); b.block([X, Y - 108, z + 80], EX, EZ, [92, 60, 90], c.T, A);
      m.P = [X, Y - 112, q[2] + 60]; m.tcp = [X, Y - 112, q[2]];
      name("T1", [690, Y, z + 60], 14, -4); slides("T1", [690, Y, z + 42], EY, [66, 0, 20], 120); name("T2", [X, Y - 80, z + 150], 0, -12); slides("T2", [X, Y - 30, z + 88], EX, [0, 0, 74], 110); name("T3", [X, Y - 140, z + 60], 0, 6); slides("T3", [X, Y - 112, 400], EZ, [62, 0, 0], 85);
    } else if (t === "cyl") {
      b.drum([0, 0, 14], EZ, 125, 28, c.dark, A); b.drum([0, 0, 62], EZ, 92, 66, c.R, A); b.rod([0, 0, 90], [0, 0, 560], 34, c.steel, A); b.drum([0, 0, 566], EZ, 44, 20, c.dark, A);
      b.block([0, 0, q[1]], EX, EZ, [130, 130, 110], c.T, A); b.block([120, 0, q[1]], EX, EZ, [150, 78, 78], c.body, A);
      b.rod([190, 0, q[1]], [q[2] - 50, 0, q[1]], 21, c.steel, A); b.drum([196, 0, q[1]], EX, 42, 26, c.T, A); b.drum([q[2] - 56, 0, q[1]], EX, 30, 16, c.dark, A);
      name("R1", [0, -90, 62], 0, 0); turns("R1", [0, 0, 62], EZ, 128, [0, -1, 0]); name("T2", [0, -66, q[1]]); slides("T2", [0, 0, q[1]], EZ, [-104, 0, 0], 85); name("T3", [196, -42, q[1]]); slides("T3", [225, 0, q[1]], EX, [0, 0, 74], 80);
    } else if (t === "sph") {
      var e = [cs(q[1]), 0, sn(q[1])], n = [-sn(q[1]), 0, cs(q[1])], S = [0, 0, 350];
      b.drum([0, 0, 14], EZ, 135, 28, c.dark, A); b.drum([0, 0, 64], EZ, 100, 70, c.R, A); b.cone([0, 0, 98], [0, 0, 300], 72, 58, c.body, A);
      [-62, 62].forEach(function (y) { b.beam([0, y, 270], [0, y, 350], EY, 52, 46, 30, c.body, A); }); b.drum(S, EY, 44, 168, c.R, A);
      b.block(add(S, e, 60), e, n, [270, 84, 84], c.body, A); b.rod(add(S, e, 190), add(S, e, q[2] - 50), 22, c.steel, A); b.drum(add(S, e, 200), e, 46, 28, c.T, A); b.drum(add(S, e, q[2] - 56), e, 30, 16, c.dark, A);
      name("R1", [0, -100, 64]); turns("R1", [0, 0, 64], EZ, 138, [0, -1, 0]); name("R2", [0, -90, 350]); turns("R2", [0, -70, 350], EY, 96, [-e[0], 0, -e[2]]); name("T3", add(add(S, e, 200), EY, -44)); slides("T3", add(S, e, 240), e, [n[0] * 76, 0, n[2] * 76], 80);
    } else if (t === "scara") {
      var W = P(2), w = [W[0], W[1]], z4 = 240 - q[2], E = [300, 0, 370], u = unit3([w[0] - 300, w[1], 0]);
      b.drum([0, 0, 14], EZ, 115, 28, c.dark, A); b.cone([0, 0, 28], [0, 0, 320], 74, 62, c.body, A); b.drum([0, 0, 350], EZ, 66, 52, c.R, A);
      b.beam([0, 0, 398], [300, 0, 398], EZ, 66, 54, 50, c.body, A); b.drum([300, 0, 358], EZ, 50, 36, c.R, A);
      b.beam([300, 0, 306], [w[0], w[1], 306], EZ, 54, 44, 72, c.body, A); b.drum([300, 0, 306], EZ, 54.5, 40, c.body, A);
      b.rod([w[0], w[1], z4 - 6], [w[0], w[1], z4 + 215], 15, c.steel, A); b.drum([w[0], w[1], 352], EZ, 36, 26, c.T, A); b.drum([w[0], w[1], z4 + 2], EZ, 27, 30, c.R, A);
      name("R1", [0, 0, 425], 0, -6); turns("R1", [0, 0, 440], EZ, 80, [0, -1, 0]); name("R2", [300, 0, 425], 0, -6); turns("R2", [300, 0, 440], EZ, 70, [0, -1, 0]);
      name("T3", [w[0], w[1], 366], 0, -14); slides("T3", [w[0], w[1], 420], EZ, [u[0] * 62, u[1] * 62, -40], 75); name("R4", [w[0], w[1], z4 + 2], -26, 0); turns("R4", [w[0], w[1], z4 + 2], EZ, 58, [0, -1, 0]);
    } else if (t === "ant" || t === "pal") {
      var sh = P(1), el = P(2), a = q[1], bb = q[1] + q[2], f = [cs(bb), 0, sn(bb)], up = [-sn(bb), 0, cs(bb)], wr = add(el, f, AN.b);
      b.drum([0, 0, 16], EZ, 150, 32, c.dark, A); b.cone([0, 0, 32], [0, 0, 80], 118, 104, c.body, A); b.drum([0, 0, 118], EZ, 106, 74, c.R, A);
      b.cone([0, 0, 155], [0, 0, 312], 98, 76, c.body, A); b.beam([0, 0, 322], sh, EY, 56, 62, 100, c.body, A);
      b.drum(sh, EY, 66, 170, c.R, A); b.beam(add(sh, EY, 0), add(el, EY, 0), EY, 60, 50, 84, c.body, A);
      b.drum(el, EY, 54, 152, c.R, A); b.beam(add(el, f, -34), add(el, f, 70), EY, 52, 44, 100, c.body, A);
      name("R1", [0, -106, 118]); turns("R1", [0, 0, 118], EZ, 146, [0, -1, 0]); name("R2", add(sh, EY, -90)); turns("R2", add(sh, EY, -74), EY, 112, [-cs(a), 0, -sn(a)]); name("R3", add(el, EY, -78)); turns("R3", add(el, EY, -64), EY, 96, [cs(bb - 118), 0, sn(bb - 118)].map(function (v) { return -v; }));
      if (t === "pal") {
        b.cone(add(el, f, 60), wr, 42, 30, c.body, A); b.drum(wr, EY, 36, 92, c.dark, A); b.beam(wr, add(wr, DN, 70), EY, 34, 34, 56, c.body, A); b.drum(add(wr, DN, 100), EZ, 34, 44, c.R, A); b.drum(add(wr, DN, 142), EZ, 28, 16, c.dark, A);
        // the two parallelograms that keep the tool pointing down
        var r1 = [-70, 0, 62], r2 = [44, 0, 52], y0 = 66;
        [[add(add(sh, r1, 1), EY, y0), add(add(el, r1, 1), EY, y0)], [add(add(el, r2, 1), EY, y0), add(add(wr, r2, 1), EY, y0)]].forEach(function (k) { b.rod(k[0], k[1], 9, c.dark, A); k.forEach(function (p) { b.ball(p, 15, c.steel, A); }); });
        b.rod(add(add(el, r1, 1), EY, y0), add(el, EY, y0), 8, c.dark, A); b.rod(add(add(el, r2, 1), EY, y0), add(el, EY, y0), 8, c.dark, A); b.rod(add(add(el, r1, 1), EY, y0), add(add(el, r2, 1), EY, y0), 8, c.dark, A); b.rod(add(add(wr, r2, 1), EY, y0), add(wr, EY, y0), 8, c.dark, A);
        name("R4", add(add(wr, DN, 100), EY, -36), -6, 0); turns("R4", add(wr, DN, 100), EZ, 64, [0, -1, 0]);
      } else {
        var mid = add(el, f, AN.b / 2 + 8), tv = m.tv, ax5 = g[4].ax;
        b.cone(add(el, f, 60), add(mid, f, -20), 43, 40, c.body, A); b.drum(mid, f, 42, 40, c.R0 || jc("R4"), A); b.cone(add(mid, f, 20), add(wr, f, -26), 38, 32, c.body, A);
        b.drum(wr, ax5, 35, 88, jc("R5"), A); b.rod(add(wr, tv, 26), add(wr, tv, AN.r6 - 18), 28, c.body, A); b.drum(add(wr, tv, AN.r6), tv, 32, 36, jc("R6"), A); b.drum(add(wr, tv, AN.r6 + 34), tv, 27, 20, c.dark, A);
        name("R4", add(mid, up, 42), 0, -10); turns("R4", mid, f, 72, [0, -1, 0]); name("R5", add(wr, ax5, ax5[1] > 0 ? -44 : 44), 6, -4); turns("R5", wr, ax5, 68, f); name("R6", add(wr, tv, AN.r6), 24, 2); turns("R6", add(wr, tv, AN.r6), tv, 60, [0, -1, 0]);
      }
    } else if (t === "delta") {
      b.drum([0, 0, DE.z + 34], EZ, 175, 40, c.body, A); b.drum([0, 0, DE.z + 62], EZ, 90, 20, c.dark, A);
      var ce = m.P;
      DE.az.forEach(function (az, i) {
        var ux = [cs(az), sn(az), 0], tx = [-sn(az), cs(az), 0], M = add([0, 0, DE.z], ux, DE.R), E = m.pas[2 * i], Q = m.pas[2 * i + 1];
        b.block(add([0, 0, DE.z + 6], ux, DE.R - 8), ux, EZ, [64, 84, 40], c.dark, A); b.drum(M, tx, 27, 96, c.R, A); b.beam(M, E, tx, 20, 13, 26, c.body, A); b.rod(add(E, tx, -34), add(E, tx, 34), 7, c.dark, A);
        [-30, 30].forEach(function (k) { b.rod(add(E, tx, k), add(Q, tx, k), 5.5, c.steel, A); b.ball(add(E, tx, k), 10, c.dark, A); b.ball(add(Q, tx, k), 10, c.dark, A); });
        name("R" + (i + 1), M, ux[0] * 8, i === 2 ? 4 : -4); turns("R" + (i + 1), M, tx, 62, add(ux, DN, 0.7));
      });
      b.drum(ce, EZ, 52, 16, c.dark, A);
    }
    if (o.tool !== false) {
      // gripper: palm and two jaws, the TCP between the jaw tips
      var Pp = m.P, tv2 = m.tv, jv = m.jv, L = Math.hypot.apply(null, add(m.tcp, Pp, -1)), k = t === "delta" ? 0.62 : 1, h1 = add(Pp, tv2, L * 0.22);
      b.block(h1, jv, tv2, [86 * k, 40 * k, 22 * k], c.G, A); [-1, 1].forEach(function (s) { b.block(add(add(h1, jv, s * 34 * k), tv2, L * 0.42), jv, tv2, [13 * k, 32 * k, L * 0.72], c.G, A); });
      if (!A) { b.ball(m.tcp, t === "delta" ? 8 : 12, c.tcp); if (!o.plain) b.label(m.tcp, "TCP", "tcp", 0, 17); }
    }
    b.f = base; if (d0) b.fd = d0;
    return m;
  }
  function Z0(z) { return z + 50; }
  function unit3(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }

  // Camera of every robot type: target and radius of the sphere that must fit; H: joint values of the portrait.
  var CAM = {
    cart: { cam: { yaw: -62, pitch: 22, at: [300, 170, 305], r: 530 }, q: [200, 330, 190] }, cyl: { cam: { yaw: -62, pitch: 20, at: [170, 0, 280], r: 350 }, q: [0, 330, 430] },
    sph: { cam: { yaw: -62, pitch: 18, at: [175, 0, 285], r: 355 }, q: [0, 20, 440] }, scara: { cam: { yaw: -62, pitch: 22, at: [240, 0, 235], r: 345 }, q: [0, -28, 70, 0] },
    ant: { cam: { yaw: -62, pitch: 14, at: [175, 0, 375], r: 430 }, q: [0, 65, -75, 0, -60, 0] }, pal: { cam: { yaw: -62, pitch: 14, at: [140, 0, 350], r: 420 }, q: [0, 65, -85, 0] },
    delta: { cam: { yaw: -76, pitch: 10, at: [0, 0, 385], r: 300 }, q: [30, 30, 30] }
  };
  // Joint after joint: rest -> far -> back, small enough to stay in the picture.
  function demo(t, q0) {
    var J = ROB[t].j, n = J.length;
    return {
      secs: n * 2.2, steps: n * 2,
      at: function (u) {
        var x = u * n, i = Math.min(n - 1, Math.floor(x)), v = Math.sin((x - i) * 2 * Math.PI), j = J[i], q = q0.slice(), amp = j[5] === "mm" ? (v > 0 ? j[3] - q0[i] : q0[i] - j[2]) : Math.min(j[0] === "R1" && t !== "delta" ? 50 : 60, v > 0 ? j[3] - q0[i] : q0[i] - j[2]);
        q[i] = q0[i] + v * amp; return { q: q, hi: i };
      },
      text: function (u) { var i = Math.min(n - 1, Math.floor(u * n)); return J[i][0] + ": " + J[i][1]; }
    };
  }
  function robotSpec(t, label, cap, o) {
    var K = CAM[t], x = Object.assign({ label: label, cap: cap, ratio: 1.2, cam: K.cam, state: { q: K.q }, play: demo(t, K.q), build: function (b, s) { robot(b, t, s.q, Object.assign({ hi: s.hi }, (o && o.robot) || {})); if (o && o.more) o.more(b, s); } }, (o && o.spec) || {});
    return x;
  }

  // Free body with its six motions. on: six booleans or null
  function body6(b, on) {
    var c = b.c, dim = c.steel;
    function k(i, col) { return !on || on[i] ? col : dim; }
    function w(i) { return on && on[i] ? 7 : 5; }
    b.block([0, 0, 0], EX, EZ, [150, 150, 110], c.body);
    [[EX, 0, 75], [EY, 1, 75], [EZ, 2, 55]].forEach(function (d) { b.arrow([d[0][0] * d[2], d[0][1] * d[2], d[0][2] * d[2]], [d[0][0] * 250, d[0][1] * 250, d[0][2] * 235], w(d[1]), k(d[1], c.T)); });
    b.turn([0, 0, 165], EZ, 62, w(3), -150, 130, k(3, c.R), [0, -1, 0]); b.turn([175, 0, 0], EX, 58, w(4), -150, 130, k(4, c.R), EZ); b.turn([0, 175, 0], EY, 58, w(5), -150, 130, k(5, c.R), EZ);
    function L(i, p, t, r, dx, dy) { b.label(p, t, !on || on[i] ? (r ? "blue" : "orange") : "dim", dx, dy); }
    L(0, [272, 0, 0], "X", 0); L(1, [0, 272, 0], "Y", 0); L(2, [0, 0, 258], "Z", 0);
    L(3, [0, 62, 165], "forgatás Z körül", 1, 62, -8); L(4, [175, 0, -62], "dőlés X körül", 1, -6, 14); L(5, [0, 175, -62], "dőlés Y körül", 1, 16, 14);
  }

  // Arm with seven joints: the elbow can turn about the shoulder–wrist line while the tool stands still.
  function arm7(b, el, a) {
    var c = b.c, S = [0, 0, 330], W = [430, 0, 330], u = EX, mid = add(S, W, 1).map(function (v) { return v / 2; }), r = Math.sqrt(300 * 300 - 215 * 215), E = add(mid, [0, sn(el), cs(el)], r), ax = unit3(cross(add(E, S, -1), u));
    if (a === undefined) { b.drum([0, 0, 14], EZ, 110, 28, c.dark); b.cone([0, 0, 28], [0, 0, 262], 78, 60, c.body); b.drum([0, 0, 150], EZ, 74, 44, c.R); }
    b.ball(S, 58, c.R, a); b.beam(S, E, ax, 44, 38, 62, c.body, a); b.drum(E, ax, 42, 100, c.R, a); b.beam(E, W, ax, 38, 30, 56, c.body, a); b.ball(W, 40, c.R, a);
    if (a === undefined) {
      b.rod(W, add(W, DN, 86), 24, c.body); b.drum(add(W, DN, 92), EZ, 28, 18, c.dark); b.block(add(W, DN, 112), EX, EZ, [82, 38, 20], c.G); [-1, 1].forEach(function (s) { b.block(add(add(W, DN, 142), EX, s * 32), EX, EZ, [12, 30, 48], c.G); });
      b.ball(add(W, DN, 166), 11, c.tcp); b.label(add(W, DN, 166), "TCP: egy helyben marad", "tcp", 0, 18); b.label(E, "könyök", "", 0, -26); b.turn(mid, u, r + 66, 5, -el - 30, -el + 30, c.R, EZ, true);
    }
  }

  var SOLIDS = {
    joints: { label: "Két csuklófajta. A forgó csukló elfordul a tengelye körül, a csúszó csukló egyenesen kitolódik.", cap: "Balra egy forgó csukló (R), jobbra egy csúszó csukló (T). A rajzjelük a vizsgán is ez: kör és négyzet.", ratio: 1.7, sideYaw: -90,
      cam: { yaw: -70, pitch: 20, at: [15, 0, 78], r: 190 }, state: { a: 40, d: 60, hi: null },
      build: function (b, s) {
        var c = b.c, p = [-170, 0, 60], v = [cs(s.a), 0, sn(s.a)];
        b.block([-250, 0, 60], EX, EZ, [150, 70, 60], c.body); b.beam(p, add(p, v, 150), EY, 34, 26, 44, c.body); b.drum(p, EY, 36, 96, c.R); b.turn(add(p, EY, -40), EY, 78, 5, 14, 92, c.R, EX.map(function (x) { return -x; }), true);
        b.block([90, 0, 60], EX, EZ, [190, 80, 80], c.body); b.rod([180, 0, 60], [200 + s.d, 0, 60], 20, c.steel); b.drum([186, 0, 60], EX, 36, 24, c.T); b.drum([200 + s.d, 0, 60], EX, 32, 14, c.dark); b.arrow([150, 0, 132], [290, 0, 132], 5, c.T, true);
        b.label([-170, -48, 60], "R", "R", 0, 0, s.hi === 0); b.label([186, -36, 60], "T", "T", 0, 0, s.hi === 1); b.label([-200, 0, -20], "forgó csukló", "blue", 0, 10); b.label([150, 0, -20], "csúszó csukló", "orange", 0, 10);
      },
      play: { secs: 6, steps: 4, at: function (u) { var i = u < 0.5 ? 0 : 1, v = Math.sin((u * 2 - i) * 2 * Math.PI); return { a: 40 + (i ? 0 : v * 45), d: 60 + (i ? v * 55 : 0), hi: i }; }, text: function (u) { return u < 0.5 ? "R: elfordul a tengelye körül" : "T: kitolódik, majd behúzódik"; } } },
    dof: { label: "Merev test hat mozgása: eltolás X, Y, Z irányban, forgatás Z körül, dőlés X és Y körül.", cap: "Egy szabadon mozgó test hat mozgása: három eltolás (egyenes nyíl) és három forgatás (íves nyíl).", ratio: 1.3, floor: false, cam: { yaw: 32, pitch: 24, at: [45, 45, 25], r: 262 },
      build: function (b) { body6(b, null); } },
    parts: { label: "Hattengelyes robotkar részei: bázis, tagok, csuklók, végperem, szerszám és TCP.", cap: "Hattengelyes robotkar. A kék részek a csuklók. A lila szerszám már nem a robot része: a sötét végperemre csavarozzák.", ratio: 1.2, cam: { yaw: -62, pitch: 14, at: [165, 0, 365], r: 435 }, state: { q: [0, 65, -80, 0, -60, 0] }, play: demo("ant", [0, 65, -80, 0, -60, 0]),
      build: function (b, s) {
        var m = robot(b, "ant", s.q, { plain: true, hi: s.hi, still: s.hi === undefined }), Y = function (p) { return yaw(p, m.yaw); }, j = m.joints;
        b.label(Y([-150, 0, 20]), "bázis", "", -26, 0); b.label(Y(add([0, 0, 380], [cs(s.q[1]), 0, sn(s.q[1])], 150)), "tag", "", -46, 0); b.label(Y(j[2].p), "csukló", "blue", -52, -20);
        b.label(Y(add(m.P, m.tv, -16)), "végperem", "", 62, -4); b.label(Y(add(m.P, m.tv, 40)), "szerszám", "purple", 64, 8); b.label(Y(m.tcp), "TCP", "tcp", 12, 20);
      } },
    cart: robotSpec("cart", "Descartes-robot portál kivitelben: a T1 a hidat, a T2 a kocsit, a T3 a szerszámot csúsztatja.", "Descartes, portál kivitelben: TTT. A T1 a hidat, a T2 a kocsit, a T3 a szerszámot viszi."),
    cyl: robotSpec("cyl", "Hengerkoordinátás robot: R1 fordul, T2 fel-le, T3 ki-be csúszik.", "Hengerkoordinátás robot: RTT. Fordul, emel, kinyúl."),
    sph: robotSpec("sph", "Gömbkoordinátás robot: R1 fordul, R2 dönti a kart, T3 ki-be csúszik.", "Gömbkoordinátás robot: RRT. Fordul, dönti a karját, kinyúl."),
    scara: robotSpec("scara", "SCARA robot: két forgó csukló függőleges tengellyel, egy függőlegesen csúszó csukló és a szerszám forgatása.", "SCARA: RRTR. Mind a négy csukló tengelye függőleges."),
    ant: robotSpec("ant", "Antropomorf robotkar hat forgó csuklóval.", "Antropomorf kar: RRRRRR. Hat forgó csukló."),
    delta: robotSpec("delta", "Delta robot: három motor a felső lapon, három kar tartja a mozgólapot.", "Delta: a három motor (kék) a felső, álló lapon van. A vékony rudak végén hajtás nélküli gömbcsuklók ülnek."),
    pal: robotSpec("pal", "Négytengelyes palettázó robot, a szerszáma mindig lefelé néz.", "Négytengelyes palettázó, jellemző felépítéssel. A vékony rudazat tartja lefelé a szerszámot."),
    wrist: robotSpec("ant", "Hattengelyes kar: az R1, R2, R3 a kézcsukló középpontját viszi helyre, az R4, R5, R6 a szerszám irányát állítja.", "Kék: az első három csukló helyre viszi a kézcsuklót. Zöld: az utolsó három a szerszám irányát állítja.", { robot: { tint: { R4: "good", R5: "good", R6: "good" } } }),
    chain: { label: "Soros és párhuzamos lánc: balra egy antropomorf kar, jobbra egy Delta.", cap: "Balra soros, nyílt lánc: egyetlen út visz a szerszámig. Jobbra párhuzamos, zárt lánc: három út visz ugyanahhoz a laphoz.", ratio: 1.45, cam: { yaw: -80, pitch: 12, at: [130, 0, 370], r: 560 }, floor: { r: 1300 },
      build: function (b) { robot(b, "ant", [0, 70, -85, 0, -45, 0], { plain: true, still: true, at: [-330, 0, 0] }); robot(b, "delta", [35, 20, 30], { plain: true, still: true, at: [560, 0, 120] }); b.label([-250, 0, -60], "soros, nyílt", "", 0, 10); b.label([560, 0, -60], "párhuzamos, zárt", "", 0, 10); } },
    stiff: { label: "A SCARA merevsége: oldalról tolva a csuklók elfordulnak, lefelé nyomva a csapágyak tartják.", cap: "Oldalról tolva a csuklók elfordulnának (halvány kar), csak a motor és a szabályozás tart ellen. Lefelé nyomva a csapágyak tartják a kart.", ratio: 1.3, cam: { yaw: -48, pitch: 34, at: [265, 40, 300], r: 390 },
      state: { k: 1 }, build: function (b, s) {
        var q = [28, -62, 60, 0], m = robot(b, "scara", q, { still: true, plain: true, tool: false }), p = yaw(m.joints[2].p, m.yaw), c = b.c;
        robot(b, "scara", [28 - 15 * s.k, -62 - 8 * s.k, 60, 0], { still: true, plain: true, a: 0.3, tool: false });
        b.arrow([p[0] + 20, p[1] + 235, 306], [p[0] + 6, p[1] + 62, 306], 9, c.bad); b.arrow([p[0], p[1], 660], [p[0], p[1], 480], 9, c.good);
        b.label([p[0] + 20, p[1] + 235, 306], "oldalról: enged", "bad", 20, -14); b.label([p[0], p[1], 660], "lefelé: merev", "good", 0, -14);
      }, play: { secs: 3, steps: 2, at: function (u) { return { k: 0.5 - 0.5 * Math.cos(u * 4 * Math.PI) }; }, text: function () { return "Az oldalirányú erő a csuklókat fordítja el."; } } },
    acc: { label: "Két céltábla: balra a találatok szorosan együtt, de a középponttól távol; jobbra szorosan együtt, középen.", cap: "Piros tű: a koordinátával megadott cél. Kék golyók: ahová a robot többször egymás után odaért.", ratio: 1.75, views: false, cam: { yaw: -78, pitch: 34, at: [0, -20, 10], r: 205 },
      build: function (b) {
        [[-150, 60, 52], [150, 0, 0]].forEach(function (k, i) { var c = b.c; [[110, c.body, 14], [74, c.steel, 18], [36, c.body, 22]].forEach(function (r) { b.drum([k[0], 0, r[2] / 2], EZ, r[0], r[2], r[1]); }); b.rod([k[0], 0, 20], [k[0], 0, 74], 3, c.bad); b.ball([k[0], 0, 76], 8, c.bad);
          [[-11, 8], [10, -11], [13, 11], [-9, -12], [1, 1]].forEach(function (p, j) { if (i && j === 4) return; b.ball([k[0] + k[1] + p[0] * 1.2, k[2] + p[1] * 1.2, i ? 29 : 25], 8, c.R); });
          b.label([k[0], -130, 0], "ismétlési: jó", "good", 0, 6); b.label([k[0], -130, 0], i ? "abszolút: jó" : "abszolút: gyenge", i ? "good" : "bad", 0, 26); });
      } },
    red: { label: "Hét csuklós kar: a könyök körbefordulhat, közben a szerszám egy helyben marad.", cap: "Hét csuklós, redundáns kar. A könyök elfordulhat, közben a TCP egy helyben marad. Halványan két másik karhelyzet.", ratio: 1.3, cam: { yaw: -58, pitch: 16, at: [200, 0, 290], r: 360 }, state: { e: 0 },
      build: function (b, s) { arm7(b, s.e); if (!s.go) { arm7(b, 62, 0.28); arm7(b, -62, 0.28); } },
      play: { secs: 5, steps: 4, at: function (u) { return { e: Math.sin(u * 2 * Math.PI) * 80, go: true }; }, text: function () { return "A könyök mozog, a TCP áll."; } } }
  };

  // ---------- 3D in the widgets ----------
  // box: holder in the widget; sk: the plain drawing (sketch view and fallback)
  function three(box, sk, spec, ctx) {
    clear(box); box.className = "solid-box"; var host = h("div", {}, sk); box.appendChild(host);
    return window.Solid ? Solid.view(host, spec, sk, function () { touch(ctx); }) : null;
  }
  // Wider cameras: the arm may turn all the way round.
  var WIDE = { cart: { at: [300, 190, 320], r: 560 }, cyl: { at: [0, 0, 270], r: 520 }, sph: { at: [0, 0, 330], r: 560 }, scara: { at: [0, 0, 200], r: 520 }, ant: { at: [0, 0, 400], r: 610 }, pal: { at: [0, 0, 360], r: 560 }, delta: { at: [0, 0, 385], r: 320 } };
  function wide(t) { return { yaw: -52, pitch: 22, at: WIDE[t].at, r: WIDE[t].r }; }
  var ROOM = { cart: { r: 540 }, cyl: { at: [0, 0, 230], r: 590 }, sph: { at: [0, 0, 360], r: 610 }, scara: { at: [0, 0, 170], r: 590 }, ant: { at: [0, 0, 400], r: 860 }, delta: {} }; // with the whole working space

  // Region reached so far as a translucent solid. a: growth in the arm plane, b: growth while turning (0…1)
  function volume(b, t, a, bb) {
    var Q = [], i, j, k, c = b.c.good, OP = 0.32;
    function P(r, th, z) { return [r * cs(th), r * sn(th), z]; }
    // faces: quads [[r, z] x 4] of the section; walls: pairs of section points; both turned from lo to hi
    function sweep(faces, walls, lo, hi) {
      var n = Math.max(1, Math.ceil((hi - lo) / 9)), full = hi - lo > 359;
      if (!full) (hi - lo < 0.5 ? [lo] : [lo, hi]).forEach(function (th) { faces.forEach(function (f) { Q.push(f.map(function (p) { return P(p[0], th, p[1]); })); }); });
      if (hi - lo >= 0.5) for (i = 0; i < n; i++) { var u = lo + (hi - lo) * i / n, v = lo + (hi - lo) * (i + 1) / n; walls.forEach(function (w) { Q.push([P(w[0][0], u, w[0][1]), P(w[0][0], v, w[0][1]), P(w[1][0], v, w[1][1]), P(w[1][0], u, w[1][1])]); }); }
    }
    if (t === "cart") {
      var x = Math.max(4, 600 * a), y = Math.max(3, 400 * bb);
      b.block([x / 2, y / 2 - 112, 200], EX, EZ, [Math.round(x), Math.round(y), 300], c, OP, 0.5);
      [0, 1].forEach(function (u) { [0, 1].forEach(function (v) { var X = u * x, Y = v * y - 112, Z = 50 + u * 300; b.rod([X, Y, 50], [X, Y, 350], 3, c); b.rod([0, Y, Z], [x, Y, Z], 3, c); b.rod([v * x, -112, Z], [v * x, y - 112, Z], 3, c); }); }); return;
    }
    if (t === "cyl") { var z1 = 150 + Math.max(3, 300 * a), R = [[250, 150], [550, 150], [550, z1], [250, z1]]; sweep([R], [[R[0], R[1]], [R[1], R[2]], [R[2], R[3]], [R[3], R[0]]], -150, -150 + 300 * bb); }
    if (t === "sph") {
      var f = [], w = [], n = 12, S = function (r, m) { var g = -30 + 75 * a * m / n; return [r * cs(g), 350 + r * sn(g)]; };
      for (k = 0; k < n; k++) { f.push([S(260, k), S(560, k), S(560, k + 1), S(260, k + 1)]); w.push([S(560, k), S(560, k + 1)], [S(260, k), S(260, k + 1)]); }
      w.push([S(260, 0), S(560, 0)], [S(260, n), S(560, n)]); sweep(f, w, -150, -150 + 300 * bb);
    }
    if (t === "scara") {
      var z0 = 180 - Math.max(3, 150 * a), lo = -120, hi = -120 + 240 * bb, m = 26, pr = SCP.filter(function (p, q) { return q % 3 === 0 || q === SCP.length - 1; }).map(function (p) { var l = lo - p[1]; return [p[0], l, Math.min(hi + p[1], l + 359.5)]; });
      var pt3 = function (p, s, z) { return P(p[0], p[1] + (p[2] - p[1]) * s / m, z); };
      for (j = 0; j + 1 < pr.length; j++) { var A = pr[j], B = pr[j + 1]; for (k = 0; k < m; k++) [z0, 180].forEach(function (z) { Q.push([pt3(A, k, z), pt3(B, k, z), pt3(B, k + 1, z), pt3(A, k + 1, z)]); }); [0, m].forEach(function (s) { Q.push([pt3(A, s, z0), pt3(B, s, z0), pt3(B, s, 180), pt3(A, s, 180)]); }); }
      [pr[0], pr[pr.length - 1]].forEach(function (A2) { for (k = 0; k < m; k++) Q.push([pt3(A2, k, z0), pt3(A2, k + 1, z0), pt3(A2, k + 1, 180), pt3(A2, k, 180)]); });
    }
    if (t === "ant" || t === "delta") { // section from the raster: rows of reached cells, left and right side folded together
      var T = raster(t), G = T.G, K = a * STEPS, H = t === "ant" ? 2 : 1, rows = {}, F = [], W = [];
      Object.keys(T.S).forEach(function (r) { var o = rows[Math.floor(r / H)] || (rows[Math.floor(r / H)] = {}); Object.keys(T.S[r]).forEach(function (q) { if (T.S[r][q] <= K) o[q < 0 ? -q - 1 : +q] = 1; }); });
      var L = Object.keys(rows).map(Number).sort(function (p, q) { return p - q; }).map(function (r) {
        var xs = Object.keys(rows[r]).map(Number).sort(function (p, q) { return p - q; }), run = []; xs.forEach(function (v) { var e = run[run.length - 1]; if (e && v - e[1] <= 4) e[1] = v; else run.push([v, v]); });
        return { z: r * G * H, run: run.map(function (e) { return [e[0] < 4 ? 0 : e[0] * G, (e[1] + 1) * G]; }) };
      }).filter(function (r) { return r.run.length; });
      if (!L.length) return;
      L.forEach(function (r, q) {
        r.run.forEach(function (e) { F.push([[e[0], r.z], [e[1], r.z], [e[1], r.z + G * H], [e[0], r.z + G * H]]); });
        var N = L[q + 1]; if (!N) return;
        W.push([[r.run[r.run.length - 1][1], r.z], [N.run[N.run.length - 1][1], N.z]]);
        if (r.run[0][0] && N.run[0][0]) W.push([[r.run[0][0], r.z], [N.run[0][0], N.z]]);
      });
      var e0 = L[0], e1 = L[L.length - 1]; e0.run.forEach(function (e) { W.push([[e[0], e0.z], [e[1], e0.z]]); }); e1.run.forEach(function (e) { W.push([[e[0], e1.z], [e[1], e1.z]]); });
      if (t === "ant") sweep(F, W, -170, -170 + 340 * bb); else sweep(F, W, 0, 360);
    }
    if (Q.length) b.surface(Q, c, OP);
  }

  // ---------------------------------------------------------------- end of 3D figures
  // ---------------------------------------------------------------- static figures
  function LAB(x, y, s, x2, y2, anchor) { var w = s.length * 7.4 + 4; return FL(x2 + "," + y2 + " " + (anchor === "end" ? x - w : x + w) + "," + (y - 4), BR, 1.2) + FT(x, y, s, BOLD, anchor); }
  var FIG_JOINTS = fig(150, "Két csuklófajta: a forgó csukló jele kör, benne R; a csúszó csukló jele négyzet, benne T",
    FT(85, 16, "forgó csukló (R)", fc(C1)) + FL("20,110 85,110", TX, 7) + FL("85,110 136,62", TX, 7) + FL("85,110 150,110", BR, 5, "stroke-dasharray:6 5") + '<path d="M133 110 A48 48 0 0 0 120 78" style="fill:none;stroke:var(--sig1);stroke-width:2.5"/>' + FA(124, 83, 119, 77, C1) + SYM("R", 85, 110) + FT(85, 144, "elfordul") +
    FL("170,8 170,146", "var(--border)", 1) + FT(255, 16, "csúszó csukló (T)", fc(C2)) + FL("190,92 255,92", TX, 10) + FL("255,92 316,92", TX, 4) + FL("318,80 318,104", TX, 5) + FA(262, 66, 312, 66, C2) + FA(262, 66, 212, 66, C2) + SYM("T", 255, 92) + FT(255, 144, "kitolódik, behúzódik"),
    "Rajzold így a vizsgán is: kör a forgó, négyzet a csúszó csukló.");
  var FIG_DOF = fig(200, "Merev test hat mozgása: eltolás X, Y, Z irányban, forgatás Z körül, dőlés X és Y körül", dofSvg(null), "Egy szabadon mozgó test hat mozgása: három eltolás (egyenes nyíl) és három forgatás (íves nyíl). Itt X feléd mutat, Y jobbra; a robotok felülnézetében X jobbra, Y felfelé.");

  var FIG_PARTS = (function () {
    var m = model("ant", [0, 65, -80, 0, -60, 0]), v = { s: 0.32, cx: 190, top: 800 }, gy = v.top * v.s + 6;
    function p(x) { return [150 + (x[0] - v.cx) * v.s, gy - x[2] * v.s]; }
    var j = m.joints.map(function (x) { return p(x.p); }), P = p(m.P), T = p(m.tcp);
    return fig(296, "Hattengelyes robotkar részei: bázis, tagok, csuklók, végperem, szerszám és TCP", GROUND(20, 180, gy) + arm(m, p, "side", { s: v.s, L: true, noTcp: true }) +
      FL(f1(P[0] - 11) + "," + f1(P[1] - 3) + " " + f1(P[0] + 11) + "," + f1(P[1] + 3), C2, 5) + TCPM(T[0], T[1], 5.5) +
      LAB(10, 224, "bázis", 66, gy - 8, "start") + LAB(10, 100, "tag", 106, 96, "start") + LAB(10, 40, "csukló", j[2][0] - 14, j[2][1] - 3, "start") +
      LAB(336, 124, "végperem", P[0] + 12, P[1] + 2, "end") + LAB(336, 160, "szerszám", P[0] + 13, P[1] + 12, "end") + LAB(336, 196, "TCP", T[0] + 6, T[1] + 3, "end") + FT(100, 286, "talaj vagy asztal", MUT),
      "Hattengelyes robotkar vázlata. A szerszám (lila) már nem a robot része, a végperemre (narancs vonal) csavarozzák.");
  })();

  var FIG_CART = portrait("cart", [200, 330, 190], "Portálrobot oldalról: a T1 a hidat, a T2 a kocsit, a T3 a szerszámot csúsztatja, a csuklóképlete TTT", "Descartes, portál kivitelben: TTT. A T1 a rajz síkjára merőlegesen csúszik.");
  var FIG_CYL = portrait("cyl", [0, 330, 430], "Hengerkoordinátás robot oldalról: R1 forog az oszlopnál, T2 fel-le, T3 ki-be csúszik", "Hengerkoordinátás robot: RTT. Fordul, emel, kinyúl.");
  var FIG_SPH = portrait("sph", [0, 20, 440], "Gömbkoordinátás robot oldalról: R1 fordul, R2 dönti a kart, T3 ki-be csúszik", "Gömbkoordinátás robot: RRT. Fordul, dönti a karját, kinyúl.", { v: { top: 640 } });
  var FIG_SCA = portrait("scara", [0, 0, 70, 0], "SCARA oldalról: két forgó csukló függőleges tengellyel, egy függőlegesen csúszó csukló és a szerszám forgatása", "SCARA: RRTR. Mind a négy csukló tengelye függőleges.", { v: { s: 0.46, cx: 270 } });
  var ANTV = { v: { s: 0.34, cx: 300, top: 800 } };
  var FIG_ANT = portrait("ant", [0, 65, -75, 0, -60, 0], "Antropomorf robotkar oldalról, hat forgó csuklóval", "Antropomorf kar: RRRRRR. Hat forgó csukló.", ANTV);
  var FIG_DEL = portrait("delta", [30, 30, 30], "Delta robot oldalról: három motor a felső kereten, három kar tartja a mozgólapot", "Delta: a három motor az álló kereten van, a kis üres körök hajtás nélküli csuklók.", { hh: 240 });
  var FIG_PAL = portrait("pal", [0, 65, -85], "Négytengelyes palettázó robot oldalról, a szerszáma mindig lefelé néz", "Négytengelyes palettázó, jellemző felépítéssel. A kis üres kör hajtás nélküli csukló: rudazat tartja függőlegesen a szerszámot, ezért az végig lefelé néz.", { v: { s: 0.34, cx: 330, top: 800 } });
  var FIG_WRIST = portrait("ant", [0, 65, -75, 0, -60, 0], "Hattengelyes kar: az R1, R2, R3 a kézcsukló középpontját viszi helyre, az R4, R5, R6 a szerszám irányát állítja", "Kék: az első három csukló helyre viszi a kézcsukló középpontját. Zöld: az utolsó három irányba állítja a szerszámot.",
    Object.assign({ col: { R4: GO, R5: GO, R6: GO }, extra: FT(16, 40, "R1–R3: hely", fc(C1), "start") + FT(334, 40, "R4–R6: irány", fc(GO), "end") }, ANTV));

  var FIG_CHAIN = (function () {
    var a = model("ant", [0, 70, -85, 0, -45, 0]), d = model("delta", [35, 20, 30]);
    return fig(212, "Soros és párhuzamos lánc: balra egyetlen lánc visz a talptól a szerszámig, jobbra három lánc tartja ugyanazt a mozgólapot",
      FT(84, 14, "soros, nyílt", BOLD) + FT(256, 14, "párhuzamos, zárt", BOLD) + FL("170,4 170,206", "var(--border)", 1) +
      sideView("ant", a, 20, { cx: 60, gx: [10, 158] }, { s: 0.19, cx: 0, top: 800 }) + sideView("delta", d, 24, { cx: 256 }, { s: 0.29, cx: 0, top: 605 }) + FT(84, 206, "egy út a szerszámig", MUT) + FT(256, 206, "három út a szerszámig", MUT),
      "Balra egy antropomorf kar, jobbra egy Delta.");
  })();

  var FIG_STIFF = (function () {
    var m = model("scara", [28, -62, 60, 0]), g = model("scara", [20, -58, 60, 0]), v = { s: 0.36, cx: 60, top: 420 };
    function pr(k) { return function (p) { var w = yaw(p, k.yaw); return [70 + w[0] * 0.42, 140 - w[1] * 0.42]; }; }
    var T = pr(m)(m.tcp), n = model("scara", [0, 0, 60, 0]), sd = sideView("scara", n, 200, { L: true, cx: 70, gx: [20, 330], H: 372, noTcp: true }, v), tx = 70 + (550 - 60) * 0.36, gy = 200 + 420 * 0.36 + 6;
    return fig(372, "SCARA merevsége: felülnézetben az oldalirányú erő a csuklókat fordítaná el, ezért a kar engedékeny; oldalnézetben a függőleges erőt a csapágyak veszik fel, ezért a kar merev",
      FT(4, 14, "Felülnézet: vízszintes erő", BOLD, "start") + '<g style="opacity:.4">' + arm(g, pr(g), "top", { s: 0.42, noTcp: true }) + "</g>" + arm(m, pr(m), "top", { s: 0.42, L: true, noTcp: true, H: 170 }) + FA(T[0] + 4, T[1] - 52, T[0] + 1, T[1] - 14, BA) + FT(T[0] + 12, T[1] - 36, "erő", fc(BA), "start") + FT(336, 150, "enged", "font-size:15px;" + fc(BA), "end") +
      FL("0,170 340,170", "var(--border)", 1) + FT(4, 186, "Oldalnézet: függőleges erő", BOLD, "start") + sd + FA(tx, gy - 305 * 0.36 - 44, tx, gy - 305 * 0.36 - 15, BA) + FT(tx + 10, gy - 305 * 0.36 - 30, "erő", fc(BA), "start") + FT(336, 306, "merev", "font-size:15px;" + fc(GO), "end"),
      "Oldalról tolva a csuklók elfordulnának (halvány kar), csak a motor és a szabályozás tart ellen. Lefelé nyomva a csapágyak tartják a kart.");
  })();

  var FIG_ACC = (function () {
    function tg(x, dx, dy, a, b, c) { var s = ""; [44, 29, 14].forEach(function (r) { s += FC(x, 66, r, BR, r === 29 ? "var(--soft)" : ""); }); s += FL((x - 5) + ",66 " + (x + 5) + ",66", BA) + FL(x + ",61 " + x + ",71", BA);
      [[-4, 3], [3, -4], [5, 4], [-3, -4], [0, 1]].forEach(function (p) { s += FC(x + dx + p[0], 66 + dy + p[1], 2.6, C1, C1); }); return s + FT(x, 130, a, fc(b)) + FT(x, 148, c, ""); }
    return fig(156, "Két céltábla: balra a találatok szorosan együtt, de a középponttól távol; jobbra szorosan együtt, középen", tg(85, 25, -22, "ismétlési: jó", GO, "abszolút: gyenge") + tg(255, 0, 0, "ismétlési: jó", GO, "abszolút: jó"),
      "Piros kereszt: a koordinátával megadott cél. Kék pontok: ahová a robot többször egymás után odaért.");
  })();

  var FIG_RED = (function () { // planar three-link arm, same TCP, three postures
    var B = [60, 176], T = [222, 106], L = [92, 84, 60], s = "";
    [[-50, C1, 1], [0, BR, 0.75], [45, BR, 0.75]].forEach(function (k, i) {
      var w = [T[0] - L[2] * cs(k[0]), T[1] + L[2] * sn(k[0])], dx = w[0] - B[0], dy = B[1] - w[1], d = Math.hypot(dx, dy), al = Math.atan2(dy, dx) + Math.acos((L[0] * L[0] + d * d - L[1] * L[1]) / (2 * L[0] * d)), e = [B[0] + L[0] * Math.cos(al), B[1] - L[0] * Math.sin(al)];
      s = '<g style="opacity:' + k[2] + '">' + FL([B, e, w, T].map(pt).join(" "), i ? BR : TX, i ? 3 : 6, i ? "stroke-dasharray:7 4;" : "stroke-linecap:round;") + (i ? FC(f1(e[0]), f1(e[1]), 4, BR) + FC(f1(w[0]), f1(w[1]), 4, BR) : SYM("R2", e[0], e[1]) + SYM("R3", w[0], w[1])) + "</g>" + s;
    });
    return fig(204, "Három forgó csuklójú síkbeli kar: ugyanazt a pontot háromféle kartartással is eléri", GROUND(20, 110, 190) + FL("60,190 60,176", TX, 7) + s + SYM("R1", B[0], B[1]) + TCPM(T[0], T[1], 6) + FT(234, 111, "TCP", fc(C4), "start"),
      "Síkbeli kar három forgó csuklóval. Ha csak a pont helye számít (2 adat), egy szabadsági fok fölös marad: ugyanaz a pont több kartartással is elérhető.");
  })();

  // ---------------------------------------------------------------- content
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var L = D.L, T = D.T, TX = "var(--text)", BO = "font-weight:700", SF = "fill:var(--surface);stroke-width:2.5;stroke:";
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: q[4] || 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); }

    // ---- joints: circle = revolute (dashed line = its axis; without it the axis is perpendicular to the page), square = prismatic (arrow = direction)
    function part(id, name, draw, w) { return { id: id, name: name, g: "part", w: w || 40, h: 40, vw: 60, icon: ["-28 -28 56 56", draw()], big: true, rots: id === "tool" ? [0, 90, 180, 270] : [0], node: true, draw: draw }; }
    var AR = "var(--sig2)", RO = "var(--sig1)";
    function rot(axis) { return function () { return (axis ? L(axis, RO, 2, "stroke-dasharray:5 3;") : "") + '<circle r="14" style="' + SF + RO + '"/>' + T(0, 4.5, "R", BO); }; }
    function arrow2(x) { return L("-14,0 14,0", AR, 2) + L("-9,-4 -14,0 -9,4", AR, 2) + L("9,-4 14,0 9,4", AR, 2); }
    function slide(v) { return function () { return '<rect x="-13" y="-13" width="26" height="26" style="' + SF + AR + '"/>' + T(0, 4.5, "T", BO) + '<g transform="' + (v ? "translate(22 0) rotate(90)" : "translate(0 -21)") + '">' + arrow2() + "</g>"; }; }
    var JOINTS = [part("rv", "forgó csukló, függőleges tengely", rot("0,-26 0,26")), part("ra", "forgó csukló, vízszintes tengely", rot("-26,0 26,0")), part("rp", "forgó csukló, lapra merőleges tengely", rot()), part("tv", "csúszó csukló, függőleges", slide(true)), part("th", "csúszó csukló, vízszintes", slide(false)),
      part("ball", "gömbcsukló", function () { return '<circle r="13" style="fill:' + TX + '"/>' + L("-20,8 -12,18 12,18 20,8", TX, 2.5); }),
      part("base", "bázis", function () { return '<path d="M-10 -12H10L20 8H-20Z" style="fill:var(--muted)"/>' + L("-28,8 28,8", TX, 2.5) + [-22, -10, 2, 14, 26].map(function (x) { return L(x + ",8 " + (x - 7) + ",16", TX, 1.5); }).join(""); }),
      part("tool", "szerszám a TCP-vel", function () { return L("0,-18 0,-6", "var(--sig3)", 3) + L("-10,10 -10,-6 10,-6 10,10", "var(--sig3)", 3) + '<path d="M0 4L6 10L0 16L-6 10Z" style="fill:var(--sig4)"/>'; })];
    var FORM = { f1: "RTT", f2: "RRT", f3: "RRTR", f4: "RRRRRR", f5: "TTT" }, SPACE = { m1: "hengergyűrű", m2: "gömbhéj része", m3: "vese alakú alap", m4: "gömbszerű, üreggel", m5: "téglatest" };
    var TRAIT = { t1: "a szerszám iránya a karral fordul", t2: "a szerszám a karral dől", t3: "függőlegesen merev, oldalra enged", t4: "R1–R3: hely, R4–R6: irány", t5: "R1–R3: irány, R4–R6: hely", t6: "a motorok az álló kereten vannak" };
    function labels(o) { return Object.keys(o).map(function (k) { return D.label(k, o[k]); }); }
    function pick(b, set, right, missing, why) { var o = {}; Object.keys(set).forEach(function (k) { if (k !== right) o[k] = why(k); }); b.choice(right, o, missing); }

    function robot(d) {
      return { id: d.id, title: d.title, notes: [["Mi a csuklóképlete?", "f1 f2 f3 f4 f5"], ["Milyen a munkatere?", "m1 m2 m3 m4 m5"], ["Melyik állítás igaz rá?", "t1 t2 t3 t4 t5 t6"]], w: 340, h: 390, wires: true, flow: true, links: true, task: d.task,
        parts: JOINTS.concat(labels(FORM), labels(SPACE), labels(TRAIT)), solution: { p: S(d.p.concat([["l1", 170, 305, d.f], ["l2", 170, 335, d.m], ["l3", 170, 365, d.t]])), w: W(d.w) }, say: d.say,
        check: function (b) {
          b.foreign({ ball: "Az itt tárgyalt csuklók egyetlen szabadsági fokot adnak: forgók vagy csúszók." });
          pick(b, FORM, d.f, "Hiányzik a csuklóképlet.", function () { return "A csuklóképletet a bázistól a szerszámig olvassuk: forgó R, csúszó T."; });
          pick(b, SPACE, d.m, "Hiányzik a munkatér alakja.", function () { return d.space; });
          pick(b, TRAIT, d.t, "Hiányzik a típus egy jellemzője.", function (k) { return k === "t5" && d.t === "t4" ? "Fordítva: az első három csukló viszi helyre a kézcsukló középpontját." : "Ez egy másik robottípus jellemzője."; });
          var base = b.one("base", "Hiányzik, amihez a kar rögzül."), tool = b.one("tool", "Hiányzik a kar vége, amellyel dolgozik."), J = b.P.filter(function (p) { return ["rv", "ra", "rp", "tv", "th"].indexOf(p.t) >= 0; });
          var A = b.arrows();
          function next(p) { return A.filter(function (e) { return e[0] === p || e[1] === p; }).map(function (e) { return e[0] === p ? e[1] : e[0]; }); }
          if (!J.length) { b.issue("missing", "Hiányoznak a csuklók."); return; }
          if (!A.length) { b.issue("edge", "A csuklókat merev tagok kötik össze."); return; }
          if (!base || !tool) return;
          var chain = [], seen = [base], cur = base, fork = false;
          for (;;) { var n = next(cur).filter(function (q) { return seen.indexOf(q) < 0; }); if (n.length > 1) fork = true; if (!n.length || fork) break; cur = n[0]; seen.push(cur); if (cur === tool) break; chain.push(cur); }
          if (fork || next(tool).length > 1 || A.length > J.length + 1) { b.issue("edge", "Ez a kar nyílt, soros lánc: a bázistól egyetlen út vezet a szerszámig, elágazás és hurok nélkül.", cur); return; }
          if (cur !== tool) { b.issue("edge", "A lánc megszakad: a bázistól a szerszámig minden elemet össze kell kötni.", cur); return; }
          if (J.length > chain.length) { b.issue.apply(null, ["edge", "Nem része a láncnak."].concat(J.filter(function (p) { return chain.indexOf(p) < 0; }))); }
          b.sequence(d.chain(chain).map(function (w, i) { var a = [].concat(w[0]); return [chain[i] && a.indexOf(chain[i].t) >= 0 ? chain[i].t : a[0], w[1]]; }), chain);
        } };
    }

    var cyl = robot({ id: "hengerkoordinatas", title: "Hengerkoordinátás robot", f: "f1", m: "m1", t: "t1", space: "Egy téglalapot forgat körbe az első csukló, és a kar nem húzható vissza a tengelyig.",
      task: "Rajzold fel oldalról a hengerkoordinátás robotot csuklójelekkel a bázistól a szerszámig!",
      chain: function () { return [["rv", "Az első csukló az oszlop körül forgat."], ["tv", "A második csukló a kart az oszlopon fel-le viszi."], ["th", "A harmadik csukló a kart ki-be tolja."]]; },
      p: [["base", 80, 260], ["rv", 80, 200], ["tv", 80, 100], ["th", 170, 100], ["tool", 270, 100, "tool", 270]], w: [["base", "rv"], ["rv", "tv"], ["tv", "th"], ["th", "tool"]],
      say: ["RTT: forog, fel-le és ki-be csúszik. A TCP helyét szög, magasság és sugár adja meg.", "Munkatere hengergyűrű, középen üres, mert a kar nem húzható vissza a tengelyig.", "Körben eléri a környezetét, de a szerszám iránya a karral együtt fordul. Ma ritka."] });
    var sph = robot({ id: "gombkoordinatas", title: "Gömbkoordinátás robot", f: "f2", m: "m2", t: "t2", space: "Egy ívelt sávot forgat körbe az első csukló.",
      task: "Rajzold fel oldalról a gömbkoordinátás robotot csuklójelekkel a bázistól a szerszámig!",
      chain: function () { return [["rv", "Az első csukló az egész kart fordítja."], ["rp", "A második csukló a kart emeli, dönti."], ["th", "A harmadik csukló a kart ki-be tolja."]]; },
      p: [["base", 80, 260], ["rv", 80, 200], ["rp", 80, 120], ["th", 170, 90], ["tool", 270, 60, "tool", 270]], w: [["base", "rv"], ["rv", "rp"], ["rp", "th"], ["th", "tool"]],
      say: ["RRT: fordul, a karját emeli vagy dönti, és kinyúl.", "Munkatere gömbhéj része.", "Csúszópálya nélkül emel, de a szerszám a karral együtt dől. Ilyen volt az Unimate."] });
    var scara = robot({ id: "scara", title: "SCARA robot", f: "f3", m: "m3", t: "t3", space: "Két vízszintesen forduló tag rajzolja az alapot, a függőleges csúszás adja a magasságot.",
      task: "Rajzold fel oldalról a SCARA robotot csuklójelekkel a bázistól a szerszámig úgy, hogy a szerszámot külön csukló forgassa a végén!",
      chain: function () { return [["rv", "Az első forgó csukló tengelye függőleges."], ["rv", "A második forgó csukló tengelye is függőleges: a kar vízszintesen mozog."], ["tv", "A harmadik csukló függőlegesen csúszik."], ["rv", "Az utolsó csukló a szerszámot forgatja a függőleges tengely körül."]]; },
      p: [["base", 60, 260], ["r1", 60, 70, "rv"], ["r2", 170, 70, "rv"], ["tv", 270, 90], ["r4", 270, 160, "rv"], ["tool", 270, 220]], w: [["base", "r1"], ["r1", "r2"], ["r2", "tv"], ["tv", "r4"], ["r4", "tool"]],
      say: ["RRTR (az utolsó két csukló cserélhető: RRRT), négy szabadsági fok: X, Y, Z és forgatás Z körül.", "Oldalirányban engedékeny, mert ott csak a motor tart ellen; függőlegesen a csapágyak tartják, ezért merev.", "Szereléshez jó: a csap a furatban oldalra igazodhat. Dönteni nem tud."] });
    var six = robot({ id: "antropomorf", title: "Hattengelyes kar", f: "f4", m: "m4", t: "t4", space: "A hosszú kar gömbszerű teret ér el, a talp körül üreg marad.",
      task: "Rajzold fel oldalról a hattengelyes antropomorf kart csuklójelekkel a bázistól a szerszámig!",
      chain: function () { return [["rv", "R1 a talpon fordít: a tengelye függőleges."], ["rp", "R2 a váll: a kart előre-hátra dönti."], ["rp", "R3 a könyök: az alkart emeli."], [["ra", "rv"], "R4 az alkar hossztengelye körül forgat."], ["rp", "R5 a kézcsuklót hajlítja."], [["rv", "ra"], "R6 a szerszámot a saját tengelye körül forgatja."]]; },
      p: [["base", 60, 270], ["r1", 60, 210, "rv"], ["r2", 60, 130, "rp"], ["r3", 110, 50, "rp"], ["r4", 180, 50, "ra"], ["r5", 250, 50, "rp"], ["r6", 280, 120, "rv"], ["tool", 280, 180]], w: [["base", "r1"], ["r1", "r2"], ["r2", "r3"], ["r3", "r4"], ["r4", "r5"], ["r5", "r6"], ["r6", "tool"]],
      say: ["RRRRRR: hat szabadsági fok, a szerszám bármilyen irányba állítható.", "Az első három csukló a kézcsukló középpontját viszi helyre, a másik három a szerszám irányát állítja.", "Sokoldalú, de drágább, és szinguláris helyzetei vannak. Hegesztés, festés, összetett szerelés."] });
    return [cyl, sph, scara, six];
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
    function link(a, b, col, w) { return L([a, b], col, w || 9); }
    function jt(p, r) { return K.C(p[0], p[1], r || 7, K.ON, "var(--bg)", 3); }
    function grip(p, ang) { var c = Math.cos(ang), s = Math.sin(ang); return L([[p[0] - 7 * s, p[1] + 7 * c], [p[0] - 7 * s + 12 * c, p[1] + 7 * c + 12 * s]], K.LO, 3) + L([[p[0] + 7 * s, p[1] - 7 * c], [p[0] + 7 * s + 12 * c, p[1] - 7 * c + 12 * s]], K.LO, 3) + L([[p[0] - 7 * s, p[1] + 7 * c], [p[0] + 7 * s, p[1] - 7 * c]], K.LO, 3); }
    return {
      joints: { h: 226, secs: 10, still: 0.4, label: "Forgó és csúszó csukló: a forgó csukló vége ívet, a csúszóé egyenest rajzol.",
        steps: [[0, "R, a forgó csukló: elfordul, mint az ajtó. A vége körívet rajzol."], [0.5, "T, a csúszó csukló: kijjebb-beljebb megy, mint a fiók. A vége egyenest rajzol."]],
        draw: function (u, s) {
          var r = u < 0.5, q = 0.5 - 0.5 * Math.cos((u % 0.5) / 0.5 * 2 * PI), a = r ? (-20 - 100 * q) * PI / 180 : -20 * PI / 180, e = r ? 0 : q, o = "", c = [78, 150], R = 76, P = [], i;
          for (i = 0; i <= 30; i++) { var b = (-20 - 100 * i / 30) * PI / 180; P.push([c[0] + R * Math.cos(b), c[1] + R * Math.sin(b)]); }
          o += L(P, K.LO, 2.5, "stroke-dasharray:5 5;opacity:" + (r ? 1 : 0.35) + ";") + K.R(c[0] - 26, c[1] + 6, 52, 16, K.ON, "var(--surface)", 3) + link(c, [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)], r ? K.ELE : K.OFF) + jt(c, 9) + K.DOT(c[0] + R * Math.cos(a), c[1] + R * Math.sin(a), K.LO, 6);
          var x0 = 206, xe = x0 + 44 + 62 * e; o += L([[x0 + 44, 112], [x0 + 108, 112]], K.LO, 2.5, "stroke-dasharray:5 5;opacity:" + (r ? 0.35 : 1) + ";") + K.R(x0, 136, 52, 28, K.ON, "var(--surface)", 3) + K.R(x0 + 10, 143, xe - x0 - 10, 14, r ? K.OFF : K.ELE, r ? K.OFF : K.ELE, 2, 1) + K.R(x0, 136, 40, 28, K.ON, "var(--surface)", 3) + K.DOT(xe, 150, K.LO, 6) + L([[xe, 144], [xe, 118]], K.LO, 1.5, "stroke-dasharray:3 4;");
          o += T(78, 24, "R – forgó", r ? K.fc(K.ELE) + "font-size:17px;" : K.B + "font-size:17px;") + T(258, 24, "T – csúszó", r ? K.B + "font-size:17px;" : K.fc(K.ELE) + "font-size:17px;") + T(78, 200, "mint az ajtó", K.MUT) + T(258, 200, "mint a fiók", K.MUT) + L([[170, 36], [170, 206]], "var(--border)", 1.2);
          return o + T(78, 218, "ív", r ? K.fc(K.LO) : K.MUT) + T(258, 218, "egyenes", r ? K.MUT : K.fc(K.LO));
        } },
      sweep: { h: 266, secs: 14, still: 0.97, label: "Munkatér felülnézetben: a ki-be csúszó kar egy szakaszt rajzol, körbefordítva gyűrűt, a közepén üreggel.",
        steps: [[0, "Csak a csúszó csukló mozog: a szerszám egy egyenes szakaszt ér el."], [0.25, "Most forog is az oszlop. A szakasz körbesöpör, és egyre nagyobb területet fest be."], [0.85, "Kész a gyűrű. A közepe üres maradt: teljesen visszahúzni nem lehet a kart."]],
        draw: function (u, s) {
          var c = [170, 122], r0 = 40, r1 = 104, a = u < 0.25 ? 0 : K.clamp((u - 0.25) / 0.58, 0, 1) * 2 * PI, k = u < 0.25 ? 0.5 - 0.5 * Math.cos(u / 0.25 * 2 * PI) : 0.5 - 0.5 * Math.cos((u - 0.25) * 60), r = r0 + (r1 - r0) * k, P = [], i, n = Math.max(1, Math.round(a / 0.08)), o = "";
          function pt(q, b) { return [c[0] + q * Math.cos(b), c[1] + q * Math.sin(b)]; }
          if (a > 0.01) { for (i = 0; i <= n; i++) P.push(pt(r1, a * i / n)); for (i = n; i >= 0; i--) P.push(pt(r0, a * i / n)); o += L(P.concat([P[0]]), K.HI, 1.5, "fill:var(--good);fill-opacity:.22;"); }
          o += L([pt(r0, a), pt(r1, a)], K.HI, 4, "opacity:.6;") + L([c, pt(r - 6, a)], K.ELE, 9) + L([pt(r - 6, a), pt(r, a)], K.LO, 5) + K.C(c[0], c[1], 17, K.ON, "var(--surface)", 3) + T(c[0], c[1] + 5, u < 0.25 ? "T" : "R+T", K.B + "font-size:12px;") + K.DOT(pt(r, a)[0], pt(r, a)[1], K.LO, 6);
          return o + T(170, 256, u < 0.25 ? "egy szakasz" : u > 0.83 ? "hengergyűrű, középen üreggel" : "a szakasz körbesöpör", K.fc(u > 0.83 ? K.HI : K.ON));
        } },
      elbow: { h: 236, secs: 11, still: 0.3, label: "Redundancia: a háromcsuklós kar könyöke elmozdul, a szerszám végpontja közben egy helyben marad, így kikerül egy akadályt.",
        steps: [[0, "A szerszám hegye a helyén áll. Figyeld a könyököt, ne a hegyét!"], [0.3, "A könyök átmozdul, a hegye meg sem moccan. Ez a fölös szabadsági fok."], [0.6, "Jön egy akadály? A kar kitér előle, és közben tovább dolgozik."]],
        draw: function (u, s) {
          var B = [62, 176], Q = [252, 140], l1 = 92, l2 = 86, l3 = 62, sw = u < 0.3 ? 0.5 - 0.5 * Math.cos(u / 0.3 * PI) * 0.4 - 0.3 : 0, ph;
          ph = u < 0.3 ? 0.12 * Math.sin(u / 0.3 * 2 * PI) + 0.15 : u < 0.6 ? 0.15 + 0.75 * K.ramp(u, 0.3, 0.6) : u < 0.86 ? 0.9 : 0.9 - 0.75 * K.ramp(u, 0.86, 1);
          function arm(p) { var g = (150 + 95 * p) * PI / 180, W = [Q[0] + l3 * Math.cos(g), Q[1] + l3 * Math.sin(g) * -1 * -1], dx = W[0] - B[0], dy = W[1] - B[1], d = Math.min(l1 + l2 - 0.5, Math.hypot(dx, dy)), al = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)), a = Math.atan2(dy, dx) - al; return [B, [B[0] + l1 * Math.cos(a), B[1] + l1 * Math.sin(a)], W, Q]; }
          var o = L([[20, 192], [320, 192]], K.OFF, 2), G = arm(0.9), H = arm(0.15), A = arm(ph); [G, H].forEach(function (P) { o += L(P, "var(--border)", 5); });
          var ob = K.clamp((u - 0.56) / 0.08, 0, 1) * (u < 0.86 ? 1 : 0); if (ob > 0) o += K.C(H[2][0] - 14, H[2][1] - 4, 15 * ob, K.BAD, "var(--bg)", 3) + T(H[2][0] - 14, H[2][1] + 1, "!", K.fc(K.BAD) + "font-size:17px;");
          o += K.R(B[0] - 22, 178, 44, 14, K.ON, "var(--surface)", 3) + link(A[0], A[1], K.ELE, 10) + link(A[1], A[2], K.ELE, 9) + link(A[2], A[3], K.ELE, 7) + jt(A[0]) + jt(A[1]) + jt(A[2], 6) + K.DOT(Q[0], Q[1], K.BAD, 7) + K.C(Q[0], Q[1], 13, K.BAD, "none", 1.5);
          return o + T(Q[0] + 20, Q[1] + 36, "a hegye áll", K.fc(K.BAD), "middle") + T(170, 222, u < 0.3 ? "egy pont, többféle kartartás" : u < 0.6 ? "a könyök vándorol" : "kitér az akadály elől", K.B);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["16"] = {
    id: "16",
    drawings: drawings,
    solids: SOLIDS,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-robot", level: "alap", src: "A2; R1; H22",
        title: "„Vegyél nekünk egy robotot!”",
        html:
          STORY(`<p>Első munkanapod. Négy ügyfél vár: egy <strong>csokigyár</strong>, ahol a bonbonokat kell dobozba rakni a futószalagról. Egy <strong>telefongyár</strong>, ahol apró csavarokat kell becsavarni. Egy <strong>cementgyár</strong>, ahol a zsákokat kell raklapra pakolni. És egy <strong>autógyár</strong>, ahol karosszériát festenek.</p><p>Mind ugyanazt mondja: „Vegyél nekünk egy robotot!” De <strong>melyiket</strong>? Ez a tétel.</p>`) +
          `<h3>Mi számít robotnak?</h3>` +
          "<p>Az ipari robot önműködő gép, amely szerszámot vagy tárgyat mozgat. Három dolog jellemzi:</p>" +
          "<ul><li><strong>Újraprogramozható:</strong> ugyanaz a gép ma dobozt rak, holnap más programmal csavaroz.</li>" +
          "<li><strong>Legalább három független mozgásra képes,</strong> például előre, oldalra és felfelé.</li>" +
          "<li><strong>Tudja, hol tart:</strong> méri a saját helyzetét.</li></ul>" +
          "<p>A legismertebb fajta a <strong>robotkar</strong>. A felépítése a saját karodhoz hasonlít: merev darabok, köztük mozgatható ízületek.</p>" +
          fig3("parts", FIG_PARTS) +
          "<ul><li><strong>Bázis</strong> (base): a rögzített talp, ide csavarozzák a gépet.</li>" +
          "<li><strong>Tag</strong> (link): merev darab, mint a karodban a felkar vagy az alkar. A bázis is tag.</li>" +
          "<li><strong>Csukló</strong> (joint): két tagot köt össze, és egyféle mozgást enged közöttük. A gép minden mozgatható ízületét így hívjuk, nem csak a kar végén lévőt.</li>" +
          "<li><strong>Végperem</strong> vagy szerszámkarima (flange): a kar végén lévő felület, erre rögzítik a szerszámot.</li>" +
          "<li><strong>Szerszám</strong> (tool): megfogó, hegesztőpisztoly, csavarozó. Külön darab, a feladathoz választják.</li>" +
          "<li><strong>TCP</strong> (Tool Center Point): a szerszám munkapontja, például a megfogó két pofája közti pont. A feladat ennek a pontnak a mozgásáról szól.</li></ul>" +
          "<p>A robotokat aszerint soroljuk típusokba, hogy milyen csuklók milyen sorrendben követik egymást. Ez a <strong>kinematikai felépítés</strong>. (A kinematika a mozgás leírása, az erők nélkül.)</p>" +
          THINK(`A garázskapu-nyitó magától mozog, és motor hajtja. Robot?`, `<strong>Nem</strong> ipari robot: egyetlen mozgása van, és nem lehet más feladatra átprogramozni.`) +
          SAY(`Az ipari robot önműködő, újraprogramozható gép, amely legalább három független mozgásra képes, és ismeri a saját helyzetét. A robotkar merev tagokból és csuklókból áll, a bázistól a végperemig. A szerszám nem a robot része, a munkapontja a TCP.`),
        keyPoints: [
          "Ipari robot: önműködő, újraprogramozható, legalább három független mozgásra képes, és ismeri a saját helyzetét.",
          "A robotkar merev tagokból és csuklókból áll, a bázistól a végperemig.",
          "A szerszám nem a robot része; a munkapontja a TCP."
        ]
      },
      {
        id: "alap-csuklok", level: "alap", src: "A2; H14; H19",
        title: "Ajtó és fiók: a kétféle csukló",
        html:
          STORY(`Nézz körül a szobában. Az ajtó <strong>elfordul</strong>. A fiók <strong>kicsúszik</strong>. Gratulálok, ismered az ipari robotok összes hajtott csuklóját. Minden robot ebből a kettőből épül, csak más sorrendben.`) +
          `<h3>Forog vagy csúszik</h3>` +
          LOOP("joints", `A lila nyom a szerszám végének útja: forgó csuklónál ív, csúszónál egyenes.`) +
          "<p>Az ipari robotok alaptípusait kétféle hajtott csukló mozgatja (hajtott: motor mozgatja):</p>" +
          "<ul><li><strong>Forgó</strong> (rotációs) csukló, jele <strong>R</strong>: elfordul, mint az ajtó a zsanéron vagy a könyököd.</li>" +
          "<li><strong>Csúszó</strong> (transzlációs) csukló, jele <strong>T</strong>: egyenesen mozog, mint a fiók. (Néhol P betűvel jelölik.)</li></ul>" +
          fig3("joints", FIG_JOINTS) +
          "<h3>Szabadsági fok: hányféleképpen mozdulhat?</h3>" +
          "<p>A <strong>szabadsági fok</strong> (Degrees of Freedom, DoF) megmondja, hány független adat kell egy test helyzetének megadásához. Ennyi egymástól független mozgása van.</p>" +
          "<ul><li>Fiók: 1. Elég megmondani, mennyire van kihúzva.</li>" +
          "<li>Ajtó: 1. Elég a nyitás szöge.</li>" +
          "<li>Könyv, amelyet az asztalon tologatsz: 3. Kell a helye két irányban, és az, hogy merre fordul.</li>" +
          "<li>Szabadon repülő tárgy, például egy feldobott dobókocka: 6. Három adat a helye, három az, hogy merre fordul és dől.</li></ul>" +
          fig3("dof", FIG_DOF) +
          "<p>Két elnevezést végig használunk. A függőleges tengely körüli elfordulás a <strong>forgatás Z körül</strong>. A másik két forgatás a <strong>dőlés</strong>: a szerszám már nem függőlegesen áll.</p>" +
          "<p>Egy csukló egy mozgást ad, ezért az olyan karnál, ahol a csuklók egymás után sorakoznak, annyi a szabadsági fok, ahány csukló.</p>" +
          THINK(`Hány szabadsági foka van egy egérnek az egérpadon?`, `<strong>Három</strong>: két irányba tolod, és elfordíthatod. Emelni és dönteni nem szoktad.`) +
          SAY(`Kétféle hajtott csukló van: a forgó, jele R, és a csúszó, jele T. A szabadsági fok az a szám, ahány független adat kell a helyzet megadásához. Egy szabad merev testnek a térben hat van: három eltolás és három forgatás.`),
        keyPoints: [
          "R: forgó csukló, T: csúszó csukló.",
          "Szabadsági fok: a helyzet egyértelmű megadásához szükséges független adatok száma.",
          "Merev test a térben: 6 szabadsági fok, 3 eltolás és 3 forgatás."
        ]
      },
      {
        id: "alap-tipusok-1", level: "alap", src: "A3; R3; R4; R7",
        title: "Játékautomata és autódaru: a három klasszikus",
        html:
          STORY(`Az első három robotot biztosan láttad már, csak nem tudtad, hogy az. A <strong>markolós játékautomatát</strong> a vidámparkban. És az <strong>autódarut</strong> az építkezésen.`) +
          "<p>Három csukló már elég ahhoz, hogy a robot a szerszámot a tér egy pontjába vigye. A három legegyszerűbb típus ebben tér el: hány csukló csúszik, és hány forog. A csuklók betűit a bázistól a szerszámig olvassuk össze, ez a <strong>csuklóképlet</strong>.</p>" +
          "<h3>Descartes: három csúszó csukló</h3>" +
          fig3("cart", FIG_CART) +
          "<p>Úgy mozog, mint a markolós játékautomata: hosszában, keresztben, fel és le. Ha egy híd fut a munkaterület fölött, <strong>portálrobotnak</strong> hívjuk. Nagyra is megépíthető.</p>" +
          "<p><strong>Mire való?</strong> Anyagmozgatás nagy területen, dobozok rakodása, 3D nyomtatás.</p>" +
          "<h3>Hengerkoordinátás: fordul, emel, kinyúl</h3>" +
          fig3("cyl", FIG_CYL) +
          "<p>Egy oszlop körül fordul, a karja azon fel-le jár, és ki-be csúszik.</p>" +
          "<p><strong>Mire való?</strong> Egyszerű átrakás, gépek kiszolgálása (betesz egy darabot, kiveszi a készet). Ma ritka.</p>" +
          "<h3>Gömbkoordinátás: fordul, dönti a karját, kinyúl</h3>" +
          fig3("sph", FIG_SPH) +
          "<p>Úgy mozog, mint egy autódaru: körbefordul, megemeli a hosszú karját, és kitolja. Az első ipari robot, az Unimate is ilyen volt.</p>" +
          "<p><strong>Mire való?</strong> Régen öntödei kiszolgálásra és ponthegesztésre használták. Ma ritka.</p>" +
          THINK(`A 3D nyomtatód melyik típus, és mi a csuklóképlete?`, `<strong>Descartes, TTT</strong>: hosszában, keresztben, fel-le, három egyenes csúszás. (Létezik Delta felépítésű nyomtató is.)`) +
          SAY(`A Descartes-robot három csúszó csuklóból áll, TTT, nagy területre és rakodásra való. A hengerkoordinátás RTT: fordul, emel, kinyúl. A gömbkoordinátás RRT: fordul, dönti a karját, kinyúl, ilyen volt az első ipari robot, az Unimate is. Az utóbbi kettő ma ritka.`),
        keyPoints: [
          "Descartes: TTT, három egyenes mozgás. Nagy terület, rakodás, 3D nyomtatás.",
          "Hengerkoordinátás: RTT. Egyszerű átrakás, gépkiszolgálás, ma ritka.",
          "Gömbkoordinátás: RRT. Korai öntödei kiszolgálás, ponthegesztés, ma ritka."
        ]
      },
      {
        id: "alap-tipusok-2", level: "alap", src: "A3; R1; R5; R6; R7; H15; H23",
        title: "A négy ügyfél négy robotja",
        html:
          STORY(`Csoki, csavar, cement, festék. Négy feladat, és mindegyikhez van egy robot, amelyet <strong>mintha pont arra találtak volna ki</strong>. Olvasd úgy, hogy közben párosítasz!`) +
          "<h3>SCARA: gyors kar vízszintes síkban</h3>" +
          fig3("scara", FIG_SCA) +
          "<p>Két karja vízszintesen kaszál, a szerszám a végén függőlegesen jár le és fel, és el is fordul. Dönteni nem tudja.</p>" +
          "<p><strong>Mire való?</strong> Elektronikai szerelés, csavarozás, kis alkatrészek gyors átrakása.</p>" +
          "<h3>Antropomorf: az emberi karhoz hasonló</h3>" +
          fig3("ant", FIG_ANT) +
          "<p>Hat forgó csuklója van. A szerszámot helyre is viszi, és meg is dönti. Más néven csuklós kar. (Az emberalakú, teljes testű robot más dolog, az a humanoid.)</p>" +
          "<p><strong>Mire való?</strong> Hegesztés, festés, összetett szerelés, gépkiszolgálás.</p>" +
          "<h3>Delta: három kar egy kis lapon</h3>" +
          fig3("delta", FIG_DEL) +
          "<p>Fentről lóg. Három kar közösen mozgatja a kis lapot, amelyen a szerszám van. A nehéz motorok fent maradnak, csak könnyű részek mozognak, ezért nagyon gyors.</p>" +
          "<p><strong>Mire való?</strong> Könnyű élelmiszer és gyógyszer válogatása, csomagolása futószalagról.</p>" +
          "<h3>Négytengelyes palettázó</h3>" +
          fig3("pal", FIG_PAL) +
          "<p>Zsákokat és dobozokat rak raklapra. Elviszi és elforgatja őket, de nem dönti meg. A <strong>tengely</strong> szó itt mozgatott csuklót jelent: négytengelyes, tehát négy hajtott csuklója van.</p>" +
          `<h3>Próbáld ki őket!</h3>` +
          TRY(`Válassz típust, és húzd a csúszkákat! Figyeld, melyik csukló mit csinál a TCP-vel.`) +
          THINK(`Párosítsd: csoki, csavar, cement, festék!`, `Csoki: <strong>Delta</strong> (könnyű, nagyon gyors). Csavar: <strong>SCARA</strong> (gyors, függőleges). Cement: <strong>palettázó</strong> (nehéz, nem kell dönteni). Festék: <strong>antropomorf</strong> (dönteni kell).`) +
          SAY(`A SCARA RRTR felépítésű, vízszintesen gyors, elektronikai szerelésre és csavarozásra való. Az antropomorf kar hat forgó csuklós, dönteni is tud, hegesztésre, festésre jó. A Delta párhuzamos felépítésű és nagyon gyors, könnyű termékek válogatására. A négytengelyes palettázó zsákokat, dobozokat rakodik.`),
        widget: moverWidget,
        keyPoints: [
          "SCARA: RRTR vagy RRRT. Gyors vízszintes mozgás; elektronikai szerelés, csavarozás.",
          "Antropomorf: RRRRRR. Dönteni is tud; hegesztés, festés, szerelés.",
          "Delta: könnyű mozgó részek, nagyon gyors; válogatás, csomagolás.",
          "Négytengelyes palettázó: zsákok, dobozok rakodása."
        ]
      },
      {
        id: "alap-valasztas", level: "alap", src: "A4; R7; R8; R11",
        title: "Ne vegyél buldózert a kerti ásáshoz",
        html:
          STORY(`A cementgyár igazgatója a katalógusban a leghosszabb, hattengelyes robotra mutat: „Ez a legjobb!” Neked kell megmondanod, hogy <strong>a legjobb és a megfelelő nem ugyanaz</strong>.`) +
          "<p>Az alapelv rövid: <strong>a legegyszerűbb olyan robotot válasszuk, amely a feladatot el tudja végezni.</strong> A fölösleges csukló drágít és bonyolít.</p>" +
          "<h3>A módszer három kérdése</h3>" +
          "<ol><li>Hány független mozgás kell a feladathoz?</li>" +
          "<li>Milyen irányúak? Hol kell eltolás, hol forgatás vagy dőlés?</li>" +
          "<li>Melyik a legegyszerűbb robot, amely ezeket mind tudja?</li></ol>" +
          "<p>Példa: dobozt kell raklapra rakni. Kell hozzá három eltolás, és el kell tudni forgatni a dobozt, hogy jól illeszkedjen. Ez négy mozgás. Dönteni nem kell, ezért forgató csuklóval kiegészített portálrobot vagy négytengelyes palettázó elég. Festésnél viszont a szórópisztolyt az ívelt felület felé kell fordítani, ezért hat mozgás kell: antropomorf kar.</p>" +
          "<h3>A robotválasztás szempontjai</h3>" +
          "<ul><li><strong>Mozgásképesség:</strong> tudja-e a kellő mozgásokat?</li>" +
          "<li><strong>Munkatér:</strong> elér-e mindenhová, ahová kell?</li>" +
          "<li><strong>Teherbírás:</strong> elbírja-e a tárgyat és a megfogót együtt?</li>" +
          "<li><strong>Sebesség:</strong> tartja-e az ütemet?</li>" +
          "<li><strong>Pontosság:</strong> elég pontosan áll-e meg?</li>" +
          "<li><strong>Gazdaságosság:</strong> mennyibe kerül a teljes élete alatt?</li>" +
          "<li><strong>Környezet, biztonság, kezelhetőség:</strong> por, emberek a közelben, könnyű-e betanítani.</li></ul>" +
          "<h3>Tipikus alkalmazások egy helyen</h3>" +
          table(["Típus", "Tipikus feladat"], [
            ["Descartes, portál", "nagy terület anyagmozgatása, palettázás (rakodás raklapra), 3D nyomtatás"],
            ["Hengerkoordinátás", "egyszerű átrakás, gépkiszolgálás (ma ritka)"],
            ["Gömbkoordinátás", "régen öntöde, ponthegesztés (ma ritka)"],
            ["SCARA", "elektronikai szerelés, csavarozás"],
            ["Delta", "élelmiszer, gyógyszer gyors válogatása"],
            ["Antropomorf", "hegesztés, festés, összetett szerelés"],
            ["4 tengelyes palettázó", "zsákok, dobozok rakodása"]
          ]) +
          THINK(`Az igazgató nem hagyja annyiban: „De mi a baj, ha többet tud?”`, `Drágább, bonyolultabb programozni, és <strong>két csuklója egész életében feleslegesen</strong> forogna. Ami nincs benne, az nem is romlik el.`) +
          SAY(`A legegyszerűbb olyan robotot választjuk, amely a feladatot el tudja végezni. A módszer három kérdése: hány független mozgás kell, milyen irányúak, és melyik a legegyszerűbb robot, amely ezeket tudja. Szempontok: mozgásképesség, munkatér, teherbírás, sebesség, pontosság, költség, környezet és biztonság.`),
        keyPoints: [
          "A legegyszerűbb megfelelő robotot válasszuk.",
          "Módszer: hány mozgás, milyen irányban, melyik a legegyszerűbb robot, amely tudja.",
          "Szempontok: mozgásképesség, munkatér, teherbírás, sebesség, pontosság, költség, környezet, biztonság."
        ]
      },
      // ============================== HALADÓ
      {
        id: "kinematikai-lanc", level: "halado", src: "A2; R1; R2; H14; H21",
        title: "Egy karral vagy három kézzel: a kinematikai lánc",
        html:
          STORY(`Tarts egy tálcát <strong>egyetlen kinyújtott kézzel</strong>. Aztán fogjátok meg hárman, három oldalról. A második sokkal stabilabb, de kevésbé tudtok vele mászkálni. A robotoknál is ez a két út van.`) +
          "<p>A csuklókkal összekötött merev tagok sora a <strong>kinematikai lánc</strong>. Két szempont szerint osztjuk fel.</p>" +
          "<ul><li><strong>Nyílt</strong> lánc: nincs benne hurok, minden csukló szabadon állítható. <strong>Zárt</strong> lánc: a tagok hurkot alkotnak, ezért a csuklók mozgása összefügg.</li>" +
          "<li><strong>Soros</strong> lánc: a tagok egymás után következnek, minden tagot egyetlen előző tag tart. <strong>Párhuzamos</strong> lánc: a szerszámot hordozó lapot egyszerre több kar tartja.</li></ul>" +
          fig3("chain", FIG_CHAIN) +
          "<p>A legtöbb robotkar soros és nyílt. Párhuzamos felépítésű a Delta és a Stewart-platform, ez utóbbi egy több lábon álló mozgatható lap.</p>" +
          "<h3>Soros vagy párhuzamos?</h3>" +
          table(["", "Soros", "Párhu~zamos"], [
            ["Munkatér", "nagyobb", "kisebb"],
            ["Mozgás", "sokoldalúbb", "kötöttebb"],
            ["Merevség, sebesség", "a motorok egy részét a kar viszi", "merevebb és gyorsabb lehet"],
            ["Hibák", "a csuklók hibái a láncban össze~adódnak", "nem adódnak össze ugyanígy"]
          ], true) +
          "<h3>Mit vesz el egy csukló?</h3>" +
          "<p>Egy szabad merev testnek 6 szabadsági foka van. Az itt tárgyalt csukló ebből egyet hagy meg, ötöt elvesz. Egy nyílt, soros karnál ezért a szabadsági fokok száma megegyezik a csuklók számával.</p>" +
          "<h3>A csuklóképlet leolvasása</h3>" +
          "<p>A bázisnál kezdünk, a szerszámnál végzünk. Minden forgó csuklóhoz R, minden csúszóhoz T kerül. Például RRTR: két forgó, egy csúszó, végül megint egy forgó csukló.</p>" +
          "<h3>Végperem és TCP: nem ugyanaz</h3>" +
          "<p>A végperem szabványos felület a robot végén, a helye a robothoz tartozik. A TCP a felszerelt szerszám munkapontja. Hosszabb szerszámmal a TCP messzebb kerül a végperemtől, ezért <strong>szerszámcserekor a TCP-t újra be kell állítani</strong>.</p>" +
          THINK(`A robot rövid csavarhúzóját hosszabbra cserélték, és azóta mindent belefúr az asztalba. Mi a hiba?`, `Nem állították be újra a <strong>TCP-t</strong>. A robot a végperemet jó helyre viszi, csak nem tudja, hogy a szerszám hegye most lejjebb van.`) +
          SAY(`A kinematikai lánc csuklókkal összekötött merev tagok sora. Soros láncnál egyetlen út visz a szerszámig, párhuzamosnál több kar tartja a mozgólapot. A soros nagyobb munkaterű és sokoldalúbb, a párhuzamos merevebb és gyorsabb. A csuklóképletet a bázistól a szerszámig olvassuk.`),
        keyPoints: [
          "Nyílt: nincs hurok. Zárt: van hurok. Soros: egy út a szerszámig. Párhuzamos: több kar tartja a mozgólapot.",
          "A legtöbb robotkar soros és nyílt; párhuzamos a Delta és a Stewart-platform.",
          "Csuklóképlet: a csuklók betűi a bázistól a szerszámig.",
          "A TCP nem azonos a végperemmel, szerszámcserekor újra kell állítani."
        ]
      },
      {
        id: "munkater", level: "halado", src: "R3; R8; A3",
        title: "Hová ér el? A munkatér",
        html:
          STORY(`Ülj az asztalodhoz, és felállás nélkül érj el mindent, amit tudsz. Amit elérsz, az a <strong>te munkatered</strong>. Vedd észre: a könyököd mellett közvetlenül is van egy hely, ahová nehéz odanyúlni.`) +
          `<h3>Honnan jön az alakja?</h3><p>Nézd meg felülről, mit rajzol ki egy forduló és kinyúló kar:</p>` +
          LOOP("sweep", `Felülnézet. Előbb csak a csúszó csukló mozog, aztán a forgó is.`) +
          "<p>A <strong>munkatér</strong> (work envelope) azoknak a pontoknak a halmaza, amelyeket a robot TCP-je el tud érni. A <strong>kinyúlás</strong> (reach) a kar hatótávolsága.</p>" +
          "<p>A munkatér alakja a felépítésből következik. Gondold végig csuklónként: a csúszó csukló egyenes szakaszt húz, a forgó csukló ívet. Az egymás utáni mozgások ebből rajzolják ki a testet.</p>" +
          "<ul><li>Három merőleges egyenes: téglatest.</li>" +
          "<li>Egy téglalap körbeforgatva: hengergyűrű.</li>" +
          "<li>Egy ívelt sáv körbeforgatva: gömbhéj része.</li></ul>" +
          TRY(`Indítsd el a bejárást mindegyik típusnál! Mielőtt végigér, tippeld meg az alakot.`) +
          THINK(`A cementgyár azt kéri, a raklap közvetlenül a robot lábánál legyen, mert ott van hely. Mit mondasz?`, `Hogy ott lehet az <strong>üreg</strong>: a kar nem tudja teljesen visszahúzni magát. A kinyúlás mellett azt is meg kell nézni, mennyire közel ér el.`) +
          SAY(`A munkatér azoknak a pontoknak a halmaza, amelyeket a TCP elér. Alakja a csuklókból következik. A Descartes-é téglatest, a hengerkoordinátásé hengergyűrű, a gömbkoordinátásé gömbhéj része, a SCARA-é vese alakú, az antropomorfé gömbszerű, üreggel, a Deltáé lapos és kupolaszerű.`),
        widget: spaceWidget,
        keyPoints: [
          "Munkatér: a TCP által elérhető pontok halmaza.",
          "Descartes: téglatest. Hengerkoordinátás: hengergyűrű. Gömbkoordinátás: gömbhéj része.",
          "SCARA: vese alakú alap, függőleges magassággal.",
          "Antropomorf: gömbszerű, a talp közelében üreggel. Delta: lapos, kupolaszerű."
        ]
      },
      {
        id: "harom-tengelyes", level: "halado", src: "A3; A1; R3; R4; R7",
        title: "A három klasszikus, részletesen",
        html:
          STORY(`Ha a vizsgáztató visszakérdez: „És mi a hátránya?”, ide kell visszaemlékezned. A trükk: képzeld el a gépet, és kérdezd meg, <strong>mit nem tud megcsinálni</strong>.`) +
          "<p>Mindháromnál három csukló állítja be a helyzetet. A nevük arról a koordináta-rendszerről szól, amelyben a TCP helye a legegyszerűbben felírható.</p>" +
          "<h3>Descartes (lineáris, portál): TTT</h3>" +
          "<ul><li><strong>Mozgás:</strong> X, Y, Z irányú csúszás. Gyakran kap a végére egy forgató csuklót, ezért többnyire 4 szabadsági fokú.</li>" +
          "<li><strong>Munkatér:</strong> téglatest.</li>" +
          "<li><strong>Előny:</strong> merev, pontos, nagyra építhető. Egyszerű a felépítése és az irányítása, a csuklók elmozdulása közvetlenül az X, Y, Z érték. Olcsó.</li>" +
          "<li><strong>Hátrány:</strong> sok helyet foglal a munkateréhez képest, nem nyúl be akadály mögé, a szerszámot nem dönti meg.</li>" +
          "<li><strong>Alkalmazás:</strong> anyagmozgatás nagy területen, szerszámgép-kiszolgálás, palettázás, 3D nyomtatás, adagolás (ragasztó vagy tömítőanyag felvitele).</li></ul>" +
          "<h3>Hengerkoordinátás: RTT</h3>" +
          "<ul><li><strong>Mozgás:</strong> egy függőleges tengely körül forog, a kar fel-le és ki-be mozog. A TCP helyét szög, magasság és sugár adja meg.</li>" +
          "<li><strong>Munkatér:</strong> hengergyűrű. A belső üres rész azért marad, mert a kar nem húzható vissza teljesen a tengelyig.</li>" +
          "<li><strong>Előny:</strong> három csuklóval is körben éri el a környezetét.</li>" +
          "<li><strong>Hátrány:</strong> a szerszám iránya a karral együtt fordul, külön nem állítható. Ehhez kiegészítő csuklók kellenek.</li>" +
          "<li><strong>Alkalmazás:</strong> egyszerű átrakás, gépkiszolgálás. A 70-es évek végén, a 80-as évek elején terjedt el, ma ritka.</li></ul>" +
          "<h3>Gömbkoordinátás (polár): RRT</h3>" +
          "<ul><li><strong>Mozgás:</strong> fordul, a karját emeli vagy dönti, és kinyúl. A TCP helyét két szög és egy sugár adja meg.</li>" +
          "<li><strong>Munkatér:</strong> gömbhéj része.</li>" +
          "<li><strong>Előny:</strong> a magasságot a kar döntésével éri el, függőleges csúszópálya nélkül.</li>" +
          "<li><strong>Hátrány:</strong> a szerszám iránya a karral együtt fordul és dől, külön nem állítható.</li>" +
          "<li><strong>Alkalmazás:</strong> korai öntödei kiszolgálás, ponthegesztés. Az első ipari robot, az Unimate ilyen volt. Ma ritka.</li></ul>" +
          "<p>A <strong>kézcsukló</strong> (wrist) a kar végén lévő, a szerszám irányát állító csuklók csoportja. Henger- és gömbkoordinátás karra RRR kézcsukló kerülhet, Descartes-ra jellemzően egyetlen R.</p>" +
          THINK(`Miért nem tud egy portálrobot bedugni valamit egy autó ajtaján át, oldalról?`, `Mert a szerszáma <strong>mindig ugyanabba az irányba</strong> néz, és nem nyúl be akadály mögé. Fentről lefelé dolgozik.`) +
          SAY(`A Descartes-robot merev, pontos és nagyra építhető, de sok helyet foglal, és nem dönti a szerszámot. A hengerkoordinátás szöggel, magassággal és sugárral adja meg a helyet, munkatere hengergyűrű. A gömbkoordinátás két szöggel és egy sugárral, munkatere gömbhéj része.`),
        keyPoints: [
          "Descartes, TTT: merev, pontos, nagyra építhető, egyszerű; de helyigényes, és nem dönt.",
          "Hengerkoordinátás, RTT: szög, magasság, sugár; hengergyűrű alakú munkatér.",
          "Gömbkoordinátás, RRT: két szög és sugár; gömbhéj része; ilyen volt az Unimate.",
          "Forgató csuklóval a Descartes 4 szabadsági fokú."
        ]
      },
      {
        id: "scara-antropomorf", level: "halado", src: "A3; R3; R5; R6; R7; R42; H15; H23",
        title: "A szerelő és a mindentudó",
        html:
          STORY(`Csapot nyomsz egy szűk furatba. Ha a kezed teljesen merev, beszorul. Ha oldalra <strong>kicsit enged</strong>, magától becsúszik. A SCARA pont ilyen, és a nevében is benne van.`) +
          "<h3>SCARA: RRTR vagy RRRT</h3>" +
          "<p>A név jelentése: Selective Compliance Assembly Robot Arm, vagyis irányfüggően engedékeny szerelőrobot. Négy szabadsági foka van: X, Y, Z és a forgatás Z körül. Az utolsó két csukló sorrendje felcserélhető, ezért van két csuklóképlete.</p>" +
          "<p>A <strong>merevség</strong> azt mondja meg, mennyire áll ellen valami az erőnek. A SCARA merevsége irányfüggő:</p>" +
          fig3("stiff", FIG_STIFF) +
          "<ul><li><strong>Vízszintesen engedékenyebb.</strong> Az oldalirányú erő éppen a csuklókat fordítaná el, és ez ellen a hajtás és a szabályozás tart.</li>" +
          "<li><strong>Függőlegesen merev.</strong> A terhelést a mechanika, vagyis a csapágyak veszik fel.</li></ul>" +
          "<p>Ez szereléskor kedvező: a csap a furatba nyomva oldalra kicsit igazodhat, lefelé viszont határozottan nyomható.</p>" +
          "<ul><li><strong>Munkatér:</strong> vese alakú alap, függőleges magassággal.</li>" +
          "<li><strong>Előny:</strong> vízszintesen gyors, függőlegesen merev, függőleges beillesztésre jó.</li>" +
          "<li><strong>Hátrány:</strong> a szerszám tengelye mindig függőleges, nem dönthető.</li>" +
          "<li><strong>Alkalmazás:</strong> elektronikai szerelés, csavarozás, kis alkatrészek gyors átrakása; gyógyszer- és élelmiszeripar.</li></ul>" +
          "<h3>Antropomorf (csuklós) kar: RRRRRR</h3>" +
          "<p>Hat forgó csukló, két feladatra osztva:</p>" +
          fig3("wrist", FIG_WRIST) +
          "<ul><li><strong>Az első három</strong> a kézcsukló középpontját viszi a helyére, ez a <strong>pozíció</strong>.</li>" +
          "<li><strong>Az utolsó három</strong> a szerszám irányát állítja be, ez az <strong>orientáció</strong>.</li></ul>" +
          "<ul><li><strong>Munkatér:</strong> gömbszerű, a talp közelében üreggel.</li>" +
          "<li><strong>Előny:</strong> a munkatér nagy részében sokféle irányból oda tudja vinni a szerszámot (a szélén már csak korlátozottan). Akadály mögé is benyúl.</li>" +
          "<li><strong>Hátrány:</strong> drágább, az irányítása bonyolultabb. A merevsége és a pontossága a karhelyzettől függ, és szinguláris helyzetei vannak.</li>" +
          "<li><strong>Alkalmazás:</strong> ív- és ponthegesztés, festés, összetett szerelés, gépkiszolgálás.</li></ul>" +
          "<p>Az <strong>ívhegesztéshez</strong> legalább 5 szabadsági fok kell: X, Y, Z és két dőlés. A pisztoly saját tengelye körüli elfordulása közömbös. Jellemzően mégis 6 tengelyes kar végzi.</p>" +
          "<p>A <strong>szinguláris helyzet</strong> (szingularitás) olyan karállás, ahol a robot elveszít egy mozgásirányt. Ilyen például a teljesen kinyújtott kar: a kar irányában kifelé már nem mozdulhat tovább. A közelében egyes csuklóknak nagyon gyorsan kellene fordulniuk, ha a TCP sebességét tartani akarjuk.</p>" +
          THINK(`Nyújtsd ki teljesen a karodat előre. Most mozdítsd még tíz centivel előrébb, a vállad nélkül!`, `<strong>Nem megy.</strong> Elvesztettél egy mozgásirányt, éppen azt, amerre a kar áll. Ez a szinguláris helyzet, a robotkar is így jár.`) +
          SAY(`A SCARA négy szabadsági fokú, vízszintesen engedékeny, függőlegesen merev, ezért jó beillesztésre, de a szerszámot nem dönti. Az antropomorf karon az első három csukló a pozíciót, az utolsó három az orientációt adja. Sokoldalú, de drágább, bonyolultabb, és szinguláris helyzetei vannak.`),
        keyPoints: [
          "SCARA: 4 szabadsági fok, X, Y, Z és forgatás Z körül; a szerszám nem dönthető.",
          "SCARA merevsége: vízszintesen engedékenyebb (hajtás, szabályozás tart), függőlegesen merev (csapágyak tartják).",
          "Antropomorf: az első három csukló a kézcsukló középpontját pozicionálja, a másik három a szerszámot orientálja.",
          "Az antropomorf sokoldalú, de drágább, bonyolultabb, és szinguláris helyzetei vannak."
        ]
      },
      {
        id: "delta-osszehasonlitas", level: "halado", src: "A3; A4; R1; R2; R3–R7; H21",
        title: "A pók és a nagy táblázat",
        html:
          STORY(`A csokigyárban a robot percenként száznál is több bonbont kap fel. Hogyan lehet valami ilyen gyors? Úgy, hogy <strong>a nehéz dolgokat otthon hagyja</strong>: a motorok a plafonon maradnak, csak három vékony kar mozog.`) +
          "<h3>Delta robot</h3>" +
          "<p>Párhuzamos felépítésű. Három kar közösen mozgatja a kis mozgólapot. Három eltolásra képes, és sok típus kap mellé egy forgatást is, így 3 vagy 4 szabadsági fokú. A soros karok csuklóképlete itt nem használható, mert nem egyetlen lánc visz a szerszámig.</p>" +
          "<ul><li><strong>Munkatér:</strong> kicsi, lapos, kupolaszerű.</li>" +
          "<li><strong>Előny:</strong> a motorok az álló kereten vannak, kevés a mozgó tömeg, ezért nagyon gyors.</li>" +
          "<li><strong>Hátrány:</strong> kicsi a munkatere és a teherbírása.</li>" +
          "<li><strong>Alkalmazás:</strong> élelmiszer és gyógyszer gyors válogatása, csomagolása futószalagról.</li></ul>" +
          "<p>Párhuzamos felépítésű a <strong>Stewart-platform</strong> is.</p>" +
          "<h3>Négytengelyes palettázó robot</h3>" +
          "<p>Négy mozgása van: X, Y, Z és forgatás Z körül. A rakodáshoz ennyi elég. Zsákokhoz és dobozokhoz készül. A szerszámot nem dönti meg.</p>" +
          "<h3>Felépítés és munkatér</h3>" +
          table(["Típus", "Csukló~képlet", "Szab. fok", "Munka~tér"], [
            ["Descartes, portál", "TTT (+R)", "3–4", "téglatest"],
            ["Henger~koordi~nátás", "RTT", "3", "henger~gyűrű"],
            ["Gömb~koordi~nátás", "RRT", "3", "gömbhéj része"],
            ["SCARA", "RRTR, RRRT", "4", "vese alakú alap, magas~sággal"],
            ["Antropo~morf", "RRRRRR", "6", "gömbszerű, üreggel"],
            ["Delta", "párhu~zamos", "3–4", "lapos, kupola~szerű"],
            ["Palettázó", "4 tengely", "4", "típus~függő"]
          ], true) +
          "<p>A henger- és a gömbkoordinátás karnál a szám a kézcsukló nélkül értendő.</p>" +
          "<h3>Előny és hátrány</h3>" +
          table(["Típus", "Előny", "Hátrány"], [
            ["Descartes, portál", "merev, pontos, nagyra építhető, egyszerű", "nagy helyigény, nem dönt, nem nyúl akadály mögé"],
            ["Henger~koordinátás", "körben éri el a környezetét", "a szerszám iránya a karral fordul"],
            ["Gömb~koordinátás", "függőleges csúszópálya nélkül is emel", "a szerszám iránya a karral fordul és dől"],
            ["SCARA", "vízszintesen gyors, függőlegesen merev", "a szerszám nem dönthető"],
            ["Antropomorf", "sok irányból dolgozik, akadály mögé nyúl", "drágább, bonyolultabb, szinguláris helyzetek"],
            ["Delta", "nagyon gyors", "kicsi munkatér és teherbírás"],
            ["Palettázó", "rakodáshoz elég négy tengely", "a szerszám nem dönthető"]
          ], true) +
          "<p>A tipikus feladatok típusonként az előző részekben szerepelnek; a szóbeli vázlat a végén egyben is felsorolja őket.</p>" +
          THINK(`Miért nincs a Deltának csuklóképlete, mint a többinek?`, `Mert a képlet <strong>egyetlen láncot</strong> ír le a bázistól a szerszámig. Itt három lánc visz oda egyszerre.`) +
          SAY(`A Delta párhuzamos felépítésű: a motorok az álló kereten vannak, kevés a mozgó tömeg, ezért nagyon gyors, de kicsi a munkatere és a teherbírása. A négytengelyes palettázó X, Y, Z irányban mozog, és függőleges tengely körül forgat. A szerszámot az alaptípusok közül csak az antropomorf kar tudja szabadon megdönteni.`),
        keyPoints: [
          "Delta: párhuzamos, motorok az álló kereten, kevés mozgó tömeg, nagyon gyors, kis munkatér és teherbírás.",
          "Négytengelyes palettázó: X, Y, Z és forgatás Z körül, zsákokhoz és dobozokhoz.",
          "A szerszámot a TCP helyétől függetlenül megdönteni a felsorolt alaptípusok közül csak az antropomorf kar tudja."
        ]
      },
      // ============================== INTENZÍV
      {
        id: "szempontok", level: "intenziv", src: "A4; R8; R9; R10; R59; H17",
        title: "Kilenc kérdés az ügyfélhez",
        html:
          STORY(`Mielőtt ajánlatot adsz, leülsz az ügyféllel, és kérdezel. Ha akár egyet is kihagysz, <strong>a robot majd ott áll</strong>, gyönyörűen, és nem jó semmire.`) +
          "<h3>1. Gazdaságosság</h3>" +
          "<p>Nem a vételár dönt, hanem a <strong>teljes birtoklási költség</strong> (Total Cost of Ownership, TCO): a beszerzés, a telepítés, az üzemeltetés és a szerviz együtt. Egy olcsó robot drága lehet, ha sokat áll.</p>" +
          "<h3>2. Mozgásképesség</h3>" +
          "<p>Hány szabadsági fok kell, és milyen irányban? Ez szűkíti a típusok körét, ezért ezzel kezdünk. A módszer a következő fejezetben jön.</p>" +
          "<h3>3. Sebesség, termelékenység</h3>" +
          "<p>A <strong>ciklusidő</strong> egy teljes munkaciklus ideje, például felvesz, átvisz, letesz, visszatér. Példa: ha óránként 600 darab kell, egy ciklusra 3600 / 600 = 6 s jut.</p>" +
          "<h3>4. Munkatér mérete és alakja</h3>" +
          "<p>Minden munkapontnak bele kell esnie, a megfelelő szerszámirányban is. A kinyúlás önmagában kevés: a kar közelében üreg lehet, a szélén pedig az irány korlátozott.</p>" +
          "<h3>5. Teherbírás (payload)</h3>" +
          "<p>A megadott érték a megfogót és a tárgyat <strong>együtt</strong> jelenti. Példa: egy 10 kg teherbírású roboton egy 3 kg-os megfogóval legfeljebb 7 kg-os tárgy emelhető, és ebből is érdemes tartalékot hagyni. A <strong>megfogó</strong> lehet mechanikus (pofás), vákuumos, mágneses vagy lágy; a tömege típusonként eltér.</p>" +
          "<h3>6. Pontosság: kétféle van</h3>" +
          "<ul><li><strong>Ismétlési pontosság</strong> (repeatability): mennyire ugyanoda tér vissza a robot egy betanított pontra.</li>" +
          "<li><strong>Abszolút pontosság</strong> (accuracy): mennyire oda megy, ahová koordinátával küldjük.</li></ul>" +
          fig3("acc", FIG_ACC) +
          "<p>Az ismétlési pontosság jellemzően jobb az abszolútnál. <strong>Betanított</strong> programnál a pontokat a robottal mutatják meg, ezért az ismétlési pontosság számít. <strong>Offline</strong> programnál a pontokat számítógépen, a robot nélkül adják meg, ezért az abszolút pontosság is számít.</p>" +
          "<h3>7. Környezet és rögzítés</h3>" +
          "<p>Por, víz, hőmérséklet, robbanásveszély, tisztatér (szűrt levegőjű, pormentes helyiség). A rögzítés lehet padlón, falon vagy mennyezeten.</p>" +
          "<h3>8. Biztonság</h3>" +
          "<p>A robot kerítés mögött dolgozik, vagy <strong>kollaboratív</strong> üzemben, az ember mellett. Egyes kollaboratív robotok a motorok áramát figyelik, és ebből veszik észre az ütközést. A megengedett sebességet kollaboratív üzemben a kockázatértékelés adja meg.</p>" +
          "<h3>9. Egyéb funkciók</h3>" +
          "<ul><li>ki- és bemenetek érzékelőkhöz, megfogóhoz,</li><li>hálózati illesztés,</li><li>betanítási és programozási lehetőségek,</li><li>szerviz és a kezelők képzettsége.</li></ul>" +
          THINK(`50 kg-os cementzsák, 15 kg-os megfogó. Elég egy 60 kg teherbírású robot?`, `<strong>Nem.</strong> 50 + 15 = 65 kg. Legalább ennyi kell, és ráhagyás is. A megfogót mindig bele kell számolni.`) +
          SAY(`Kilenc szempont: gazdaságosság, vagyis a teljes birtoklási költség, mozgásképesség, sebesség és ciklusidő, munkatér, teherbírás a megfogóval együtt, pontosság, környezet és rögzítés, biztonság, egyéb funkciók. Az ismétlési pontosság azt mutatja, ugyanoda tér-e vissza, az abszolút azt, oda megy-e, ahová koordinátával küldjük.`),
        keyPoints: [
          "TCO: a beszerzés, a telepítés, az üzemeltetés és a szerviz együttes költsége.",
          "A teherbírásba a megfogó tömege is beleszámít.",
          "Ismétlési pontosság: ugyanoda tér-e vissza. Abszolút pontosság: oda megy-e, ahová koordinátával küldjük.",
          "További szempontok: ciklusidő, munkatér, környezet, rögzítés, biztonság, ki- és bemenetek, programozás, szerviz."
        ]
      },
      {
        id: "modszer", level: "intenziv", src: "A4; R5; R6; H19",
        title: "A módszer: hány mozgás, merre?",
        html:
          STORY(`A telefongyárba négy mozgás kell. A SCARA négyet tud. Akkor jó? <strong>Még nem biztos!</strong> Lehet négy lábad és négy csizmád, mégis baj van, ha mind bal lábas.`) +
          "<ol><li><strong>Hány tengelyű mozgás kell?</strong> A feladathoz szükséges független mozgások száma a <strong>feladattér szabadsági foka</strong>.</li>" +
          "<li><strong>Mely irányokban?</strong> Külön vesszük az X, Y, Z eltolást, a Z tengely körüli forgatást (jele Θ, théta) és a két dőlést.</li>" +
          "<li><strong>Melyik a legegyszerűbb alkalmas robot?</strong></li></ol>" +
          "<p>Két feltételnek <strong>együtt</strong> kell teljesülnie:</p>" +
          "<ul><li>a robot szabadsági foka legalább akkora, mint a feladaté;</li>" +
          "<li>a robot szabadsági fokai a szükséges irányokba esnek.</li></ul>" +
          "<p>Az első magában kevés. Tegyük fel, hogy a feladat X, Y, Z eltolást és egy dőlést kér. Ez négy, a SCARA szabadsági foka is négy, mégsem jó: a negyedik mozgása a Z körüli forgatás, dönteni nem tud.</p>" +
          `<h3>Redundancia: van tartalék</h3><p>Fogd meg az asztal szélét, és mozgasd a könyöködet! A kezed egy helyben marad, a karod mégis többféleképpen állhat. A robotnál is van ilyen:</p>` +
          LOOP("elbow", `Síkbeli kar három forgó csuklóval. A szerszám végpontja (piros) végig ugyanott marad.`) +
          "<p>A robot <strong>redundáns</strong>, ha ugyanazt a szerszámmozgást többféle csuklómozgással is meg tudja valósítani.</p>" +
          "<ul><li><strong>Relatív redundancia:</strong> a robotnak több szabadsági foka van, mint amennyi az adott feladathoz kell. Ugyanaz a robot az egyik feladathoz képest redundáns, a másikhoz képest nem.</li>" +
          "<li><strong>Abszolút redundancia:</strong> a robotnak 6-nál több szabadsági foka van, például 7–8 tengelyes. Merev test helyzetéhez 6 adat elég, ezért itt feladattól függetlenül van tartalék.</li></ul>" +
          fig3("red", FIG_RED) +
          `<p>A tartalék hasznos: a kar kitérhet egy akadály elől, miközben a szerszám a helyén marad. Az emberi karnak is 7 szabadsági foka van.</p>` +
          TRY(`Jelöld ki az ábrán, milyen mozgás kell! A zöld keret a legkevesebb tengelyű alkalmas robotokat mutatja.`) +
          THINK(`Négytengelyes SCARA csak átrakni visz valamit, a darab iránya nem számít. Redundáns?`, `<strong>Igen, relatíve</strong>: a feladathoz három mozgás kell, neki négy van. Csavarozásnál ugyanez a robot már nem az.`) +
          SAY(`Először a feladat szabadsági fokát határozom meg, irányokkal együtt. A robotnak legalább ennyi kell, és a megfelelő irányokban. Ezek közül a legegyszerűbbet választom. Relatív redundancia, ha a feladathoz képest van több szabadsági fok, abszolút, ha hatnál több.`),
        widget: dofWidget,
        keyPoints: [
          "Robot szabadsági foka ≥ a feladat szabadsági foka, és az irányok is egyeznek.",
          "A 4 tengelyes SCARA nem tud dönteni, akkor sem, ha a szám stimmel.",
          "Relatív redundancia: a feladathoz képest több szabadsági fok.",
          "Abszolút redundancia: 6-nál több szabadsági fok."
        ]
      },
      {
        id: "peldak", level: "intenziv", src: "A4; R4–R8; R11; H19",
        title: "Négy megoldott eset",
        html:
          STORY(`Vége a nézelődésnek, az ügyfelek várják az ajánlatot. Nézd meg, hogyan gondolja végig egy tapasztalt mérnök, aztán <strong>te jössz</strong>.`) +
          "<h3>1. Alkatrész-beültetés nyomtatott áramkörre</h3>" +
          "<p><strong>Mozgás:</strong> 4 szabadsági fok: X, Y, Z és Θ, hogy az alkatrész jó irányban álljon. A lap vízszintes, dönteni nem kell.<br><strong>Robot:</strong> Descartes forgató csuklóval, SCARA vagy forgatással kiegészített Delta.<br><strong>Mi dönt köztük?</strong> A sebesség, a pontosság, a munkatér és az ár. A hattengelyes kar is tudná, de két szabadsági foka kihasználatlan maradna.</p>" +
          "<h3>2. Karosszéria festése</h3>" +
          "<p><strong>Mozgás:</strong> legalább 6: X, Y, Z és három forgatás. A pisztolynak az ívelt felületre kell néznie, ezért dönteni kell.<br><strong>Robot:</strong> antropomorf, 6–7 szabadsági fokkal.<br><strong>Miért nem más?</strong> A portál, a SCARA és a Delta nem dönti a szerszámot.</p>" +
          "<h3>3. Kartondobozok palettázása</h3>" +
          "<p><strong>Mozgás:</strong> 4: X, Y, Z és Θ. A dobozok vízszintesen maradnak, csak elfordulnak.<br><strong>Robot:</strong> forgató csuklóval kiegészített portálrobot vagy négytengelyes palettázó.<br><strong>Miért nem SCARA vagy Delta?</strong> A mozgásaik meglennének, de nem nagy terhekre és magas rakatra készülnek.</p>" +
          "<h3>4. Szerszámgép kiszolgálása</h3>" +
          "<p>A robot beteszi a nyers darabot, és kiveszi a készet. Itt a hozzáférés dönt:</p>" +
          "<ul><li><strong>egyszerű eset:</strong> 3 szabadsági fok, portál;</li>" +
          "<li><strong>átlagos eset:</strong> 4–6 szabadsági fok, jellemzően antropomorf kar;</li>" +
          "<li><strong>nehezen hozzáférhető hely:</strong> 7 szabadsági fok, redundáns antropomorf kar.</li></ul>" +
          "<h3>A választás menete lépésről lépésre</h3>" +
          "<ol><li><strong>A feladat elemzése:</strong> a tárgy tömege, mérete, útja, a ciklusidő, a szükséges pontosság.</li>" +
          "<li><strong>Szabadsági fok:</strong> hány mozgás kell, és milyen irányban.</li>" +
          "<li><strong>Típus:</strong> a legegyszerűbb, amely ezeket tudja.</li>" +
          "<li><strong>Munkatér és kinyúlás</strong> ellenőrzése.</li>" +
          "<li><strong>Teherbírás</strong> a megfogóval és tartalékkal.</li>" +
          "<li><strong>Ciklusidő és pontosság</strong> ellenőrzése.</li>" +
          "<li><strong>Környezet és biztonság.</strong></li>" +
          "<li><strong>Költség:</strong> a megmaradt jelöltek teljes birtoklási költségének összevetése.</li></ol>" +
          "<p>Ha valamelyik ellenőrzés nem sikerül, másik méretet vagy másik típust választunk, és újra végigmegyünk a lépéseken.</p>" +
          TRY(`Most te döntesz. Több feladatnál több jó válasz is van.`) +
          THINK(`Pizzatésztára kell paradicsomszószt kenni, a lap vízszintes. Hány mozgás kell, és melyik robot?`, `<strong>Három</strong> eltolás elég, a kör alakú kenésnél az irány nem számít. Egy egyszerű Descartes-robot is megteszi.`) +
          SAY(`Áramköri beültetéshez négy szabadsági fok kell: Descartes forgatóval, SCARA vagy Delta. Festéshez legalább hat: antropomorf kar. Palettázáshoz négy: portál forgatóval vagy palettázó. A menet: feladat, szabadsági fok, típus, munkatér, teherbírás, ciklusidő és pontosság, környezet, végül a költség.`),
        widget: chooserWidget,
        keyPoints: [
          "Beültetés: 4 szabadsági fok, Descartes + forgató, SCARA vagy Delta.",
          "Festés: legalább 6, antropomorf. Palettázás: 4, forgató csuklóval kiegészített portálrobot vagy négytengelyes palettázó.",
          "Szerszámgép-kiszolgálás: 3 portál, 4–6 antropomorf, 7 redundáns antropomorf.",
          "Menet: feladat, szabadsági fok, típus, munkatér, teherbírás, ciklusidő és pontosság, környezet és biztonság, költség."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "A2–A4; R1–R11; R42",
        title: "Felelet-vázlat a szóbelire",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a négy ügyfélre: <strong>csoki, csavar, cement, festék</strong> → <strong>ajtó és fiók</strong> (csuklók) → <strong>melyik gép mit tud</strong> (típusok) → <strong>mit kérdezek az ügyféltől</strong> (szempontok) → <strong>hány mozgás, merre, melyik a legegyszerűbb</strong> (módszer).`) +
          "<p>Mondd végig hangosan, közben rajzold a csuklójeleket: kör a forgó, négyzet a csúszó. Körülbelül 8–10 perc.</p>" +
          "<h3>1. Bevezetés: alapfogalmak</h3>" +
          "<ul><li>Az ipari robot önműködő, újraprogramozható gép, legalább 3 szabadsági fokkal, és meg tudja határozni a saját pozícióját.</li>" +
          "<li>Kinematikai lánc: csuklókkal összekötött merev tagok. Nyílt vagy zárt, soros vagy párhuzamos. A legtöbb kar soros és nyílt.</li>" +
          "<li>Csukló: forgó (R) vagy csúszó (T), egy szabadsági fokot ad. Csuklóképlet: a betűk a bázistól a szerszámig.</li>" +
          "<li>A végperemre kerül a szerszám, a munkapontja a TCP. Merev test a térben: 6 szabadsági fok.</li></ul>" +
          "<h3>2. Alaptípusok kinematikai felépítés szerint, tipikus alkalmazással</h3>" +
          "<ul><li><strong>Descartes, portál, TTT</strong> (gyakran + R): téglatest munkatér; merev, pontos, nagyra építhető, de helyigényes és nem dönt. Nagy terület anyagmozgatása, palettázás, gépkiszolgálás, 3D nyomtatás, adagolás.</li>" +
          "<li><strong>Hengerkoordinátás, RTT:</strong> hengergyűrű munkatér; előny: körben eléri a környezetét; hátrány: a szerszám iránya a karral fordul. Egyszerű átrakás, gépkiszolgálás, ma ritka.</li>" +
          "<li><strong>Gömbkoordinátás, RRT:</strong> gömbhéj része munkatér; előny: csúszópálya nélkül emel; hátrány: a szerszám a karral dől. Ilyen volt az Unimate. Korai öntödei kiszolgálás, ponthegesztés, ma ritka.</li>" +
          "<li><strong>SCARA, RRTR vagy RRRT:</strong> vese alakú alap, függőleges magassággal; 4 szabadsági fok; előny: vízszintesen gyors, függőlegesen merev; hátrány: nem dönt (vízszintesen engedékenyebb). Elektronikai szerelés, csavarozás, gyors átrakás.</li>" +
          "<li><strong>Antropomorf, RRRRRR:</strong> gömbszerű munkatér, a talpnál üreggel. Az első három csukló a kézcsukló középpontját pozicionálja, a másik három a szerszámot orientálja. Sokoldalú, de drágább, és szinguláris helyzetei vannak. Hegesztés, festés, összetett szerelés, gépkiszolgálás.</li>" +
          "<li><strong>Delta, párhuzamos</strong> (soros csuklóképlete nincs): kicsi, lapos, kupolaszerű munkatér; előny: a motorok az álló kereten, nagyon gyors; hátrány: kicsi teherbírás. Élelmiszer, gyógyszer válogatása, csomagolása.</li>" +
          "<li><strong>Négytengelyes palettázó,</strong> jellemzően RRRR: X, Y, Z és Θ; típusfüggő munkatér; előny: rakodáshoz elég négy tengely; hátrány: nem dönt. Zsákok, dobozok rakodása.</li></ul>" +
          "<h3>3. A robotválasztás szempontjai</h3>" +
          "<ul><li>gazdaságosság: teljes birtoklási költség (TCO);</li>" +
          "<li>mozgásképesség: szabadsági fokok száma és iránya;</li>" +
          "<li>sebesség, ciklusidő, termelékenység;</li>" +
          "<li>munkatér mérete és alakja, kinyúlás;</li>" +
          "<li>teherbírás a megfogóval együtt;</li>" +
          "<li>ismétlési és abszolút pontosság;</li>" +
          "<li>környezet, rögzítés, biztonság;</li>" +
          "<li>ki- és bemenetek, hálózat, betanítás, programozás, szerviz.</li></ul>" +
          "<h3>4. A megfelelő felépítésű robotkar megválasztásának módszere</h3>" +
          "<ol><li>Hány szabadsági fok kell a feladathoz (feladattér)?</li>" +
          "<li>Mely irányokban kell eltolás és forgatás?</li>" +
          "<li>Melyik a legegyszerűbb robot, amelynek van elég szabadsági foka, <em>és</em> az irányai is jók?</li></ol>" +
          "<p>Redundancia: relatív, ha a feladathoz képest van több szabadsági fok; abszolút, ha 6-nál több van.</p>" +
          "<p>Utána ellenőrzés: munkatér és kinyúlás, teherbírás tartalékkal, ciklusidő, pontosság, környezet, biztonság, végül költség.</p>" +
          "<h3>5. Példák a végére</h3>" +
          table(["Feladat", "Szabadsági fok", "Robot"], [
            ["áramköri beültetés", "4: X, Y, Z, Θ", "Descartes + forgató, SCARA, Delta + forgatás"],
            ["karosszéria festése", "legalább 6", "antropomorf (6–7)"],
            ["ív~hegesztés", "legalább 5: X, Y, Z, két dőlés", "antropomorf, jellemzően 6 tengely"],
            ["dobozok palettázása", "4: X, Y, Z, Θ", "forgató csuklóval kiegészített portálrobot, 4 tengelyes palettázó"],
            ["szerszám~gép kiszol~gálása", "3; 4–6; 7", "portál; antropomorf; redundáns antropomorf"]
          ], true),
        keyPoints: [
          "Sorrend: alapfogalmak, típusok alkalmazással, szempontok, módszer, példák.",
          "Minden típusnál négy dolog: csuklóképlet, munkatér, előny és hátrány, alkalmazás.",
          "A módszer magja: elég szabadsági fok, jó irányokban, a legegyszerűbb robottal."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mi az ipari robot?", a: "Önműködő, újraprogramozható gép, amely legalább 3 szabadsági fok mentén mozog, és meg tudja határozni a saját pozícióját." },
      { level: "alap", q: "Mi a tag és mi a csukló?", a: "Tag: merev darab. Csukló: két tagot köt össze, és egyféle mozgást enged közöttük." },
      { level: "alap", q: "Mit jelent az R és a T csukló?", a: "R: forgó (rotációs). T: csúszó (transzlációs), máshol P a jele." },
      { level: "alap", q: "Mi a szabadsági fok?", a: "A helyzet egyértelmű megadásához szükséges független adatok száma." },
      { level: "alap", q: "Hány szabadsági foka van egy merev testnek a térben?", a: "6: három eltolás és három forgatás." },
      { level: "alap", q: "Mi a végperem és mi a szerszám?", a: "Végperem (szerszámkarima): a kar végén lévő felület. A szerszámot (megfogó, hegesztőpisztoly) erre rögzítik, de az már nem a robot része." },
      { level: "alap", q: "Hogyan mozog a Descartes-robot, és mire használják?", a: "Három egymásra merőleges egyenes mentén csúszik. Nagy terület anyagmozgatása, palettázás, 3D nyomtatás." },
      { level: "alap", q: "Mire való jellemzően a SCARA?", a: "Elektronikai szerelés, csavarozás, kis alkatrészek gyors átrakása." },
      { level: "alap", q: "Mire való jellemzően a Delta robot?", a: "Könnyű élelmiszer és gyógyszer gyors válogatása, csomagolása futószalagról." },
      { level: "alap", q: "Mire való jellemzően az antropomorf kar?", a: "Ív- és ponthegesztés, festés, összetett szerelés, gépkiszolgálás. Az ívhegesztéshez legalább 5 szabadsági fok kell, jellemzően 6 tengelyes kar végzi." },
      { level: "alap", q: "Mi a robotválasztás alapelve?", a: "A legegyszerűbb olyan robotot válasszuk, amely a feladatot el tudja végezni." },
      { level: "halado", q: "Mi a kinematikai lánc?", a: "Csuklókkal összekötött merev tagok sora. Lehet nyílt vagy zárt, soros vagy párhuzamos." },
      { level: "halado", q: "Mi a különbség a soros és a párhuzamos felépítés között?", a: "Soros: a tagok egymás után következnek, egy út visz a szerszámig. Párhuzamos: a mozgólapot egyszerre több kar tartja." },
      { level: "halado", q: "Mondj két párhuzamos felépítésű robotot!", a: "Delta robot, Stewart-platform." },
      { level: "halado", q: "Mi a csuklóképlet?", a: "A csuklók betűi (R, T) a bázistól a szerszámig felsorolva, például RRTR." },
      { level: "halado", q: "Mi a TCP, és miben más, mint a végperem?", a: "A szerszám munkapontja (Tool Center Point). A végperem a robot része, a TCP a szerszámé; szerszámcserekor újra kell állítani." },
      { level: "halado", q: "Mi a munkatér?", a: "Azoknak a pontoknak a halmaza, amelyeket a robot TCP-je el tud érni." },
      { level: "halado", q: "Csuklóképlet és munkatér: Descartes, henger, gömb?", a: "TTT: téglatest. RTT: hengergyűrű. RRT: gömbhéj része." },
      { level: "halado", q: "Milyen a SCARA, az antropomorf és a Delta munkatere?", a: "SCARA: vese alakú alap, függőleges magassággal. Antropomorf: gömbszerű, a talp közelében üreggel. Delta: lapos, kupolaszerű." },
      { level: "halado", q: "Mi a Descartes-robot előnye és hátránya?", a: "Merev, pontos, nagyra építhető, egyszerű. Viszont helyigényes, nem nyúl be akadály mögé, és nem dönti a szerszámot." },
      { level: "halado", q: "Miért irányfüggő a SCARA merevsége?", a: "Vízszintesen a hajtás és a szabályozás tart ellen: engedékenyebb. Függőlegesen a csapágyak veszik fel a terhelést: merev." },
      { level: "halado", q: "Hogyan osztozik a munkán az antropomorf kar hat csuklója?", a: "Az első három a kézcsukló középpontját pozicionálja, a másik három a szerszám orientációját adja." },
      { level: "halado", q: "Mi a szinguláris helyzet?", a: "Olyan karállás, ahol a robot elveszít egy mozgásirányt, például a teljesen kinyújtott kar." },
      { level: "halado", q: "Miért gyors a Delta robot, és mi az ára?", a: "A motorok az álló kereten vannak, kevés a mozgó tömeg. Cserébe kicsi a munkatere és a teherbírása." },
      { level: "intenziv", q: "Sorold fel a robotválasztás fő szempontjait!", a: "Gazdaságosság (TCO), mozgásképesség, sebesség, munkatér, teherbírás, pontosság, környezet, biztonság, egyéb funkciók (ki- és bemenetek, hálózat, programozás)." },
      { level: "intenziv", q: "Mi tartozik a teljes birtoklási költségbe (TCO)?", a: "A beszerzés, a telepítés, az üzemeltetés és a szerviz költsége együtt." },
      { level: "intenziv", q: "10 kg teherbírás, 3 kg-os megfogó. Mekkora tárgy emelhető?", a: "Legfeljebb 7 kg-os, és ebből is érdemes tartalékot hagyni." },
      { level: "intenziv", q: "Mi a különbség az ismétlési és az abszolút pontosság között?", a: "Ismétlési: mennyire ugyanoda tér vissza egy betanított pontra. Abszolút: mennyire oda megy, ahová koordinátával küldjük." },
      { level: "intenziv", q: "Melyik két feltételnek kell teljesülnie a mozgásképességnél?", a: "A robot szabadsági foka legalább akkora, mint a feladaté, és a szabadsági fokok a szükséges irányokba esnek." },
      { level: "intenziv", q: "Mi a relatív és az abszolút redundancia?", a: "Relatív: a feladathoz képest több a szabadsági fok. Abszolút: 6-nál több a szabadsági fok." },
      { level: "intenziv", q: "Áramköri beültetés: hány szabadsági fok, melyik robot?", a: "4: X, Y, Z és forgatás Z körül. Descartes forgatóval, SCARA vagy Delta." },
      { level: "intenziv", q: "Karosszériafestés: hány szabadsági fok, melyik robot?", a: "Legalább 6. Antropomorf kar, 6–7 szabadsági fokkal." },
      { level: "intenziv", q: "Szerszámgép-kiszolgálás: mikor melyik robot?", a: "Egyszerű eset: 3 szabadsági fok, portál. Átlagos: 4–6, antropomorf. Nehéz hozzáférés: 7, redundáns antropomorf." },
      { level: "intenziv", q: "Mondd el a robotválasztás menetét!", a: "Feladat elemzése, szükséges szabadsági fok, típus, munkatér és kinyúlás, teherbírás tartalékkal, ciklusidő és pontosság, környezet és biztonság, költség." }
    ],

    quiz: [
      { level: "alap", q: "Mi a csukló szerepe a robotkarban?", options: ["két tagot köt össze, és egyféle mozgást enged köztük", "a szerszámot rögzíti a kar végéhez csavarokkal", "a robot talpát rögzíti a talajhoz vagy az asztalhoz", "a kar hosszát adja meg két merev darab között"], answer: 0, explain: "A csukló a mozgatható kapcsolat két tag között. A szerszám a végperemre kerül, a talp a bázis, a kar hosszát a merev tagok adják." },
      { level: "alap", q: "Egy fiókot ki-be lehet húzni. Melyik csuklónak felel meg, és hány szabadsági foka van?", options: ["forgó csukló (R), 1 szabadsági fok", "csúszó csukló (T), 2 szabadsági fok", "csúszó csukló (T), 1 szabadsági fok", "forgó csukló (R), 2 szabadsági fok"], answer: 2, explain: "A fiók egyenesen csúszik, és egyetlen adat, a kihúzás mértéke megadja a helyzetét. A ki és a be ugyanannak a mozgásnak a két iránya." },
      { level: "alap", q: "Hogyan mozog a hengerkoordinátás robot?", options: ["fordul, a karját dönti, majd kinyúl", "fordul, emel, majd a kar kinyúlik", "hosszában, keresztben és felfelé csúszik", "két vízszintes karral kaszál, majd leereszkedik"], answer: 1, explain: "Csuklóképlete RTT: egy forgás, egy függőleges és egy ki-be csúszás. A döntött kar a gömbkoordinátásé, a három csúszás a Descartes-é, a két vízszintes kar a SCARA-é." },
      { level: "alap", q: "Miért nagyon gyors a Delta robot?", options: ["mert hat forgó csuklója egyszerre lendíti meg a szerszámot", "mert a karja három egymásra merőleges merev sínen csúszik", "mert a szerszámát közvetlenül az álló talpához rögzítik", "mert a motorjai az álló kereten vannak, kevés a mozgó tömeg"], answer: 3, explain: "A motorok az álló kereten vannak, csak a könnyű karok és a kis lap mozog. Hat forgó csuklója az antropomorf karnak van, három merőleges sínje a Descartes-robotnak." },
      { level: "alap", q: "Melyik feladat tipikus antropomorf karnak?", options: ["autókarosszéria hegesztése több irányból", "zsákok rakodása, amelyek vízszintesen maradnak", "könnyű tabletták gyors válogatása szalagról", "ládák mozgatása egy hosszú csarnok teljes területén"], answer: 0, explain: "A hegesztéshez három eltoláson kívül legalább két dőlés kell, ezt jellemzően hattengelyes kar végzi. A zsákokhoz palettázó, a tablettákhoz Delta, a nagy területhez portálrobot a jellemző." },
      { level: "alap", q: "Két robot is elvégzi ugyanazt a feladatot, minden feltételt teljesítenek. Melyiket érdemes választani az alapelv szerint?", options: ["amelyiknek több csuklója van", "amelyik egyszerűbb felépítésű", "amelyik nagyobb területet ér el", "amelyik nehezebb tárgyat bír el"], answer: 1, explain: "A legegyszerűbb megfelelő robotot választjuk. A fölös csukló, hatótávolság vagy teherbírás drágíthat, és a feladathoz nem kell." },

      { level: "halado", q: "Egy kar a bázistól indulva: forgó, forgó, csúszó, forgó csukló. Mi a csuklóképlete, és melyik típusra illik?", options: ["RTRR, hengerkoordinátás", "RRRT, gömbkoordinátás", "RRTR, SCARA", "TRRR, Descartes"], answer: 2, explain: "A betűket a bázistól a szerszámig írjuk: RRTR. Ez a SCARA egyik szokásos képlete, a másik az RRRT." },
      { level: "halado", q: "Mi jellemző a párhuzamos felépítésre?", options: ["a tagok egymás után, egy láncban következnek", "a karja csak csúszó csuklókból áll", "minden csuklója a többitől függetlenül állítható", "a mozgólapot egyszerre több kar tartja"], answer: 3, explain: "Ilyen a Delta: három kar tartja ugyanazt a lapot. Az egymás utáni tagok a soros láncot jellemzik, a független csuklók pedig a nyílt láncot." },
      { level: "halado", q: "Egy robot karja függőleges tengely körül fordul, fel-le billen, és ki-be csúszik. Milyen alakú a munkatere?", options: ["gömbhéj része", "hengergyűrű", "téglatest", "vese alakú alapú test"], answer: 0, explain: "A dőlő és kinyúló kar ívelt sávot jár be, az első forgás ezt körbefordítja. A hengergyűrű az RTT, a téglatest a TTT, a vese alakú alap a SCARA munkatere." },
      { level: "halado", q: "Hosszabb megfogót szerelünk a robotra. Mi változik?", options: ["a végperem helye a robothoz képest", "a TCP helye a végperemhez képest", "a robot csuklóképlete és típusa", "a robot szabadsági fokainak száma"], answer: 1, explain: "A TCP a szerszám munkapontja, ezért messzebb kerül, és újra be kell állítani. A végperem, a csuklóképlet és a szabadsági fokok a roboté, ezek nem változnak." },
      { level: "halado", q: "Miért merev a SCARA függőleges irányban?", options: ["mert a motorok szabályozása lefelé erősebben tart", "mert a kar függőlegesen egyáltalán nem mozog", "mert a terhelést a csapágyak veszik fel", "mert a karjait felülről egy híd is alátámasztja"], answer: 2, explain: "A forgótengelyek függőlegesek, így a lefelé ható erő nem fordítja el a karokat, a mechanika tartja. Vízszintesen a hajtás és a szabályozás tart ellen, ott engedékenyebb." },
      { level: "halado", q: "Mi a feladata a hattengelyes kar utolsó három csuklójának?", options: ["a kézcsukló középpontjának helyre vitele", "a kar kinyúlásának megnövelése", "a robot talpának körbefordítása", "a szerszám irányának beállítása"], answer: 3, explain: "Az utolsó három csukló orientál. A kézcsukló középpontját az első három viszi a helyére, a törzset az első csukló fordítja." },
      { level: "halado", q: "Melyik hátrány jellemző a Descartes-robotra?", options: ["nem nyúl be akadály mögé", "nem építhető nagy méretben", "nehéz kiszámítani a mozgását", "nem tartja meg pontosan a helyzetét"], answer: 0, explain: "A tengelyei csak egyenes mentén mozognak, a szerszámtartója mindig ugyanúgy áll, ezért nem tud benyúlni egy akadály mögé. A többi állítás téves: nagyra építhető, a számításai egyszerűek, és merev, pontos szerkezet." },

      { level: "intenziv", q: "A robot teherbírása 12 kg, a megfogó 4 kg. Mekkora a legnehezebb tárgy, amelyet a megadott határon belül még emelhet?", options: ["4 kg", "8 kg", "12 kg", "16 kg"], answer: 1, explain: "A teherbírásba a megfogó is beleszámít: 12 − 4 = 8 kg. A gyakorlatban ebből is tartalékot hagyunk." },
      { level: "intenziv", q: "A robot hússzor megy ugyanarra a betanított pontra, és szinte ugyanoda érkezik. Koordinátával küldve viszont 2 mm-rel a cél mellé áll. Mit mondhatunk róla?", options: ["az abszolút pontossága jó, az ismétlési gyenge", "az ismétlési és az abszolút pontossága is jó", "az ismétlési pontossága jó, az abszolút gyengébb", "az ismétlési és az abszolút pontossága is gyenge"], answer: 2, explain: "A visszatérés jósága az ismétlési pontosság. Az, hogy a koordinátával megadott pontot mennyire találja el, az abszolút pontosság." },
      { level: "intenziv", q: "A feladathoz X, Y, Z eltolás és egy irányú dőlés kell. Miért nem jó a SCARA?", options: ["mert háromnál több mozgást nem tud végezni", "mert a függőleges mozgása hiányzik", "mert a munkatere gömbszerű, nem sík", "mert csak Z körül tud forgatni, dönteni nem"], answer: 3, explain: "A SCARA szabadsági foka is négy, a szám tehát elég. Az irány nem jó: a szerszám tengelye mindig függőleges." },
      { level: "intenziv", q: "Egy hattengelyes kar X, Y, Z eltolást igénylő átrakást végez, a tárgy iránya közömbös. Milyen redundanciáról beszélünk?", options: ["relatív: a feladathoz képest több szabadsági foka van", "abszolút: hatnál több szabadsági foka van", "relatív: hatnál kevesebb tengellyel dolgozik", "abszolút: a feladat háromnál több adatot kér"], answer: 0, explain: "A feladat 3 szabadsági fokú, a robot 6, ez relatív redundancia. Abszolút akkor volna, ha a robotnak 6-nál több szabadsági foka lenne." },
      { level: "intenziv", q: "Kartondobozokat kell raklapra rakni. A dobozok vízszintesen maradnak, de el kell őket forgatni. Melyik a legegyszerűbb megfelelő választás?", options: ["portálrobot forgató csukló nélkül", "portálrobot forgató csuklóval", "hengerkoordinátás robot kézcsukló nélkül", "hattengelyes antropomorf kar"], answer: 1, explain: "X, Y, Z és a Z körüli forgatás kell, ez négy független mozgás. Forgató csukló nélkül a portál, kézcsukló nélkül a hengerkoordinátás robot nem tudja külön elforgatni a dobozt. A hattengelyes kar képes rá, de fölösleges tengelyekkel." },
      { level: "intenziv", q: "Egy szerszámgép belsejében a karnak akadályt kell megkerülnie, miközben a tárgyat hat szabadsági fok szerint kell beállítani. Melyik robot ad ehhez tartalékot?", options: ["portálrobot forgató csuklóval", "négytengelyes palettázó robot", "redundáns, héttengelyes kar", "hattengelyes antropomorf kar"], answer: 2, explain: "A hét szabadsági fokból hat a tárgyé, egy marad a kitérésre. A hattengelyes karnak hat szabadsági fokú feladathoz nincs tartaléka, a négytengelyesek pedig nem döntenek." },
      { level: "intenziv", q: "Kiszámoltuk, hogy a feladathoz hány és milyen irányú szabadsági fok kell, és kiválasztottuk a típust. Mi következik a választás menetében?", options: ["a szükséges szabadsági fokok megszámlálása", "a robot megvétele a legkisebb vételáron", "a kezelők betanítása az új gépre", "a munkatér és a kinyúlás ellenőrzése"], answer: 3, explain: "A típus után a munkatér és a kinyúlás, majd a teherbírás, a ciklusidő, a pontosság, a környezet és a biztonság jön. A költséget a megfelelő jelöltek között vetjük össze." }
    ],

    sources: [
      "docs/forras/NBXRT1HBNF.md: A1–A4, hibatábla H14, H15, H17, H19, H21–H23",
      "docs/forras/NBXRT1HBNF.md: G1 (R1–R11), R42, R59 – jóváhagyott tankönyvi pótlás"
    ]
  };
  window.STUDY_TOPICS["16"].sections.forEach(function (s) { s.html = nbf(s.html); s.keyPoints = s.keyPoints.map(nbf); });
})();

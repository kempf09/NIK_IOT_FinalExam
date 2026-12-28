// Solid.kit: robots, tools, tables and coordinate frames shared by the 3D figures of topics 18–20 (see assets/solid.js).
// Z is up, lengths in mm. The arms are simplified; the joints are grey unless a colour is given, because blue and orange mark frames and paths here.
(function () {
  "use strict";
  if (!window.Solid) return;
  const S = window.Solid, D = Math.PI / 180, add = S.add, unit = S.unit, cross = S.cross, EX = [1, 0, 0], EY = [0, 1, 0], EZ = [0, 0, 1];
  const sub = (a, b) => add(a, b, -1), len = (v) => Math.hypot(v[0], v[1], v[2]), cs = (a) => Math.cos(a * D), sn = (a) => Math.sin(a * D);

  // Everything built inside fn is turned about Z by yaw, then moved to `at`.
  function place(b, at, yaw, fn) {
    const f = b.f, d = b.fd, c = cs(yaw), s = sn(yaw), R = (v) => [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
    b.f = (p) => f(add(R(p), at, 1)); b.fd = (v) => d(R(v)); fn(); b.f = f; b.fd = d;
  }
  // Coordinate frame: o origin, x, y, z directions, L length, kind: colour of the letters, names of the axes (null: none)
  function frame(b, o, x, y, z, L, col, kind, names, r) {
    const N = names === null ? [] : names || ["X", "Y", "Z"], ov = b.over; r = r || L * 0.035; b.over = true;
    [x, y, z].forEach((v, i) => { b.arrow(o, add(o, v, L), r, col); if (N[i]) b.label(add(o, v, L * 1.13), N[i], kind); });
    b.ball(o, r * 1.9, col); b.over = ov;
  }
  // Six-axis arm. J: {at: foot, yaw, s, e, w, f: shoulder, elbow, wrist centre and flange as [distance from axis 1, height]}
  // o: {a: opacity, k: thickness, joint: colour of the joints, names: {R1: true…}, base: false}
  function arm(b, J, o) {
    o = o || {}; const c = b.c, A = o.a, k = o.k || 1, jc = o.joint || c.steel, P = (q) => [q[0], 0, q[1]], n = Object.assign({}, o.names);
    place(b, J.at || [0, 0, 0], J.yaw || 0, () => {
      const s = P(J.s), e = P(J.e), w = P(J.w), f = P(J.f), h = J.s[1];
      if (o.base !== false) {
        b.drum([0, 0, 13 * k], EZ, 98 * k, 26 * k, c.dark, A); b.cone([0, 0, 26 * k], [0, 0, h - 30 * k], 72 * k, 60 * k, c.body, A);
        b.drum([0, 0, 26 * k + (h - 56 * k) * 0.4], EZ, 76 * k, 36 * k, jc, A);
        if (Math.abs(J.s[0]) > 20) b.beam([0, 0, h - 10 * k], s, EY, 56 * k, 50 * k, 96 * k, c.body, A); else b.ball([0, 0, h - 20 * k], 60 * k, c.body, A);
      }
      b.drum(s, EY, 58 * k, 142 * k, jc, A); b.beam(s, e, EY, 50 * k, 41 * k, 76 * k, c.body, A);
      b.drum(e, EY, 46 * k, 126 * k, jc, A); b.beam(e, w, EY, 40 * k, 31 * k, 62 * k, c.body, A);
      b.drum(w, EY, 34 * k, 88 * k, jc, A); const d = unit(sub(f, w)); b.rod(w, add(f, d, -8 * k), 25 * k, c.body, A); b.drum(add(f, d, -8 * k), d, 31 * k, 16 * k, c.dark, A);
      const L = (t, p, dx, dy) => { if (n[t]) b.label(p, typeof n[t] === "string" ? n[t] : t, "R", dx, dy); };
      L("R1", [0, -72 * k, 26 * k + (h - 56 * k) * 0.4]); L("R2", add(s, EY, -74 * k)); L("R3", add(e, EY, -66 * k)); L("R5", add(w, EY, -46 * k));
    });
  }
  // Joints of the arm for a tool that hangs straight down at p. z: {h: shoulder height, a, b: links, t: wrist to TCP, f: wrist to flange}
  const UR = { h: 162, a: 425, b: 392, t: 200, f: 88 };
  function down(p, z, at) {
    z = z || UR; at = at || [0, 0, 0];
    const x = p[0] - at[0], y = p[1] - at[1], r = Math.hypot(x, y), v = p[2] - at[2] + z.t - z.h, q = -Math.acos(Math.max(-1, Math.min(1, (r * r + v * v - z.a * z.a - z.b * z.b) / (2 * z.a * z.b)))), g = Math.atan2(v, r) - Math.atan2(z.b * Math.sin(q), z.a + z.b * Math.cos(q));
    const w = [r, p[2] - at[2] + z.t];
    return { at, yaw: Math.atan2(y, x) / D, s: [0, z.h], e: [z.a * Math.cos(g), z.h + z.a * Math.sin(g)], w, f: [r, w[1] - z.f] };
  }
  // Two-jaw gripper between the flange f and the TCP t. j: direction of the opening, half: half opening, w: width of the palm
  function grip(b, f, t, j, half, o) {
    o = o || {}; const c = b.c, k = o.k || 1, A = o.a, d = unit(sub(t, f)), L = len(sub(t, f)), pal = add(t, d, -(o.palm || 72) * k), g = o.col || c.G;
    b.rod(f, pal, 15 * k, g, A); b.block(pal, j, d, [(o.w || 104) * k, 40 * k, 22 * k], g, A);
    const fl = (o.palm || 72) * k + (o.over === undefined ? 14 : o.over) * k; [-1, 1].forEach((s) => b.block(add(add(pal, j, s * (half + 5 * k)), d, fl / 2), j, d, [10 * k, 32 * k, fl], g, A));
    if (L && o.tcp !== false) b.ball(t, 9 * k, c.tcp);
  }
  // Pointed tool from the flange f to its tip t
  function pen(b, f, t, o) {
    o = o || {}; const c = b.c, k = o.k || 1, v = sub(t, f), d = unit(v), L = len(v), m = add(f, d, Math.max(L * 0.4, L - 60 * k)), g = o.col || c.G;
    b.rod(f, m, 13 * k, g, o.a); b.cone(m, t, 13 * k, 1.5 * k, g, o.a);
  }
  // Wrist without the rest of the arm: d points from the flange to the tool
  function wrist(b, f, d, o) {
    o = o || {}; const c = b.c, k = o.k || 1; d = unit(d);
    b.drum(add(f, d, -7 * k), d, 32 * k, 14 * k, c.dark, o.a); b.cone(add(f, d, -(o.l || 70) * k), add(f, d, -14 * k), 27 * k, 25 * k, c.body, o.a);
  }
  // Two links that turn in the horizontal plane (SCARA), seen from outside. q: [first angle, second angle], base: [x, y]
  // o: {l1, l2, z: height of the first link, tz: height of the TCP, tool: null or {dir, len} for a tool that reaches sideways, hang: fixed to the ceiling, a}
  function planar(b, base, q, o) {
    const c = b.c, A = o.a, z = o.z || 230, z2 = z - 62, u = [cs(q[0]), sn(q[0]), 0], v = [cs(q[0] + q[1]), sn(q[0] + q[1]), 0], B = [base[0], base[1], 0], jc = o.joint || c.steel, k = o.k || 1;
    const E = add(B, u, o.l1), W = add(E, v, o.l2), up = (p, h) => [p[0], p[1], h];
    if (o.hang) { b.cone(up(B, z + 26), up(B, z + 190), 46 * k, 54 * k, c.body, A); b.drum(up(B, z + 200), EZ, 92 * k, 22, c.dark, A); }
    else { b.drum(up(B, (o.foot || 0) + 12), EZ, 84 * k, 24, c.dark, A); b.cone(up(B, (o.foot || 0) + 24), up(B, z - 52), 58 * k, 50 * k, c.body, A); }
    b.drum(up(B, z - (o.hang ? -26 : 38)), EZ, 52 * k, 28, jc, A); b.beam(up(B, z), up(E, z), EZ, 46 * k, 38 * k, 46, c.body, A);
    b.drum(up(E, z - 31), EZ, 37 * k, 20, jc, A); b.beam(up(E, z2), up(W, z2), EZ, 38 * k, 30 * k, 46, c.body, A);
    const t = o.tool ? add(W, [cs(o.tool.dir), sn(o.tool.dir), 0], o.tool.len) : W, T = up(t, o.tz || 0);
    if (o.tool) { b.rod(up(W, z2 - 20), up(W, T[2] + 58), 12, c.steel, A); b.beam(up(W, T[2] + 62), up(t, T[2] + 62), EZ, 20, 15, 18, c.G, A); b.cone(up(t, T[2] + 54), T, 12, 1.5, c.G, A); b.drum(up(W, z2 - 30), EZ, 22, 16, jc, A); }
    else { b.drum(up(W, z2 - 30), EZ, 24 * k, 16, jc, A); pen(b, up(W, z2 - 36), T, { a: A, col: o.tcol }); }
    if (!A) b.ball(T, o.ball || 9, c.tcp);
    if (o.names) { b.label(up(B, z + (o.hang ? 40 : 24)), "R1", "R"); b.label(up(E, z + 24), "R2", "R"); }
    return { E: up(E, z), W: up(W, z2), T };
  }
  // Table: corner of the frame F = {o: [x, y], a: angle}, x from 0 to lx, y from y0 to y1, top at height z
  function table(b, F, lx, y0, y1, z, o) {
    o = o || {}; const c = b.c, t = o.t || 14;
    place(b, [F.o[0], F.o[1], 0], F.a || 0, () => {
      b.block([lx / 2, (y0 + y1) / 2, z - t / 2], EX, EZ, [lx, y1 - y0, t], o.col || c.body, o.a, 3);
      if (z > t + 12) [[14, y0 + 14], [lx - 14, y0 + 14], [lx - 14, y1 - 14], [14, y1 - 14]].forEach((p) => b.rod([p[0], p[1], 0], [p[0], p[1], z - t], Math.min(9, lx * 0.03), c.dark, o.a));
    });
  }
  // Cross lying flat: a place the robot aims at. Dimension: thin double arrow with its text.
  function xmark(b, p, r, col) { const ov = b.over; b.over = true; [[1, 1], [1, -1]].forEach((s) => b.rod([p[0] - r * s[0], p[1] - r * s[1], p[2]], [p[0] + r * s[0], p[1] + r * s[1], p[2]], r * 0.22, col)); b.over = ov; }
  function dim(b, p, q, t, kind, r, dx, dy) { const a = b.air; b.air = true; b.arrow(p, q, r || 2, b.c.line, true); b.air = a; b.label(add(p, sub(q, p), 0.5), t, kind || "", dx, dy); }
  // Centre of gravity: ball in four quarters is not worth its triangles; an orange ball with a black ring, seen through the gripper
  function cog(b, p, r) { const ov = b.over; b.over = true; b.ball(p, r, b.c.T); b.over = ov; }
  function dot(b, p, r, col) { const a = b.air; b.air = true; b.ball(p, r, col || b.c.text); b.air = a; }

  // Empty gripper and gripper with a part next to each other; distances from the flange in mm (topics 18 and 20)
  function cogPair(b, tcp) {
    const c = b.c;
    [[-95, false], [95, true]].forEach(([x, full]) => {
      const f = [x, 0, 0], t = [x, 0, -100];
      wrist(b, f, [0, 0, -1], { l: 48 }); grip(b, f, t, EX, full ? 26 : 34, { k: 0.8, palm: 78, w: 112, tcp: false });
      if (full) b.block([x, 0, -112], EX, EZ, [50, 40, 60], c.warn);
      const g = full ? -100 : -50; cog(b, [x, 0, g], 9);
      b.label([x, 0, 60], full ? "tárggyal: 1,5 kg" : "üresen: 0,5 kg", "", 0, -4);
      const X = full ? 176 : -176; dim(b, [X, 0, 0], [X, 0, g], full ? "100 mm" : "50 mm", "orange", 1.6); b.tube([[x, 0, g], [X, 0, g]], 0.8, c.T, 6); b.tube([[x + (full ? 30 : -30), 0, 0], [X, 0, 0]], 0.8, c.line, 6);
      if (tcp) { b.over = true; b.ball([x, 0, -100], full ? 4.5 : 6.5, c.tcp); b.over = false; b.label(t, full ? "súlypont és TCP" : "TCP", "tcp", 0, full ? 38 : 24); }
      if (!full || !tcp) b.label([x, 0, g], "súlypont", "orange", full ? 0 : 0, full ? 40 : tcp ? -16 : 22);
    });
    b.label([0, 0, 0], "végperem", "", 0, -4);
  }

  // Puts a view into a holder of a widget; sk is the plain drawing (sketch view and fallback). null without WebGL.
  function into(box, sk, spec, onUse) {
    box.replaceChildren(); box.className = "solid-box"; const host = document.createElement("div"); host.append(sk); box.append(host);
    return S.view(host, spec, sk, onUse);
  }
  S.kit = { place, frame, arm, down, grip, pen, wrist, planar, table, xmark, dim, cog, dot, cogPair, into, UR, EX, EY, EZ, DN: [0, 0, -1], sub, len };
})();

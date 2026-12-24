// Rajz: rebuild a topic's key drawings from predefined parts on an empty grid.
// A topic module supplies `drawings: [...]` (parts, rules, solution), see docs/topic-module-spec.md.
// Grading is by meaning (connections, order, directions), never by exact position.
(function () {
  "use strict";
  const { el, shuffle } = Study;
  const NS = "http://www.w3.org/2000/svg";
  const G = 10; // grid step; every terminal must land on it
  const TX = "var(--text)";
  const rad = (d) => d * Math.PI / 180;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  function svg(tag, attrs, html) {
    const e = document.createElementNS(NS, tag);
    for (const k of Object.keys(attrs || {})) e.setAttribute(k, attrs[k]);
    if (html !== undefined) e.innerHTML = html; // repo-authored part drawings only
    return e;
  }

  // ---------- drawing helpers for parts (strings, centred on 0,0) ----------
  const L = (pts, col, w, extra) => '<polyline points="' + pts + '" style="fill:none;stroke:' + (col || TX) + ";stroke-width:" + (w || 2) + ";stroke-linejoin:round;stroke-linecap:round;" + (extra || "") + '"/>';
  const T = (x, y, s, st) => '<text x="' + x + '" y="' + y + '" style="' + (st || "") + '">' + s + "</text>";
  // Text that stays upright while its part is rotated by r.
  const up = (r, x, y, s, st) => '<g transform="translate(' + x + " " + y + ") rotate(" + -r + ')">' + T(0, 4.5, s, st) + "</g>";
  // Text along an arrow, never upside down.
  const along = (r, y, s, st) => (r > 90 && r <= 270 ? '<g transform="rotate(180)">' + T(0, -y + 9, s, st) + "</g>" : T(0, y, s, st));
  const HEAD = (x, y, col) => L((x - 9) + "," + (y - 6) + " " + x + "," + y + " " + (x - 9) + "," + (y + 6), col, 2.5);
  const ends = [{ id: "a", x: -30, y: 0, dx: -1, dy: 0 }, { id: "b", x: 30, y: 0, dx: 1, dy: 0 }];
  const two = (id, name, draw, extra) => Object.assign({ id, name, g: "part", w: 60, h: 40, rots: [0, 90, 180, 270], solid: true, term: ends, draw }, extra);
  const circle = (s) => (r) => L("-30,0 -15,0") + L("15,0 30,0") + '<circle r="15" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>' + up(r, 0, 0, s, "font-weight:700;font-size:15px");
  const label = (id, s, w) => ({ id, name: "felirat: " + s, g: "label", w: w || Math.max(40, s.length * 7.4 + 14), h: 24, rots: [0], text: true, draw: () => T(0, 4.5, s, "font-weight:700") });
  const arrow = (id, s, len, col, extra) => Object.assign({
    id, name: "nyíl: " + s, g: "arrow", w: len, h: 34, rots: [0, 90, 180, 270], r0: 90, arrow: true,
    draw: (r) => L(-len / 2 + ",6 " + (len / 2 - 2) + ",6", col, 2.5) + HEAD(len / 2 - 2, 6, col) + along(r, -3, s, "font-weight:700;fill:" + col),
  }, extra);

  // Rectangular block with a text; its terminals are given by the topic.
  const block = (id, s, w, term, extra) => Object.assign({ id, name: s, g: "part", w, h: 40, rots: [0], solid: true, term, draw: (r) => '<rect x="' + -w / 2 + '" y="-20" width="' + w + '" height="40" rx="6" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>' + up(r, 0, 0, s, "font-weight:700") }, extra);
  // Node of a block diagram (`flow: true` drawings). Arrows join whole nodes; the engine picks the sides.
  const node = (id, text, w, extra) => {
    const lines = [].concat(text), h = (extra && extra.h) || 40;
    return Object.assign({ id, name: lines.join(" ").replace("- ", ""), g: "part", w, h, rots: [0], solid: true, node: true, words: lines.join(" ").replace("- ", "\u00ad"),
      draw: () => '<rect x="' + -w / 2 + '" y="' + -h / 2 + '" width="' + w + '" height="' + h + '" rx="7" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>' + lines.map((s, i) => T(0, 4.5 + (i - (lines.length - 1) / 2) * 15, s, "font-weight:600")).join("") }, extra);
  };
  const BOX = '<rect x="-20" y="-10" width="40" height="20" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>';
  const named = (id, s) => two(id, s + " ellenállás", (r) => L("-30,0 -20,0") + L("20,0 30,0") + BOX + up(r, 0, 0, s, "font-weight:700"));

  // Standard circuit symbols. Shown without a name on purpose: knowing the symbol is part of the task.
  const PARTS = {
    battery: two("battery", "egyenfeszültségű forrás", (r) => L("-30,0 -5,0") + L("5,0 30,0") + L("-5,-9 -5,9", TX, 5) + L("5,-17 5,17") + up(r, -17, -11, "−", "font-weight:700;font-size:16px") + up(r, 17, -11, "+", "font-weight:700;font-size:16px")),
    ac: two("ac", "váltakozó feszültségű forrás", () => L("-30,0 -15,0") + L("15,0 30,0") + '<circle r="15" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/><path d="M-9 0q4.500 -9 9 0t9 0" style="fill:none;stroke:' + TX + ';stroke-width:2"/>'),
    ammeter: two("ammeter", "árammérő", circle("A")),
    voltmeter: two("voltmeter", "feszültségmérő", circle("V")),
    resistor: two("resistor", "ellenállás", () => L("-30,0 -18,0") + L("18,0 30,0") + '<rect x="-18" y="-8" width="36" height="16" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>'),
    capacitor: two("capacitor", "kondenzátor", () => L("-30,0 -5,0") + L("5,0 30,0") + L("-5,-15 -5,15", TX, 3) + L("5,-15 5,15", TX, 3)),
    diode: two("diode", "dióda", () => L("-30,0 -11,0") + L("11,0 30,0") + '<path d="M-11 -12V12L11 0Z" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>' + L("11,-12 11,12")),
    coil: two("coil", "tekercs", () => L("-30,0 -20,0") + L("20,0 30,0") + '<path d="M-20 0a5 6 0 0 1 10 0a5 6 0 0 1 10 0a5 6 0 0 1 10 0a5 6 0 0 1 10 0" style="fill:none;stroke:' + TX + ';stroke-width:2"/>'),
    galvanometer: two("galvanometer", "galvanométer", circle("G")),
    ohmmeter: two("ohmmeter", "ellenállásmérő", circle("Ω")),
    thermistor: two("thermistor", "termisztor", () => L("-30,0 -20,0") + L("20,0 30,0") + BOX + L("-22,17 -14,17 16,-17")),
    ground: { id: "ground", name: "föld", g: "part", w: 40, h: 40, rots: [0], solid: true, term: [{ id: "a", x: 0, y: -20, dx: 0, dy: -1 }], draw: () => L("0,-20 0,2") + L("-15,2 15,2", TX, 3) + L("-9,9 9,9") + L("-4,16 4,16") },
    supply: { id: "supply", name: "tápfeszültség", g: "part", w: 40, h: 40, rots: [0], solid: true, term: [{ id: "a", x: 0, y: 20, dx: 0, dy: 1 }], draw: () => L("0,20 0,2") + '<circle cy="-2" r="4" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>' + T(0, -10, "+Uₜ", "font-weight:700") },
  };

  // ---------- board model used by the engine and by the topics' check functions ----------
  function Board(def, state) {
    const byId = {};
    def.parts.forEach((p) => { byId[p.id] = p; });
    const P = state.p.map((q) => {
      const d = byId[q.t], c = Math.cos(rad(q.r)), s = Math.sin(rad(q.r));
      const at = (x, y) => ({ x: q.x + x * c - y * s, y: q.y + x * s + y * c });
      const side = Math.abs(s) > 0.9;
      return { id: q.id, t: q.t, x: q.x, y: q.y, r: q.r, def: d, at, dir: { x: c, y: s }, w: side ? d.h : d.w, h: side ? d.w : d.h,
        tip: at(d.w / 2, 0), tail: at(-d.w / 2, 0),
        term: (d.node ? [["n", 0, -d.h / 2], ["e", d.w / 2, 0], ["s", 0, d.h / 2], ["w", -d.w / 2, 0]].map((t) => ({ id: t[0], x: t[1], y: t[2], dx: Math.sign(t[1]), dy: Math.sign(t[2]) })) : d.term || []).map((t) => Object.assign(at(t.x, t.y), { key: q.id + "." + t.id, id: t.id, piece: q.id, dx: Math.round(t.dx * c - t.dy * s), dy: Math.round(t.dx * s + t.dy * c) })) };
    });
    const issues = [], nets = {};
    const find = (k) => { while (nets[k] !== undefined && nets[k] !== k) k = nets[k]; return k; };
    const join = (a, b) => { nets[find(a)] = find(b); };
    const B = {
      P, wires: state.w, issues,
      all: (t) => P.filter((p) => p.t === t),
      issue: (kind, text, ...ids) => issues.push({ kind, text, ids: ids.map((x) => (x && x.id) || x).filter(Boolean) }),
      // One piece of type t is expected (or n); reports missing and surplus copies, returns the usable ones.
      need(t, n, missing) {
        const a = B.all(t);
        for (let i = a.length; i < n; i++) B.issue("missing", missing || "Hiányzik: " + byId[t].name + ".");
        a.slice(n).forEach((p) => B.issue("extra", "Ebből ennyi nem kell: " + p.def.name + ".", p));
        return a.slice(0, n);
      },
      // `right` is expected; a wrong alternative used in its place counts as one mistake, not two.
      choice(right, wrongs, missing, many) {
        const a = B.all(right), w = P.filter((p) => wrongs[p.t]);
        if (!a.length && !w.length) B.issue("missing", missing);
        if (!many) a.slice(1).forEach((p) => B.issue("extra", "Elég egyszer: " + p.def.name + ".", p));
        w.forEach((p) => B.issue(a.length ? "extra" : "wrong", wrongs[p.t], p));
        return a[0] || null;
      },
      foreign(map) { P.forEach((p) => { if (map[p.t]) B.issue("extra", map[p.t], p); }); },
      // Nearest piece: measured to its box, then to its centre.
      near(p, list) {
        const d = (q) => Math.hypot(Math.max(0, Math.abs(p.x - q.x) - q.w / 2), Math.max(0, Math.abs(p.y - q.y) - q.h / 2)) + dist(p, q) / 20;
        return list.slice().sort((a, b) => d(a) - d(b))[0] || null;
      },
      // Angle in degrees between a piece's direction and the direction from a to b.
      off(p, a, b) { const d = dist(a, b) || 1; return Math.acos(Math.max(-1, Math.min(1, (p.dir.x * (b.x - a.x) + p.dir.y * (b.y - a.y)) / d))) * 180 / Math.PI; },
      // Position of p along the line a→b (0 at a, 1 at b).
      frac(p, a, b) { const d = dist(a, b) || 1; return ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (d * d); },
      // Which terminals are connected? Returns a function terminal -> net name. Terminals that touch
      // count as connected; `through` = pieces treated as a plain wire.
      nets(through) {
        for (const k of Object.keys(nets)) delete nets[k];
        state.w.forEach((w) => join(w.a, w.b));
        const all = [].concat(...P.map((p) => p.term));
        all.forEach((t, i) => all.slice(i + 1).forEach((u) => { if (dist(t, u) < 1) join(t.key, u.key); }));
        (through || []).forEach((p) => join(p.term[0].key, p.term[1].key));
        const r = {};
        all.forEach((t) => { r[t.key] = find(t.key); });
        return (t) => r[t.key];
      },
      linked(a, b, through) { const n = B.nets(through); return n(a) === n(b); },
      // Pieces read like text (rows top to bottom, left to right), compared with [[type, reason], ...].
      // One wrong field is one mistake: replaced, missing, superfluous or misplaced.
      // With `list` the given pieces are compared in the given order.
      sequence(want, list) {
        const types = new Set(want.map((w) => w[0])), rows = [];
        P.filter((p) => types.has(p.t)).sort((a, b) => a.y - b.y).forEach((p) => { const r = rows[rows.length - 1]; if (r && p.y - r[0].y < 22) r.push(p); else rows.push([p]); });
        const got = list || [].concat(...rows.map((r) => r.sort((a, b) => a.x - b.x))), n = want.length, m = got.length;
        const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i && j ? 0 : i + j)));
        for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) d[i][j] = Math.min(d[i - 1][j - 1] + (want[i - 1][0] === got[j - 1].t ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
        const miss = [], extra = [];
        for (let i = n, j = m; i || j;) {
          const same = i && j && want[i - 1][0] === got[j - 1].t;
          if (i && j && d[i][j] === d[i - 1][j - 1] + (same ? 0 : 1)) { if (!same) { miss.unshift(i - 1); extra.unshift([got[j - 1], i - 1]); } i--; j--; }
          else if (i && d[i][j] === d[i - 1][j] + 1) miss.unshift(--i);
          else extra.unshift([got[--j], -1]);
        }
        extra.forEach(([p, at]) => {
          const k = miss.findIndex((i) => want[i][0] === p.t); // the same field is missing elsewhere: it is only in the wrong place
          if (k >= 0) { B.issue("order", "Rossz helyen: " + p.def.name + ". " + want[miss[k]][1], p); miss.splice(k, 1); } else if (at >= 0 && miss.includes(at)) { B.issue("wrong", want[at][1], p); miss.splice(miss.indexOf(at), 1); } else B.issue("extra", "Ez a mező itt nem kell: " + p.def.name + ".", p);
        });
        miss.forEach((i) => B.issue("missing", want[i][1]));
        return !extra.length; // false: some field is wrong, so labels under the fields should not be judged yet
      },
      // Arrows of a block diagram as [from, to, id].
      arrows: () => state.w.map((w) => [P.find((p) => p.id === w.a.split(".")[0]), P.find((p) => p.id === w.b.split(".")[0]), w.id]).filter((e) => e[0] && e[1]),
      // Compares the arrows with the expected list [[from, to, text if missing], ...]; null = part missing, skipped.
      // `allowed` = further arrows that are neither required nor wrong.
      // [from, to, reason, true]: the link works both ways, any direction (or both) is fine.
      flow(list, allowed) {
        const A0 = B.arrows(), way = (a, b) => A0.some((e) => e[0] === a && e[1] === b);
        list.forEach((x) => { if (x[3]) (allowed = allowed || []).push([x[0], x[1]], [x[1], x[0]]); });
        list = list.map((x) => (x[3] && !way(x[0], x[1]) && way(x[1], x[0]) ? [x[1], x[0], x[2]] : x));
        const got = B.arrows(), known = [].concat(...list.map((x) => [x[0], x[1]])).filter(Boolean), used = {};
        if (!got.length) { B.issue("edge", "Nincsenek nyilak: nem látszik, melyik jel hová megy."); return; }
        const has = (a, b) => got.find((e) => e[0] === a && e[1] === b);
        list.forEach(([a, b]) => { const e = a && b && has(a, b); if (e) used[e[2]] = 1; });
        list.forEach(([a, b, text]) => {
          if (!a || !b || has(a, b)) return;
          const r = has(b, a);
          if (r && !used[r[2]]) { used[r[2]] = 1; B.issue("dir", "Fordított nyíl. " + text, r[2]); } else B.issue("edge", text, a, b);
        });
        (allowed || []).forEach(([a, b]) => { const e = a && b && has(a, b); if (e) used[e[2]] = 1; });
        got.forEach((e) => { if (!used[e[2]] && known.includes(e[0]) && known.includes(e[1])) B.issue("xedge", "Ez a nyíl nem kell: " + e[0].def.name + " → " + e[1].def.name + ".", e[2]); });
      },
      one: (t, missing) => B.need(t, 1, missing)[0],
      // Labels that belong to a box: [[label, box type, reason], ...]; the nearest listed box must be the right one.
      tags(list, missing, boxes) {
        const types = boxes || list.map((x) => x[1]), f = P.filter((p) => types.includes(p.t));
        list.forEach(([t, box, why]) => { const l = B.one(t, missing); if (l && f.length > 1 && f.some((p) => p.t === box) && B.near(l, f).t !== box) B.issue("label", why, l); });
      },
      // Labels that belong to an arrow: [[label, from, to, reason, from2, to2], ...] (second pair optional).
      wireTags(list, missing) {
        list.forEach(([t, a, z, why, a2, z2]) => {
          const l = B.one(t, missing); if (!l) return;
          const mine = [], rest = [], is = (e, p, q) => p && q && ((e[0] === p && e[1] === q) || (e[0] === q && e[1] === p));
          const both = B.arrows().some((e) => e[0] === a && e[1] === z); // two arrows between the same boxes: the right one counts
          B.arrows().forEach((e) => ((both ? e[0] === a && e[1] === z : is(e, a, z)) || is(e, a2, z2) ? mine : rest).push(B.toWire(l, e[2])));
          if (mine.length && rest.length && Math.min(...mine) > Math.min(...rest) + 4) B.issue("label", why, l);
        });
      },
      // Distance of a piece from a drawn arrow or wire (by its real route).
      toWire(p, id) {
        const pts = (B.routes = B.routes || routes(def, B, state))[id];
        if (!pts) return Infinity;
        let m = Infinity;
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i], l = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 || 1;
          for (let x = p.x - p.w / 2 + 6; x <= p.x + p.w / 2 - 6; x += 6) { // measured from the whole text, not only its centre
            const t = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / l));
            m = Math.min(m, Math.hypot(x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t));
          }
        }
        return m;
      },
      endOf: (id) => { const pts = (B.routes = B.routes || routes(def, B, state))[id]; return pts && pts[pts.length - 1]; },
      wired: (p) => p.term.some((t) => state.w.some((w) => w.a === t.key || w.b === t.key)),
      dist,
    };
    return B;
  }
  const grade = (def, state) => { const b = Board(def, state); def.check(b); return b.issues; };

  // ---------- wire routing: shortest path on the grid, avoiding parts and other wires ----------
  // S, E: possible start and end terminals, each with an extra cost `pen`; the cheapest pair wins.
  function route(b, def, S, E, used, src, dst) {
    const W = def.w / G, H = def.h / G, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], flow = !!def.flow, wrong = flow ? 60 : 4, bend = flow ? 5 : 3;
    const at = (t) => { const x = Math.round(t.x / G), y = Math.round(t.y / G); return x < 0 || y < 0 || x > W || y > H ? -1 : y * (W + 1) + x; };
    const cost = new Float32Array((W + 1) * (H + 1));
    const area = (p, m, c) => {
      for (let x = Math.max(0, Math.ceil((p.x - p.w / 2 - m) / G)); x <= Math.min(W, (p.x + p.w / 2 + m) / G); x++)
        for (let y = Math.max(0, Math.ceil((p.y - p.h / 2 - m) / G)); y <= Math.min(H, (p.y + p.h / 2 + m) / G); y++) cost[y * (W + 1) + x] += c;
    };
    b.P.forEach((p) => {
      if (flow && p.def.node) { area(p, 0, 60); area(p, 10, 1); } // keep a little distance from blocks
      else if (p.def.solid) { area(p, -1, 60); if (p.term.length > 2) { area(p, 0, 8); area(p, 10, 1); } }
      else if (p.def.text || p.def.arrow) area(p, -1, flow ? 8 : 5);
      else if (p.def.back) area(p, -1, 1);
    });
    if (flow) for (let k = 0; k < cost.length; k++) { const x = k % (W + 1); if (!x || x === W || k < W || k >= cost.length - W - 1) cost[k] += 4; } // not along the edge
    if (!flow) b.P.forEach((p) => p.term.forEach((t) => { const n = at(t); if (n >= 0) cost[n] += 40; })); // never across a foreign terminal
    const N = (W + 1) * (H + 1), best = new Float32Array(N * 4).fill(Infinity), from = new Int32Array(N * 4).fill(-1), start = {}, goal = {};
    const Q = [];
    const push = (k, v) => { const r = Math.round(v); (Q[r] = Q[r] || []).push(k); };
    S.forEach((a) => {
      const n = at(a);
      if (n < 0) return;
      start[n] = a;
      D.forEach((d, i) => { const k = n * 4 + i, v = (a.pen || 0) + (d[0] === a.dx && d[1] === a.dy ? 0 : wrong); if (v < best[k]) { best[k] = v; push(k, v); } });
    });
    E.forEach((z) => { const n = at(z); if (n >= 0) goal[n] = z; });
    let end = -1, ev = Infinity;
    for (let v = 0; v < Q.length && v < ev; v++) for (let i = 0; Q[v] && i < Q[v].length; i++) {
      const k = Q[v][i], dir = k % 4, n = (k - dir) / 4, x = n % (W + 1), y = (n - x) / (W + 1), z = goal[n];
      if (Math.round(best[k]) !== v) continue;
      if (z) { const t = v + (z.pen || 0) + (D[dir][0] === -z.dx && D[dir][1] === -z.dy ? 0 : wrong); if (t < ev) { ev = t; end = k; } continue; }
      for (let j = 0; j < 4; j++) {
        if ((j + 2) % 4 === dir && from[k] >= 0) continue;
        const nx = x + D[j][0], ny = y + D[j][1];
        if (nx < 0 || ny < 0 || nx > W || ny > H) continue;
        const m = ny * (W + 1) + nx, u = used[m];
        const own = src && u && u.src === src;
        const c = best[k] + 1 + (src && !flow && used[src] && !own ? 1 : 0) + (j === dir ? 0 : bend) + (goal[m] ? 0 : cost[m]) + (u && !(src && u.src === src) ? (dst && u.dst === dst ? 2 : u.bits & (1 << (j % 2)) ? 14 : 3) : 0);
        const q = m * 4 + j;
        if (c < best[q]) { best[q] = c; from[q] = k; push(q, c); }
      }
    }
    if (end < 0) return null;
    const pts = [], z = goal[(end - end % 4) / 4];
    let a = null;
    for (let k = end; k >= 0; k = from[k]) { const n = (k - k % 4) / 4, x = n % (W + 1); a = start[n]; pts.unshift({ x: x * G, y: (n - x) / (W + 1) * G }); used[n] = { bits: (used[n] ? used[n].bits : 0) | 1 << (k % 2), src, dst }; }
    const line = pts.filter((p, i) => !i || i === pts.length - 1 || !((pts[i - 1].x === p.x && p.x === pts[i + 1].x) || (pts[i - 1].y === p.y && p.y === pts[i + 1].y)));
    line.a = a; line.z = z;
    if (src) used[src] = 1; // later wires of the same net prefer to join this one
    return line;
  }

  // All wires of a drawing: id -> list of points. In block diagrams the router also picks the sides.
  function routes(def, b, state) {
    const T0 = {}, used = {}, out = {}, taken = {};
    b.P.forEach((p) => p.term.forEach((t) => { T0[t.key] = t; }));
    const sides = (k, side) => { const p = b.P.find((q) => q.id === k.split(".")[0]); return (p ? p.term : []).map((t) => Object.assign({}, t, { pen: !taken[t.key] || (side === "out" && taken[t.key] === "out") ? 0 : side === "in" && taken[t.key] === "in" ? 9 : 30 })); };
    const net = def.flow || def.rays ? null : b.nets();
    state.w.forEach((w) => {
      if (def.links) { // straight arm segments between the centres of two parts
        const c = (k) => { const p = b.P.find((q) => q.id === k.split(".")[0]); return p && { x: p.x, y: p.y }; }, a = c(w.a), z = c(w.b);
        if (a && z) out[w.id] = [a, z];
        return;
      }
      if (def.flow) {
        const r = route(b, def, sides(w.a, "out"), sides(w.b, "in"), used, w.a, w.b);
        if (r) { taken[r.a.key] = "out"; taken[r.z.key] = "in"; out[w.id] = r; }
        return;
      }
      const a = T0[w.a], z = T0[w.b];
      if (a && z) out[w.id] = (!def.rays && !def.straight && route(b, def, [a], [z], used, "net:" + net(a))) || [a, z];
    });
    return out;
  }

  function paint(def, state, opt) {
    const b = Board(def, state), out = [], R = routes(def, b, state);
    const piece = (p) => {
      const bad = opt.bad && opt.bad[p.id], sel = opt.sel === p.id, hw = Math.max(p.w, 36), hh = Math.max(p.h, 30);
      return '<g data-p="' + p.id + '" class="dr-piece"' + (opt.ro ? "" : ' tabindex="0" role="button" aria-label="' + p.def.name + '"') + ">" +
        '<rect x="' + (p.x - hw / 2) + '" y="' + (p.y - hh / 2) + '" width="' + hw + '" height="' + hh + '" rx="6" class="dr-hit' + (sel || (opt.from && opt.from.split(".")[0] === p.id) ? " is-sel" : "") + (bad ? " is-bad" : "") + '"/>' +
        '<g transform="translate(' + p.x + " " + p.y + ") rotate(" + p.r + ')">' + p.def.draw(p.r) + "</g>" +
        (bad ? '<circle cx="' + (p.x + hw / 2 - 2) + '" cy="' + (p.y - hh / 2 + 2) + '" r="9" style="fill:var(--bad)"/>' + T(p.x + hw / 2 - 2, p.y - hh / 2 + 6.5, bad, "font-weight:700;fill:var(--surface)") : "") + "</g>";
    };
    b.P.filter((p) => p.def.back).sort((x, y) => y.w * y.h - x.w * x.h).forEach((p) => out.push(piece(p)));
    // Wires of one net: a common colour (def.colors) and a dot wherever three branches meet.
    const net = def.flow || def.rays ? null : b.nets(), hue = {}, arms = {}, T1 = {};
    b.P.forEach((p) => p.term.forEach((t) => { T1[t.key] = t; }));
    if (net) state.w.forEach((w) => {
      const pts = R[w.id], n = T1[w.a] && net(T1[w.a]);
      if (!pts) return;
      if (def.colors && !hue[n]) hue[n] = ["var(--sig1)", "var(--sig2)", "var(--sig3)", "var(--sig4)", "var(--bad)", "var(--muted)"][Object.keys(hue).length % 6];
      if (def.straight) return;
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], z = pts[i], dx = Math.sign(z.x - a.x), dy = Math.sign(z.y - a.y);
        for (let x = a.x, y = a.y; x !== z.x || y !== z.y; x += dx * G, y += dy * G) {
          const p = n + "|" + x + "|" + y, q = n + "|" + (x + dx * G) + "|" + (y + dy * G);
          (arms[p] = arms[p] || {})[dx + "," + dy] = 1; (arms[q] = arms[q] || {})[-dx + "," + -dy] = 1;
        }
      }
    });
    const T0 = {}, deg = {};
    b.P.forEach((p) => p.term.forEach((t) => { T0[t.key] = t; }));
    state.w.forEach((w) => {
      const P0 = R[w.id];
      if (!P0) return;
      deg[w.a] = (deg[w.a] || 0) + 1; deg[w.b] = (deg[w.b] || 0) + 1;
      let head = "";
      if (def.flow && !def.links) {
        const e = P0[P0.length - 1], q = P0[P0.length - 2], d = Math.atan2(e.y - q.y, e.x - q.x) * 180 / Math.PI;
        head = '<path class="dr-head" d="M0 0L-10 -5.500V5.500Z" transform="translate(' + e.x + " " + e.y + ") rotate(" + d + ')"/>';
      }
      const pts = P0.map((p) => p.x + "," + p.y).join(" ");
      out.push('<g data-w="' + w.id + '" class="dr-wire' + (def.rays ? " is-ray" : def.links ? " is-link" : "") + (opt.sel === w.id ? " is-sel" : "") + (opt.bad && opt.bad[w.id] ? " is-bad" : "") + '"><polyline points="' + pts + '" class="dr-whit"/><polyline points="' + pts + '" class="dr-line"' + (net && hue[net(T1[w.a])] ? ' style="stroke:' + hue[net(T1[w.a])] + '"' : "") + "/>" + head + "</g>");
    });
    b.P.filter((p) => !p.def.back).forEach((p) => out.push(piece(p)));
    const own = {}; // a part's own lead counts as a branch
    b.P.forEach((p) => p.term.forEach((t) => { own[(net ? net(t) : "") + "|" + t.x + "|" + t.y] = 1; }));
    Object.keys(arms).forEach((k) => { const [n, x, y] = k.split("|"); if (Object.keys(arms[k]).length + (own[k] || 0) > 2) out.push('<circle cx="' + x + '" cy="' + y + '" r="3.5" style="fill:' + (hue[n] || TX) + '"/>'); });
    if (def.extra) out.push(def.extra(b)); // drawing that depends on several parts, e.g. signal edges
    if (!def.flow) Object.keys(T0).forEach((k) => {
      const t = T0[k], c = 'cx="' + t.x + '" cy="' + t.y + '"';
      if (opt.wire) out.push("<circle " + c + ' r="7" data-t="' + k + '" class="dr-term' + (opt.from === k ? " is-from" : "") + '" tabindex="0" role="button" aria-label="kivezetés: ' + b.P.find((p) => p.id === t.piece).def.name + '"/>');
      else if (deg[k] > 1 && (def.rays || def.straight)) out.push("<circle " + c + ' r="3.5" style="fill:' + TX + '"/>');
      else if (!deg[k] && !opt.ro) out.push("<circle " + c + ' r="3" style="fill:var(--surface);stroke:' + TX + ';stroke-width:1.5"/>');
    });
    return out.join("");
  }

  const KIND = { missing: "hiányzó elem", extra: "fölösleges elem", wrong: "rossz elem", place: "rossz helyen lévő elem", dir: "rossz irány", edge: "hiányzó nyíl", xedge: "fölösleges nyíl", pol: "fordított polaritás", wire: "hibás bekötés", label: "rossz felirat", order: "rossz sorrend" };
  const KEY = "nikiot.draw";
  const doneMap = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const setDone = (id) => { try { const m = Object.assign({}, doneMap()); m[id] = 1; localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* storage blocked */ } };

  // ---------- user interface ----------
  function mount(root, topicId, defs) {
    const work = {}; // per drawing: state, history, tries
    const pick = el("div", { class: "dr-pick", role: "group", "aria-label": "Melyik rajz?" });
    const body = el("div");
    root.replaceChildren(el("p", { class: "hint", text: "Rakd össze a rajzokat fejből! Nem minden elem kell, és egy elemet többször is használhatsz." }), pick, body);
    let current = null;
    const tabs = defs.map((d) => {
      const b = el("button", { type: "button", onclick: () => open(d) });
      pick.append(b);
      return b;
    });
    const marks = () => { const m = doneMap(); defs.forEach((d, i) => { tabs[i].textContent = (m[topicId + "/" + d.id] ? "✓ " : "") + d.title; tabs[i].setAttribute("aria-pressed", String(d === current)); }); };
    function open(d) { current = d; marks(); exercise(body, topicId, d, work[d.id] || (work[d.id] = { s: { p: [], w: [] }, hist: [], tries: 0, seen: false, n: 0 }), marks); }
    open(defs[0]);
  }

  function exercise(root, topicId, def, W, onDone) {
    let sel = null, hand = null, wire = false, from = null, bad = null, showSol = false, drag = null;
    const board = svg("svg", { viewBox: "0 0 " + def.w + " " + def.h, class: "dr-board", role: "application", "aria-label": "Rajzlap: " + def.title });
    board.style.maxWidth = "max(300px, calc((100vh - 150px) * " + (def.w / def.h).toFixed(3) + "))"; // as large as the window allows
    const status = el("p", { class: "dr-status", role: "status" });
    const B = (text, on, cls) => el("button", { type: "button", text, class: cls || "", onclick: () => { Tracker.activity(); on(); } });
    const bWire = B(def.rays ? "Sugár" : def.links ? "Tag" : def.flow ? "Nyíl" : "Vezeték", () => { wire = !wire; from = null; hand = null; sel = null; draw(); });
    const bRot = B("Forgatás", () => rotate());
    const bDel = B("Törlés", () => remove());
    const bUndo = B("Vissza", () => { if (W.hist.length) { W.s = JSON.parse(W.hist.pop()); sel = null; from = null; bad = null; draw(); } });
    const bClear = B("Üres lap", () => { save(); W.s = { p: [], w: [] }; W.seen = false; W.tries = 0; sel = null; bad = null; showSol = false; result.replaceChildren(); draw(); });
    const bCheck = B("Ellenőrzés", check, "dr-main");
    const bSpots = B("Hibák helye", spots);
    const bSol = B("Megoldás", () => { showSol = !showSol; W.seen = true; sel = null; hand = null; wire = false; bad = null; draw(); });
    const result = el("div", { class: "dr-result", "aria-live": "polite" });
    const palette = el("div", { class: "dr-palette" });
    const chips = {};
    // One group at a time, so that the board and the palette fit on a phone screen together.
    const GROUPS = [["part", "Elemek"], ["arrow", "Nyilak"], ["label", "Feliratok"]], groupBtns = {}, groupBox = {};
    const showGroup = (g) => Object.keys(groupBox).forEach((k) => { groupBox[k].hidden = k !== g; groupBtns[k].setAttribute("aria-pressed", String(k === g)); });
    const groupBar = el("div", { class: "dr-groups", role: "group", "aria-label": "Elemcsoportok" });
    palette.append(groupBar);
    GROUPS.forEach(([g, name]) => {
      const list = shuffle(def.parts.filter((p) => p.g === g));
      if (!list.length) return;
      groupBtns[g] = el("button", { type: "button", text: name, onclick: () => showGroup(g) });
      groupBar.append(groupBtns[g]);
      palette.append(groupBox[g] = el("div", { class: "dr-chips dr-" + g + (list.some((p) => p.text || p.words) ? " dr-words" : "") }, ...list.map((p) => {
        const c = el("button", { type: "button", class: "dr-chip", "aria-label": p.name, "aria-pressed": "false" });
        // Optional: `vw` = thumbnail width in board units (keeps relative lengths visible), `icon` = [viewBox, drawing] without the text, `big` = tall thumbnail.
        const pad = 6, vw = p.vw || p.w, vb = p.icon ? [p.icon[0]] : [-(vw / 2) - pad, -(p.h / 2) - pad, vw + 2 * pad, p.h + 2 * pad];
        if (vw > 110 && !p.text && !p.words && !p.arrow) { c.classList.add("dr-wide"); if (p.h > 60 && !p.icon) c.classList.add("dr-tall"); } else if (p.big) c.classList.add("dr-tall");
        if (p.text) c.append(el("span", { text: p.name.replace(/^(felirat|határ): /, "") }));
        else if (p.words) c.append(el("span", { text: p.words }));
        else if (p.arrow) c.append(el("span", { text: "→ " + p.name.replace(/^nyíl: /, "") }));
        else { c.append(svg("svg", { viewBox: vb.join(" "), "aria-hidden": "true" }, p.icon ? p.icon[1] : p.draw(0))); if (p.cap) c.append(el("span", { text: p.cap })); }
        c.addEventListener("click", (e) => {
          Tracker.activity();
          wire = false; from = null; sel = null;
          if (e.detail === 0) { place(p, free(p)); return; } // keyboard: put it on a free spot
          hand = hand === p ? null : p;
          draw();
        });
        // Mouse: drag straight from the palette onto the board.
        c.addEventListener("pointerdown", (e) => {
          if (e.pointerType === "touch") return;
          const x0 = e.clientX, y0 = e.clientY;
          const done = (u) => {
            document.removeEventListener("pointerup", done);
            const r = board.getBoundingClientRect();
            if (Math.hypot(u.clientX - x0, u.clientY - y0) > 12 && u.clientX > r.left && u.clientX < r.right && u.clientY > r.top && u.clientY < r.bottom) place(p, pt(u));
          };
          document.addEventListener("pointerup", done);
        });
        chips[p.id] = c;
        return c;
      })));
    });
    showGroup("part");
    root.replaceChildren(
      el("p", { class: "dr-task", text: def.task }),
      el("div", { class: "dr-layout" },
        el("div", { class: "dr-stage" }, board, status, el("div", { class: "dr-tools dr-edit" }, def.wires ? bWire : null, bRot, bDel, bUndo, bClear)),
        el("div", { class: "dr-side" }, palette, el("div", { class: "dr-tools dr-check" }, bCheck, bSpots, bSol), result)));

    const defOf = (q) => def.parts.find((p) => p.id === q.t);
    const save = () => { W.hist.push(JSON.stringify(W.s)); if (W.hist.length > 60) W.hist.shift(); };
    const snap = (v) => Math.round(v / G) * G;
    function clampTo(q) {
      const d = defOf(q), side = q.r % 180 === 90, w = (side ? d.h : d.w) / 2, h = (side ? d.w : d.h) / 2;
      const c = (v, m, max) => { v = Math.max(Math.ceil(m / G) * G, Math.min(Math.floor((max - m) / G) * G, snap(v))); return m * 2 > max ? snap(max / 2) : v; };
      q.x = c(q.x, w, def.w); q.y = c(q.y, h, def.h);
    }
    function pt(e) { const r = board.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * def.w, y: (e.clientY - r.top) / r.height * def.h }; }
    function free(p) {
      for (let y = 30; y < def.h; y += 40) for (let x = 50; x < def.w; x += 60) if (!W.s.p.some((q) => Math.abs(q.x - x) < 50 && Math.abs(q.y - y) < 36)) return { x, y };
      return { x: def.w / 2, y: def.h / 2 };
    }
    function place(p, at) {
      save(); bad = null;
      const q = { id: "p" + (++W.n), t: p.id, x: at.x, y: at.y, r: p.r0 || 0 };
      clampTo(q); W.s.p.push(q); sel = q.id; hand = null; draw();
    }
    const cur0 = (id) => W.s.p.find((q) => q.id === id), cur = () => cur0(sel);
    function rotate() {
      const q = cur();
      if (!q) return;
      const R = defOf(q).rots;
      if (R.length < 2) return;
      save(); bad = null; q.r = R[(R.indexOf(q.r) + 1) % R.length]; clampTo(q); draw();
    }
    function remove() {
      if (!sel) return;
      save(); bad = null;
      W.s.p = W.s.p.filter((q) => q.id !== sel);
      W.s.w = W.s.w.filter((w) => w.id !== sel && w.a.split(".")[0] !== sel && w.b.split(".")[0] !== sel);
      sel = null; draw();
    }
    function connect(key) {
      if (!from) { from = key; draw(); return; }
      if (from !== key && !W.s.w.some((w) => (w.a === from && w.b === key) || ((!def.flow || def.links) && w.a === key && w.b === from))) {
        save(); bad = null; W.s.w.push({ id: "w" + (++W.n), a: from, b: key });
      }
      from = null; draw();
    }
    function termAt(p, max) {
      let best = null, bd = max;
      if (def.flow) { // the whole block is the target
        Board(def, W.s).P.forEach((q) => { const d = Math.max(Math.abs(p.x - q.x) - q.w / 2, Math.abs(p.y - q.y) - q.h / 2); if (q.def.node && d < Math.min(bd, 10)) { bd = d; best = q.id + ".*"; } });
        return best;
      }
      Board(def, W.s).P.forEach((q) => q.term.forEach((t) => { const d = dist(p, t); if (d < bd) { bd = d; best = t.key; } }));
      return best;
    }

    // Pointer: tap places / selects, dragging a piece moves it, in wire mode terminals are joined.
    // Browsers move a tap to the nearest focusable element; the exact finger position decides here.
    const under = (e, sel) => {
      const q = (e.touches && e.touches[0]) || e;
      const t = (q.clientX || q.clientY) && !e.key ? document.elementFromPoint(q.clientX, q.clientY) : e.target;
      return t && t.closest && board.contains(t) ? t.closest(sel) : null;
    };
    const hitP = (e) => { const g = under(e, "[data-p]"); return g ? g.getAttribute("data-p") : null; };
    board.addEventListener("touchstart", (e) => { if (!showSol && ((hitP(e) && !hand) || wire)) e.preventDefault(); }, { passive: false });
    board.addEventListener("pointerdown", (e) => {
      if (showSol || (e.button && e.pointerType === "mouse")) return;
      Tracker.activity();
      const p = pt(e);
      drag = { x: e.clientX, y: e.clientY, p, moved: false };
      if (wire) { drag.term = termAt(p, 26); return; }
      if (hand) return;
      const id = hitP(e);
      if (id) {
        const q = W.s.p.find((x) => x.id === id);
        sel = id; drag.q = q; drag.dx = q.x - p.x; drag.dy = q.y - p.y; drag.before = JSON.stringify(W.s);
        try { board.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ }
        draw();
      }
    });
    board.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      drag.moved = true;
      if (!drag.q) return;
      const p = pt(e), ox = drag.q.x, oy = drag.q.y;
      drag.q.x = p.x + drag.dx; drag.q.y = p.y + drag.dy; clampTo(drag.q);
      if (ox !== drag.q.x || oy !== drag.q.y) { bad = null; draw(); }
    });
    board.addEventListener("pointerup", (e) => {
      const d = drag;
      drag = null;
      if (!d) return;
      const p = pt(e);
      if (wire) {
        if (d.term && d.moved) { const t = termAt(p, 26); if (t && t !== d.term) { from = d.term; connect(t); } return; }
        if (d.term) { connect(d.term); return; }
      } else if (hand) { if (!d.moved) place(hand, p); return; }
      if (d.q) { if (d.moved && d.before !== JSON.stringify(W.s)) { W.hist.push(d.before); draw(); } return; }
      const w = under(e, "[data-w]");
      sel = w ? w.getAttribute("data-w") : null; from = null;
      draw();
    });
    board.addEventListener("pointercancel", () => { if (drag && drag.q && drag.moved) W.hist.push(drag.before); drag = null; });
    board.addEventListener("keydown", (e) => {
      const t = e.target.getAttribute("data-t"), id = hitP(e);
      if (showSol) return;
      if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); connect(t); refocus('[data-t="' + t + '"]'); return; }
      if (id && wire && def.flow && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (termAt(cur0(id), 5)) connect(id + ".*"); refocus('[data-p="' + id + '"]'); return; }
      if (!id) return;
      const mv = { ArrowLeft: [-G, 0], ArrowRight: [G, 0], ArrowUp: [0, -G], ArrowDown: [0, G] }[e.key];
      sel = id;
      if (mv) { e.preventDefault(); save(); bad = null; const q = cur(); q.x += mv[0]; q.y += mv[1]; clampTo(q); draw(); }
      else if (e.key === "r" || e.key === "R") rotate();
      else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); return; }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draw(); }
      else return;
      refocus('[data-p="' + id + '"]');
    });
    const refocus = (s) => { const x = board.querySelector(s); if (x) x.focus({ preventScroll: true }); };

    // ---------- check ----------
    function check() {
      hand = null; wire = false; from = null; sel = null; bad = null; showSol = false;
      if (!W.s.p.length) { result.replaceChildren(el("p", { text: "Üres a lap. Tegyél rá legalább egy elemet!" })); draw(); return; }
      const iss = grade(def, W.s);
      W.tries++;
      if (!iss.length) {
        const box = el("div", { class: "feedback good" }, el("strong", { text: "Hibátlan rajz. " }));
        if (W.seen) box.append("A megoldást már megnézted, ezért rajzold le még egyszer üres lapról, akkor számít késznek.");
        else { setDone(topicId + "/" + def.id); onDone(); }
        result.replaceChildren(box, el("p", { class: "dr-say", text: "Mondd el hozzá hangosan:" }), el("ul", null, ...def.say.map((s) => el("li", { text: s }))));
      } else {
        const n = {};
        iss.forEach((i) => { n[i.kind] = (n[i.kind] || 0) + 1; });
        result.replaceChildren(el("div", { class: "feedback bad" }, el("strong", { text: iss.length + " hiba van a rajzon." }),
          el("ul", null, ...Object.keys(n).map((k) => el("li", { text: n[k] + " " + (def.links ? KIND[k].replace("nyíl", "tag") : KIND[k]) }))),
          el("p", { text: W.tries < 2 ? "Keresd meg, javítsd, és ellenőrizd újra! A második próba után megnézheted a hibák helyét." : "Megnézheted a hibák helyét vagy a megoldást is." })));
      }
      draw();
      result.scrollIntoView({ block: "nearest" });
    }
    function spots() {
      const iss = grade(def, W.s);
      showSol = false; sel = null; hand = null; wire = false; bad = {};
      iss.forEach((i, k) => i.ids.forEach((id) => { if (!bad[id]) bad[id] = String(k + 1); }));
      result.replaceChildren(el("div", { class: "feedback bad" }, el("strong", { text: iss.length ? "A hibák:" : "Nincs hiba, ellenőrizd újra!" }), el("ol", null, ...iss.map((i) => el("li", { text: i.text })))));
      draw();
      board.scrollIntoView({ block: "center" });
    }

    function draw() {
      const s = showSol ? def.solution : W.s;
      const active = document.activeElement && board.contains(document.activeElement) ? document.activeElement.getAttribute("data-p") : null;
      board.innerHTML = '<path d="' + grid(def) + '" class="dr-dots"/>' + paint(def, s, showSol ? { ro: true } : { sel, wire, from, bad });
      if (active) refocus('[data-p="' + active + '"]');
      board.classList.toggle("is-hand", !!hand);
      const q = cur(), wsel = W.s.w.some((w) => w.id === sel);
      Object.keys(chips).forEach((k) => { chips[k].setAttribute("aria-pressed", String(!!hand && hand.id === k)); chips[k].disabled = showSol; });
      bWire.setAttribute("aria-pressed", String(wire)); bWire.disabled = showSol;
      bRot.disabled = showSol || !q || defOf(q).rots.length < 2;
      bDel.disabled = showSol || !(q || wsel);
      bUndo.disabled = showSol || !W.hist.length; bClear.disabled = !W.s.p.length;
      bCheck.disabled = showSol;
      bSpots.hidden = bSol.hidden = W.tries < 2;
      bSpots.disabled = showSol;
      bSol.textContent = showSol ? "Vissza a rajzomhoz" : "Megoldás";
      status.textContent = showSol ? "Egy jó megoldás; más elrendezés is helyes lehet."
        : hand ? "Koppints a lapra, ahová teszed."
        : wire && def.links ? (from ? "Koppints arra, amihez a tag kapcsolódik!" : "Koppints arra, ahonnan a tag indul!")
        : wire && def.flow ? (from ? "Koppints arra, ahová a jel érkezik!" : "Koppints arra, ahonnan a jel indul!")
        : wire ? (from ? "Koppints a másik karikára!" : "Koppints az egyik karikára, onnan indul!")
        : q ? "Húzd a helyére" + (defOf(q).rots.length > 1 ? ", vagy forgasd el." : ".")
        : wsel ? (def.rays ? "Sugár" : def.links ? "Tag" : def.flow ? "Nyíl" : "Vezeték") + " kijelölve." : W.s.p.length ? "Koppints egy elemre a mozgatáshoz." : "Válassz egy elemet!";
    }
    draw();
  }
  function grid(def) { let d = ""; for (let x = 20; x < def.w; x += 20) for (let y = 20; y < def.h; y += 20) d += "M" + x + " " + y + "h.01"; return d; }

  window.StudyDraw = { mount, grade, PARTS, L, T, HEAD, up, along, label, arrow, block, node, named, two };
})();

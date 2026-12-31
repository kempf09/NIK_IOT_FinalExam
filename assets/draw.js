// Rajz: rebuild a topic's key drawings from predefined parts on an empty grid.
// A topic module supplies `drawings: [...]` (parts, rules, solution), see docs/topic-module-spec.md.
// Grading is by meaning (connections, order, directions), never by exact position.
(function () {
  "use strict";
  const { el, shuffle } = Study;
  const NS = "http://www.w3.org/2000/svg";
  const G = 10; // grid step; every terminal must land on it
  const SLACK = 12; // how much nearer a label may be to a wrong thing and still count for the right one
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
  // Lead between a terminal and the body of its part: `lead` = length, `in` = arrow into the part, `wide` = n-bit line.
  const lead = (t, col) => {
    const n = t.lead || 0, x = t.x - t.dx * n, y = t.y - t.dy * n, c = col || TX;
    if (!n) return "";
    if (!t.in) return L(t.x + "," + t.y + " " + x + "," + y, c, t.wide ? 5 : 2);
    const h = t.wide ? 11 : 7, w = t.wide ? 9 : 4, bx = x + t.dx * h, by = y + t.dy * h, a = (bx - t.dy * w) + "," + (by + t.dx * w), z = (bx + t.dy * w) + "," + (by - t.dx * w);
    return t.wide ? L(t.x + "," + t.y + " " + bx + "," + by, c, 5) + '<polygon points="' + a + " " + z + " " + x + "," + y + '" style="fill:' + c + '"/>' : L(t.x + "," + t.y + " " + x + "," + y, c) + L(a + " " + x + "," + y + " " + z, c);
  };
  const ends = [{ id: "a", x: -30, y: 0, dx: -1, dy: 0 }, { id: "b", x: 30, y: 0, dx: 1, dy: 0 }];
  const two = (id, name, draw, extra) => Object.assign({ id, name, g: "part", w: 60, h: 40, rots: [0, 90, 180, 270], solid: true, term: ends, draw }, extra);
  const circle = (s) => (r) => L("-30,0 -15,0") + L("15,0 30,0") + '<circle r="15" style="fill:var(--surface);stroke:' + TX + ';stroke-width:2"/>' + up(r, 0, 0, s, "font-weight:700;font-size:15px");
  const label = (id, s, w) => ({ id, name: "felirat: " + s, g: "label", w: w || Math.max(40, s.length * 7.4 + 14), h: 24, rots: [0], text: true, draw: () => T(0, 4.5, s, "font-weight:700") });
  const arrow = (id, s, len, col, extra) => Object.assign({
    id, name: "nyíl: " + s, g: "arrow", w: len, h: 34, rots: [0, 90, 180, 270], r0: 90, arrow: true,
    draw: (r) => L(-len / 2 + ",6 " + (len / 2 - 2) + ",6", col, 2.5) + HEAD(len / 2 - 2, 6, col) + along(r, -3, s, "font-weight:700;fill:" + col),
  }, extra);

  // Rectangular block with a text; its terminals are given by the topic.
  const block = (id, s, w, term, extra) => Object.assign({ id, name: s, g: "part", w, h: 40, rots: [0], solid: true, term, draw: (r) => '<rect x="' + -w / 2 + '" y="-20" width="' + w + '" height="40" rx="8" class="dr-blk"/>' + up(r, 0, 0, s, "font-weight:600") }, extra);
  // Node of a block diagram (`flow: true` drawings). Arrows join whole nodes; the engine picks the sides.
  const node = (id, text, w, extra) => {
    const lines = [].concat(text), h = (extra && extra.h) || 40;
    return Object.assign({ id, name: lines.join(" ").replace("- ", ""), g: "part", w, h, rots: [0], solid: true, node: true, words: lines.join(" ").replace("- ", "\u00ad"),
      draw: () => '<rect x="' + -w / 2 + '" y="' + -h / 2 + '" width="' + w + '" height="' + h + '" rx="8" class="dr-blk"/>' + lines.map((s, i) => T(0, 4.5 + (i - (lines.length - 1) / 2) * 15, s, "font-weight:600")).join("") }, extra);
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
        term: (d.node ? [["n", 0, -d.h / 2], ["e", d.w / 2, 0], ["s", 0, d.h / 2], ["w", -d.w / 2, 0]].map((t) => ({ id: t[0], x: t[1], y: t[2], dx: Math.sign(t[1]), dy: Math.sign(t[2]) })) : d.term || []).map((t) => Object.assign(at(t.x, t.y), { key: q.id + "." + t.id, id: t.id, piece: q.id, col: t.col, lead: t.lead, in: t.in, wide: t.wide, dx: Math.round(t.dx * c - t.dy * s), dy: Math.round(t.dx * s + t.dy * c) })) };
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
      // Does label p belong to one of `ok` (a piece or a list)? Between two pieces the learner gets the benefit of the doubt.
      at(p, ok, list) {
        const d = (q) => Math.hypot(Math.max(0, Math.abs(p.x - q.x) - q.w / 2), Math.max(0, Math.abs(p.y - q.y) - q.h / 2)) + dist(p, q) / 20;
        return Math.min(...[].concat(ok).filter(Boolean).map(d)) <= Math.min(...list.map(d)) + SLACK;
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
        list.forEach(([t, box, why]) => { const l = B.one(t, missing); if (l && f.length > 1 && f.some((p) => p.t === box) && !B.at(l, f.filter((p) => p.t === box), f)) B.issue("label", why, l); });
      },
      // Labels that belong to an arrow: [[label, from, to, reason, from2, to2], ...] (second pair optional).
      wireTags(list, missing) {
        list.forEach(([t, a, z, why, a2, z2]) => {
          const l = B.one(t, missing); if (!l) return;
          const mine = [], rest = [], is = (e, p, q) => p && q && ((e[0] === p && e[1] === q) || (e[0] === q && e[1] === p));
          const both = B.arrows().some((e) => e[0] === a && e[1] === z); // two arrows between the same boxes: the right one counts
          B.arrows().forEach((e) => ((both ? e[0] === a && e[1] === z : is(e, a, z)) || is(e, a2, z2) ? mine : rest).push(B.toWire(l, e[2])));
          if (mine.length && rest.length && Math.min(...mine) > Math.min(...rest) + SLACK) B.issue("label", why, l);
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
      if (p.def.note) return;
      if (flow && p.def.node) { area(p, 0, 60); area(p, 10, 1); } // keep a little distance from blocks
      else if (p.def.solid) { area(p, -1, 60); if (p.term.length > 2) { area(p, 0, 8); area(p, 10, 1); } }
      else if (p.def.text) return; // a moved label must not redraw the arrows
      else if (p.def.arrow) area(p, -1, flow ? 8 : 5);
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
    const badge = (x, y, n) => '<g class="dr-badge"><circle cx="' + x + '" cy="' + y + '" r="9.5"/>' + T(x, y + 4.5, n) + "</g>", late = [];
    const piece = (p) => {
      const bad = opt.bad && opt.bad[p.id], sel = opt.sel === p.id, hw = Math.max(p.w, 36), hh = Math.max(p.h, 30);
      return '<g data-p="' + p.id + '" class="dr-piece' + (p.def.g === "label" ? " dr-lbl" : "") + '"' + (opt.ro ? "" : ' tabindex="0" role="button" aria-label="' + p.def.name + '"') + ">" +
        '<rect x="' + (p.x - hw / 2) + '" y="' + (p.y - hh / 2) + '" width="' + hw + '" height="' + hh + '" rx="6" class="dr-hit' + (sel || (opt.from && opt.from.split(".")[0] === p.id) ? " is-sel" : "") + (bad ? " is-bad" : "") + '"/>' +
        '<g transform="translate(' + p.x + " " + p.y + ") rotate(" + p.r + ')">' + p.def.draw(p.r) + "</g>" +
        (bad ? badge(p.x + hw / 2 - 2, p.y - hh / 2 + 2, bad) : "") + "</g>";
    };
    b.P.filter((p) => p.def.back && !p.def.note).sort((x, y) => y.w * y.h - x.w * x.h).forEach((p) => out.push(piece(p)));
    // Wires of one net: a common colour (def.colors) and a dot wherever three branches meet.
    const net = def.flow || def.rays ? null : b.nets(), hue = {}, arms = {}, T1 = {};
    b.P.forEach((p) => p.term.forEach((t) => { T1[t.key] = t; }));
    if (net) Object.keys(T1).forEach((k) => { if (T1[k].col && !hue[net(T1[k])]) hue[net(T1[k])] = T1[k].col; }); // a signal has the colour of its source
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
      if (opt.bad && opt.bad[w.id]) { // number at the middle of the longest straight stretch
        let k = 1, far = 0;
        for (let i = 1; i < P0.length; i++) { const l = dist(P0[i - 1], P0[i]); if (l > far) { far = l; k = i; } }
        const flat = P0[k - 1].y === P0[k].y, aside = far < 60 ? 16 : 0; // beside a short arrow, so that it stays visible
        late.push(badge((P0[k - 1].x + P0[k].x) / 2 + (flat ? 0 : aside), (P0[k - 1].y + P0[k].y) / 2 - (flat ? aside : 0), opt.bad[w.id]));
      }
      out.push('<g data-w="' + w.id + '" class="dr-wire' + (def.rays ? " is-ray" : def.links ? " is-link" : "") + (opt.sel === w.id ? " is-sel" : "") + (opt.bad && opt.bad[w.id] ? " is-bad" : "") + '"><polyline points="' + pts + '" class="dr-whit"/><polyline points="' + pts + '" class="dr-line"' + (net && hue[net(T1[w.a])] ? ' style="stroke:' + hue[net(T1[w.a])] + (T1[w.a].wide && T1[w.b] && T1[w.b].wide ? ";stroke-width:5" : "") + '"' : def.flow || def.rays ? "" : ' style="stroke:' + TX + '"') + "/>" + head + "</g>");
    });
    b.P.filter((p) => !p.def.back && !p.def.note).forEach((p) => out.push(piece(p)));
    if (net) Object.keys(T1).forEach((k) => { const t = T1[k]; if (t.lead && hue[net(t)]) out.push('<g style="pointer-events:none">' + lead(t, hue[net(t)]) + "</g>"); });
    const own = {}; // a part's own lead counts as a branch
    b.P.forEach((p) => p.term.forEach((t) => { own[(net ? net(t) : "") + "|" + t.x + "|" + t.y] = 1; }));
    Object.keys(arms).forEach((k) => { const [n, x, y] = k.split("|"); if (Object.keys(arms[k]).length + (own[k] || 0) > 2) out.push('<circle cx="' + x + '" cy="' + y + '" r="3.5" style="fill:' + (hue[n] || TX) + '"/>'); });
    out.push(...late);
    if (def.extra) out.push(def.extra(b)); // drawing that depends on several parts, e.g. signal edges
    if (!def.flow) Object.keys(T0).forEach((k) => {
      const t = T0[k], c = 'cx="' + t.x + '" cy="' + t.y + '"';
      if (opt.wire) out.push("<circle " + c + ' r="7" data-t="' + k + '" class="dr-term' + (opt.from === k ? " is-from" : "") + '" tabindex="0" role="button" aria-label="kivezetés: ' + b.P.find((p) => p.id === t.piece).def.name + '"/>');
      else if (deg[k] > 1 && (def.rays || def.straight)) out.push("<circle " + c + ' r="3.5" style="fill:' + TX + '"/>');
      else if (!deg[k] && !opt.ro) out.push("<circle " + c + ' r="3" style="fill:var(--surface);stroke:' + TX + ';stroke-width:1.5"/>');
    });
    return out.join("");
  }

  const EDGE = 8, view = (d) => [-EDGE, -EDGE, d.w + 2 * EDGE, d.h + 2 * EDGE].join(" "); // a little air around the board

  // ---------- drawings prepared for use ----------
  // `notes: [["question", "id1 id2 ..."], ...]`: labels that are statements. They are answered in a list, not placed on the board.
  function prep(def) {
    if (def.ready) return def;
    const ids = {};
    (def.notes || []).forEach((n) => n[1].split(" ").forEach((id) => { ids[id] = 1; }));
    def.parts = def.parts.map((p) => (ids[p.id] ? Object.assign({}, p, { note: true, g: "note" }) : p));
    // `names: { id: "..." }`: spoken names for parts that share a builder; every part of a drawing needs its own.
    if (def.names) def.parts = def.parts.map((p) => (def.names[p.id] ? Object.assign({}, p, { name: def.names[p.id] }) : p));
    // The board is as high as the drawing needs (plus a row of space), so that everything on it can be large.
    const by = {}; def.parts.forEach((p) => { by[p.id] = p; });
    const low = Math.max(...def.solution.p.filter((q) => !by[q.t].note).map((q) => q.y + (q.r % 180 === 90 ? by[q.t].w : by[q.t].h) / 2));
    def.h = Math.min(def.h, Math.max(240, Math.ceil((low + 18) / 10) * 10));
    def.ready = true;
    return def;
  }
  // Grid position nearest to where the piece is, inside the board.
  function clamp(def, q) {
    const d = def.parts.find((p) => p.id === q.t), side = q.r % 180 === 90, w = (side ? d.h : d.w) / 2, h = (side ? d.w : d.h) / 2;
    const snap = (v) => Math.round(v / G) * G, c = (v, m, max) => (m * 2 > max ? snap(max / 2) : Math.max(Math.ceil(m / G) * G, Math.min(Math.floor((max - m) / G) * G, snap(v))));
    const raw = { x: q.x, y: q.y };
    q.x = c(q.x, w, def.w); q.y = c(q.y, h, def.h);
    return raw;
  }
  // Magnets: `mag: [[x, y, kind, axis], ...]` on parts. "+k" is drawn to "-k", a kind without sign to the same kind; axis "x"/"y" aligns that coordinate only.
  // A fifth value limits a magnet: a number is its reach across the axis, "once" means that it takes one partner only.
  // Topics also give magnets at wrong places, so that clicking in never tells the answer. Blocks of a flow chart line up with each other.
  // Returns the joints, for the hint on the board.
  function settle(def, q, state) {
    const raw = clamp(def, q), D = {}, out = [];
    def.parts.forEach((p) => { D[p.id] = p; });
    const LINE = [[0, 0, "nx", "x"], [0, 0, "ny", "y"]], mags = (p) => p.mag || (def.flow && p.node && !def.links ? LINE : []);
    if (!mags(D[q.t]).length) return out;
    const spots = (o, x, y) => mags(D[o.t]).map((m) => { const c = Math.cos(rad(o.r)), s = Math.sin(rad(o.r)); return { x: x + m[0] * c - m[1] * s, y: y + m[0] * s + m[1] * c, k: m[2], ax: m[3], lim: m[4] }; });
    const pull = (k) => (k[0] === "+" ? "-" + k.slice(1) : k[0] === "-" ? "+" + k.slice(1) : k);
    const best = {};
    const mine = spots(q, raw.x, raw.y), others = [].concat(...state.p.filter((o) => o !== q && o.id !== q.id).map((o) => spots(o, o.x, o.y)));
    others.forEach((n) => mine.forEach((m) => {
      if (n.k !== pull(m.k)) return;
      const lim = m.lim || n.lim;
      if (typeof lim === "number" && Math.abs((m.ax || n.ax) === "x" ? n.y - m.y : n.x - m.x) > lim) return;
      if (lim === "once" && others.some((o) => o !== n && o.k === m.k && Math.hypot(o.x - n.x, o.y - n.y) < 3)) return;
      const ax = m.ax || n.ax || "xy", dx = ax === "y" ? 0 : n.x - m.x, dy = ax === "x" ? 0 : n.y - m.y, d = Math.hypot(dx, dy);
      if (d < (m.k === "nx" || m.k === "ny" ? 11 : 23) && (!best[ax] || d < best[ax].d)) best[ax] = { d, dx, dy, x: n.x, y: n.y };
    }));
    if (best.xy) { q.x = raw.x + best.xy.dx; q.y = raw.y + best.xy.dy; return [best.xy]; }
    if (best.x) { q.x = raw.x + best.x.dx; out.push({ x: best.x.x }); }
    if (best.y) { q.y = raw.y + best.y.dy; out.push({ y: best.y.y }); }
    return out;
  }

  // ---------- storage: finished drawings are kept by the Tracker (and exported with it), unfinished work stays on this device ----------
  const WORK = "nikiot.drawwork";
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch (e) { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
  // Records of the first version ("02/fotocella": 1 or a day number) move into the Tracker once.
  (function () {
    const old = read("nikiot.draw");
    Object.keys(old).forEach((k) => { const [t, id] = k.split("/"); if (id) Tracker.recordDrawing(t, id, old[k] > 1 ? old[k] * 864e5 : Date.now()); });
    try { localStorage.removeItem("nikiot.draw"); } catch (e) { /* storage blocked */ }
  })();
  const PAUSE = [2, 5, 12, 30]; // days until a finished drawing is offered again: longer after every success
  function stateOf(topicId, d) {
    const r = ((Tracker.getSummary().perTopic[topicId] || {}).drawings || {})[d.id];
    if (r) return Date.now() - r.t > (PAUSE[Math.min(r.n, PAUSE.length) - 1] - 0.5) * 864e5 ? "again" : "done";
    return read(WORK)[topicId + "/" + d.id] ? "open" : "new";
  }
  // Unfinished work is checked before use: unknown parts, bad numbers and loose wires are dropped.
  function load(id, def) {
    const v = read(WORK)[id], W = { s: { p: [], w: [] }, hist: [], redo: [], tries: 0, seen: false, n: 0 };
    if (!v || !v.s || !Array.isArray(v.s.p) || !Array.isArray(v.s.w)) return W;
    const ok = {};
    W.s.p = v.s.p.filter((q) => q && typeof q.id === "string" && /^p\d+$/.test(q.id) && !ok[q.id] && def.parts.some((p) => p.id === q.t) && isFinite(q.x) && isFinite(q.y) && isFinite(q.r)).map((q) => { ok[q.id] = 1; return { id: q.id, t: q.t, x: +q.x, y: Math.min(+q.y, def.h), r: +q.r }; });
    const keys = {};
    Board(def, W.s).P.forEach((p) => { keys[p.id + ".*"] = p.def.node; p.term.forEach((t) => { keys[t.key] = true; }); });
    W.s.w = v.s.w.filter((w) => w && /^w\d+$/.test(w.id) && keys[w.a] && keys[w.b]).map((w) => ({ id: w.id, a: w.a, b: w.b }));
    W.tries = +v.tries || 0; W.seen = !!v.seen;
    W.n = Math.max(0, ...W.s.p.concat(W.s.w).map((q) => +q.id.slice(1)));
    return W;
  }

  // ---------- texts and icons ----------
  const KIND = { missing: "hiányzó elem", extra: "fölösleges elem", wrong: "rossz elem", place: "rossz helyen lévő elem", dir: "rossz irány", edge: "hiányzó nyíl", xedge: "fölösleges nyíl", pol: "fordított polaritás", wire: "bekötési hiba", label: "rossz helyen lévő felirat", order: "sorrendi hiba", note: "rossz vagy hiányzó válasz" };
  const ICON = {
    close: "M6 6l12 12M18 6L6 18", prev: "M15 5l-7 7 7 7", next: "M9 5l7 7-7 7", rot: "M19 12a7 7 0 1 1-2.500-5.400M19 3v4.500h-4.500", del: "M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7M10.500 10.500v5.500M13.500 10.500v5.500",
    undo: "M8 5L4 9l4 4M4.500 9H14a5.500 5.500 0 0 1 0 11h-3", redo: "M16 5l4 4-4 4M19.500 9H10a5.500 5.500 0 0 0 0 11h3", wire: "M5 18h7V6h7M15.500 2.500L19 6l-3.500 3.500", line: "M5 18h7V6h7", check: "M5 12.500l4.500 4.500L19 7.500", open: "M4 20l4.500-1L19 8.500 15.500 5 5 15.500z", again: "M19 12a7 7 0 1 1-2.500-5.400M19 3v4.500h-4.500",
  };
  const icon = (n) => svg("svg", { viewBox: "0 0 24 24", class: "dr-ico", "aria-hidden": "true" }, '<path d="' + ICON[n] + '"/>');

  // ---------- lists of drawings ----------
  // An entry is { topicId, def, topic }; `topic` is shown on the card when drawings of several topics are mixed.
  const STATE = { "new": "Még nem kezdted el", open: "Folyamatban", done: "Kész", again: "Kész, ideje ismételni" };
  function card(entries, i, after) {
    const { topicId, def: d, topic } = entries[i], s = stateOf(topicId, d);
    const b = el("button", { type: "button", class: "dr-card is-" + s, onclick: () => { Tracker.activity(); workspace(entries, i, after); } }), pic = el("span", { class: "dr-pic" });
    if (s === "done") pic.append(svg("svg", { viewBox: view(d), class: "dr-board", "aria-hidden": "true" }, paint(d, d.solution, { ro: true })));
    else pic.append(icon(s === "again" ? "again" : "open"));
    b.append(pic, el("span", { class: "dr-name" }, el("strong", { text: d.title }), el("span", { text: (topic ? topic + " · " : "") + (topic && s === "new" ? "Új" : STATE[s]) })), icon("next"));
    return b;
  }
  function mount(root, topicId, defs) {
    const list = el("div", { class: "dr-cards" }), head = el("p", { class: "hint" }), entries = defs.map((d) => ({ topicId, def: prep(d) }));
    root.replaceChildren(head, list);
    function draw(at) {
      const st = defs.map((d) => stateOf(topicId, d)), done = st.filter((s) => s === "done" || s === "again").length, tab = document.getElementById("tab-draw");
      head.textContent = done === defs.length ? (st.includes("again") ? "Van rajz, amelyet ideje újra lerajzolni." : "Minden rajz kész. Szólok, ha valamelyiket ideje ismételni.") : "Rakd össze az ábrákat fejből, mintha a vizsgán rajzolnád! Fölösleges elemek is vannak." + (done ? " Kész: " + done + " / " + defs.length + "." : "");
      if (tab) tab.textContent = "Rajz (" + (done ? done + "/" : "") + defs.length + ")";
      list.replaceChildren(...entries.map((e, i) => card(entries, i, draw)));
      if (at !== undefined && list.children[at]) list.children[at].focus();
    }
    draw();
  }
  // Practice across topics: what is due comes first, finished ones are folded away.
  function mountAll(root, entries) {
    entries.forEach((e) => prep(e.def));
    let all = false;
    function draw() {
      const by = { again: [], open: [], "new": [], done: [] };
      entries.forEach((e) => by[stateOf(e.topicId, e.def)].push(e));
      const order = [].concat(by.again, by.open, by["new"], by.done), at = (e) => order.indexOf(e), pool = by.again.length ? by.again : by["new"].length ? by["new"] : order;
      const cards = (l) => el("div", { class: "dr-cards" }, ...l.map((e) => card(order, at(e), draw)));
      const part = (name, l) => (l.length ? [el("h3", { text: name + " (" + l.length + ")" }), cards(l)] : []);
      const few = all || by["new"].length <= 8 ? by["new"] : by["new"].slice(0, 6), out = [];
      if (order.length) out.push(btn("Véletlen rajz", "again", () => workspace(order, at(pool[Math.floor(Math.random() * pool.length)]), draw), "dr-prime dr-random", "Véletlen rajz"));
      out.push(...part("Ideje ismételni", by.again), ...part("Folyamatban", by.open));
      if (by["new"].length) out.push(el("h3", { text: "Új (" + by["new"].length + ")" }), cards(few));
      if (few.length < by["new"].length) out.push(btn("Mind a " + by["new"].length + " új rajz", "", () => { all = true; draw(); }, "dr-second dr-more", "Mind a " + by["new"].length + " új rajz"));
      if (by.done.length) out.push(el("details", { class: "dr-done" }, el("summary", { text: "Kész (" + by.done.length + ")" }), cards(by.done)));
      root.replaceChildren(...out);
    }
    draw();
  }

  // ---------- full-screen workspace ----------
  const btn = (label, ic, on, cls, text) => { const b = el("button", { type: "button", class: "dr-btn " + (cls || ""), "aria-label": label, title: label, onclick: () => { Tracker.activity(); on(); } }); if (ic) b.append(icon(ic)); if (text) b.append(el("span", { text })); return b; };
  function workspace(entries, index, onClose) {
    let topicId, def, id, W, sel, hand, wire, from, bad, showSol, drag, guide, group, sheetMode;
    const outside = [...document.body.children];
    const title = el("h2", { class: "dr-title", id: "dr-title" }), count = el("span", { class: "dr-count" });
    const bPrev = btn("Előző rajz", "prev", () => go(index - 1)), bNext = btn("Következő rajz", "next", () => go(index + 1));
    const bClose = btn("Bezárás", "close", () => close());
    const stage = el("div", { class: "dr-stage" }), hold = el("div", { class: "dr-hold" }), status = el("p", { class: "dr-status", role: "status" });
    const bWire = btn("", "wire", () => { wire = !wire; from = null; hand = null; sel = null; draw(); }, "dr-wide-btn");
    const bRot = btn("Forgatás", "rot", () => rotate()), bDel = btn("Kijelölt elem törlése", "del", () => remove());
    const bUndo = btn("Visszavonás", "undo", () => step(W.hist, W.redo)), bRedo = btn("Újra", "redo", () => step(W.redo, W.hist));
    const tools = el("div", { class: "dr-toolbar", role: "toolbar", "aria-label": "Rajzeszközök" }, bWire, bRot, bDel, el("span", { class: "dr-gap" }), bUndo, bRedo);
    const task = el("div", { class: "dr-taskbox" }), tray = el("div", { class: "dr-tray" }), sheet = el("div", { class: "dr-sheet", role: "region", "aria-live": "polite", tabindex: "-1" });
    const bTask = btn("Feladat megnyitása", "", () => openTask(), "dr-second dr-only-phone", "Feladat"), bCheck = btn("Ellenőrzés", "", () => check(), "dr-prime", "Ellenőrzés");
    const foot = el("div", { class: "dr-foot" }, bTask, bCheck);
    const ws = el("div", { class: "dr-ws", role: "dialog", "aria-modal": "true", "aria-labelledby": "dr-title" },
      el("div", { class: "dr-top" }, bClose, el("div", { class: "dr-head-txt" }, title, count), bPrev, bNext),
      el("div", { class: "dr-body" }, el("div", { class: "dr-left" }, stage, tools), el("div", { class: "dr-side" }, task, tray, foot, sheet)));
    stage.append(hold, status);
    let board, chips, noteBtns, tabs;
    const phone = () => getComputedStyle(task).display === "none"; // no room for the task beside the board

    // ----- open, close, switch -----
    function openWs() {
      document.body.append(ws);
      outside.forEach((n) => { if (n !== ws) n.inert = true; });
      document.documentElement.classList.add("dr-lock");
      try { history.pushState({ dr: 1 }, ""); } catch (e) { /* not allowed on some local files */ }
      window.addEventListener("popstate", shut);
      document.addEventListener("keydown", keys);
      size.observe(stage);
      start(index);
      bClose.focus({ preventScroll: true });
    }
    let shutDone = false;
    function shut() {
      if (shutDone) return;
      shutDone = true;
      keep(); size.disconnect(); ws.remove();
      outside.forEach((n) => { n.inert = false; });
      document.documentElement.classList.remove("dr-lock");
      window.removeEventListener("popstate", shut); document.removeEventListener("keydown", keys);
      onClose(index);
    }
    function close() { if (history.state && history.state.dr) history.back(); else shut(); setTimeout(shut, 120); }
    function go(i) { if (i < 0 || i >= entries.length) return; keep(); start(i); }
    function keys(e) {
      if (e.key === "Escape") { e.preventDefault(); if (hand || wire) { hand = null; wire = false; from = null; draw(); } else if (sheetMode && sheetMode !== "sol") hideSheet(); else close(); return; }
      if ((e.ctrlKey || e.metaKey) && !showSol && (e.key === "z" || e.key === "Z")) { e.preventDefault(); if (e.shiftKey) step(W.redo, W.hist); else step(W.hist, W.redo); }
      else if ((e.ctrlKey || e.metaKey) && e.key === "y" && !showSol) { e.preventDefault(); step(W.redo, W.hist); }
    }
    const fit = () => { if (!board) return; const r = stage.getBoundingClientRect(), w = def.w + 2 * EDGE, h = def.h + 2 * EDGE, k = Math.min((r.width - 2) / w, (r.height - 2) / h, 2.4); hold.style.width = Math.floor(w * k) + "px"; hold.style.height = Math.floor(h * k) + "px"; };
    const size = new ResizeObserver(fit);
    // Unfinished work survives leaving the page.
    let timer = 0;
    function keep() {
      clearTimeout(timer); timer = 0;
      if (!def) return;
      const m = read(WORK);
      if (!W.fin && (W.s.p.length || W.tries)) m[id] = { s: W.s, tries: W.tries, seen: W.seen }; else delete m[id];
      write(WORK, m);
    }
    const later = () => { if (!timer) timer = setTimeout(keep, 400); };

    function start(i) {
      index = i; topicId = entries[i].topicId; def = prep(entries[i].def); id = topicId + "/" + def.id; W = load(id, def);
      sel = hand = from = bad = drag = guide = null; wire = showSol = false; sheetMode = ""; group = "";
      title.textContent = def.title; count.textContent = entries.length > 1 ? (i + 1) + " / " + entries.length : "";
      bPrev.disabled = i === 0; bNext.disabled = i === entries.length - 1; bPrev.hidden = bNext.hidden = entries.length < 2;
      const name = def.rays ? "Sugár" : def.links ? "Tag" : def.flow ? "Nyíl" : "Vezeték";
      bWire.replaceChildren(icon(def.flow && !def.links ? "wire" : "line"), el("span", { text: name })); bWire.setAttribute("aria-label", name + " húzása"); bWire.title = name + " húzása"; bWire.hidden = !def.wires;
      bRot.hidden = !def.parts.some((p) => p.rots.length > 1);
      ws.classList.toggle("is-tall", def.h > 330);
      board = svg("svg", { viewBox: view(def), class: "dr-board", role: "application", "aria-label": "Rajzlap: " + def.title });
      hold.replaceChildren(board); listen();
      task.replaceChildren(el("h3", { text: "Feladat" }), brief(), btn("Újrakezdés üres lapról", "", () => { clear(); }, "dr-text", "Üres lap"));
      palette(); hideSheet(); draw(); fit();
      if (phone()) openTask();
    }
    function clear() { if (W.s.p.length) save(); W.s = { p: [], w: [] }; W.seen = false; W.tries = 0; sel = null; bad = null; showSol = false; hideSheet(); draw(); }

    // The task sentence by sentence: one thing to do in each line.
    function brief() {
      const S = def.task.match(/[^.!?]+(?:[.!?](?![\s)]|$)[^.!?]*)*[.!?]\)?(?=\s|$)/g) || [def.task];
      return el("ul", { class: "dr-brief" }, ...S.map((t) => el("li", { text: t.trim() })), def.notes ? el("li", { text: "Válaszolj a kérdésekre is!" }) : null);
    }

    // ----- palette -----
    function palette() {
      chips = {}; noteBtns = {}; tabs = {};
      const bar = el("div", { class: "dr-tabs", role: "group", "aria-label": "Elemcsoportok" }), boxes = {};
      const show = (g) => { group = g; Object.keys(boxes).forEach((k) => { boxes[k].hidden = k !== g; tabs[k].setAttribute("aria-pressed", String(k === g)); }); if (g !== "note") requestAnimationFrame(() => boxes[g].dispatchEvent(new Event("scroll"))); ws.classList.toggle("is-notes", g === "note"); if (g === "note") { hand = null; wire = false; from = null; } };
      tray.replaceChildren(bar);
      [["part", "Elemek"], ["arrow", "Nyilak"], ["label", "Feliratok"], ["note", "Kérdések"]].forEach(([g, name]) => {
        const all = def.parts.filter((p) => p.g === g);
        if (!all.length) return;
        const scroll = (e) => e.target.classList.toggle("is-end", e.target.scrollLeft + e.target.clientWidth > e.target.scrollWidth - 12);
        tabs[g] = el("button", { type: "button", onclick: () => { show(g); draw(); } }, el("span", { text: name }));
        bar.append(tabs[g]);
        tray.append(boxes[g] = g === "note" ? questions() : el("div", { class: "dr-chips dr-" + g, onscroll: scroll }, ...shuffle(all).map(chip)));
      });
      bar.hidden = Object.keys(boxes).length < 2;
      show(Object.keys(boxes)[0]);
    }
    function chip(p) {
      const c = el("button", { type: "button", class: "dr-chip", "data-part": p.id, "aria-label": p.name, "aria-pressed": "false" });
      // Optional: `vw` = thumbnail width in board units, `icon` = [viewBox, drawing] without the text, `big` = tall thumbnail.
      const pad = 5, vw = p.vw || p.w, vb = p.icon ? [p.icon[0]] : [-(vw / 2) - pad, -(p.h / 2) - pad, vw + 2 * pad, p.h + 2 * pad];
      if (p.text) { if (p.g === "part") c.classList.add("dr-word"); c.append(el("span", { text: p.name.replace(/^(felirat|határ): /, "") })); }
      else if (p.words) { c.classList.add("dr-word"); c.append(el("span", { text: p.words })); }
      else if (p.arrow) c.append(el("span", { text: "→ " + p.name.replace(/^(nyíl|vonal): /, "") }));
      else {
        const B = vb.join(" ").split(" ").map(Number), tall = p.big || (p.h > 60 && !p.icon), k = Math.min((tall ? 92 : 40) / B[3], (B[2] > 220 ? 210 : B[2] > 125 ? 150 : 84) / B[2]);
        if (tall) c.classList.add("dr-tall");
        c.append(svg("svg", { viewBox: vb.join(" "), "aria-hidden": "true", width: Math.round(B[2] * k), height: Math.round(B[3] * k) }, p.icon ? p.icon[1] : p.draw(0)));
        if (p.cap) c.append(el("span", { text: p.cap }));
      }
      c.addEventListener("click", (e) => {
        Tracker.activity();
        wire = false; from = null; sel = null;
        if (e.detail === 0) { place(p, free()); return; } // keyboard: put it on a free spot
        hand = hand === p ? null : p;
        draw();
      });
      // Mouse and pen: drag straight from the palette onto the board.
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
    }
    function questions() {
      return el("div", { class: "dr-notes" }, ...def.notes.map(([q, ids]) => {
        const all = ids.split(" ").map((x) => def.parts.find((p) => p.id === x)).filter(Boolean);
        return el("fieldset", null, el("legend", { text: q }), ...shuffle(all).map((p) => {
          const b = el("button", { type: "button", class: "dr-ans", "aria-pressed": "false", onclick: () => {
            Tracker.activity();
            const on = W.s.p.some((x) => x.t === p.id);
            save(); bad = null;
            W.s.p = W.s.p.filter((x) => !all.some((a) => a.id === x.t));
            if (!on) W.s.p.push({ id: "p" + (++W.n), t: p.id, x: 0, y: 0, r: 0 });
            draw();
          } }, el("span", { class: "dr-dot" }), el("span", { text: p.name.replace(/^felirat: /, "") }));
          noteBtns[p.id] = b;
          return b;
        }));
      }));
    }

    // ----- editing -----
    const defOf = (q) => def.parts.find((p) => p.id === q.t);
    const save = (snap) => { W.hist.push(snap || JSON.stringify(W.s)); if (W.hist.length > 80) W.hist.shift(); W.redo.length = 0; W.fin = false; };
    function step(a, b) { if (!a.length) return; b.push(JSON.stringify(W.s)); W.s = JSON.parse(a.pop()); sel = null; from = null; bad = null; guide = null; hideSheet(); draw(); }
    function pt(e) { const m = board.getScreenCTM().inverse(); return { x: e.clientX * m.a + m.e, y: e.clientY * m.d + m.f }; }
    const onBoard = () => W.s.p.filter((q) => !defOf(q).note);
    function free() {
      for (let y = 30; y < def.h; y += 40) for (let x = 50; x < def.w; x += 60) if (!onBoard().some((q) => Math.abs(q.x - x) < 50 && Math.abs(q.y - y) < 36)) return { x, y };
      return { x: def.w / 2, y: def.h / 2 };
    }
    function place(p, at) {
      save(); bad = null;
      const q = { id: "p" + (++W.n), t: p.id, x: at.x, y: at.y, r: p.r0 || 0 };
      settle(def, q, W.s); W.s.p.push(q); sel = q.id; hand = null; hideSheet(); draw();
    }
    const cur0 = (k) => W.s.p.find((q) => q.id === k), cur = () => cur0(sel);
    function rotate() {
      const q = cur();
      if (!q) return;
      const R = defOf(q).rots;
      if (R.length < 2) return;
      save(); bad = null; q.r = R[(R.indexOf(q.r) + 1) % R.length]; settle(def, q, W.s); draw();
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
      const P = Board(def, W.s).P.filter((q) => !q.def.note);
      if (def.flow) { // the whole block is the target
        P.forEach((q) => { const d = Math.max(Math.abs(p.x - q.x) - q.w / 2, Math.abs(p.y - q.y) - q.h / 2); if (q.def.node && d < Math.min(bd, 10)) { bd = d; best = q.id + ".*"; } });
        return best;
      }
      P.forEach((q) => q.term.forEach((t) => { const d = dist(p, t); if (d < bd) { bd = d; best = t.key; } }));
      return best;
    }

    // Pointer: tap places / selects, dragging a piece moves it, in wire mode terminals are joined.
    // Browsers move a tap to the nearest focusable element; the exact finger position decides here.
    const under = (e, s) => {
      const q = (e.touches && e.touches[0]) || e;
      // On touch screens CSS makes the board itself the target of every touch: a redraw removes the piece under the finger,
      // and with its target gone the browser swallowed the next tap on a button. is-probe lets us look at the pieces.
      board.classList.add("is-probe");
      const t = (q.clientX || q.clientY) && !e.key ? document.elementFromPoint(q.clientX, q.clientY) : e.target;
      board.classList.remove("is-probe");
      return t && t.closest && board.contains(t) ? t.closest(s) : null;
    };
    const hitP = (e) => { const g = under(e, "[data-p]"); return g ? g.getAttribute("data-p") : null; };
    const refocus = (s) => { const x = board.querySelector(s); if (x) x.focus({ preventScroll: true }); };
    function listen() {
      board.addEventListener("touchstart", (e) => { if (!showSol) e.preventDefault(); }, { passive: false });
      board.addEventListener("pointerdown", (e) => {
        if (showSol || (e.button && e.pointerType === "mouse") || drag) return;
        Tracker.activity();
        if (sheetMode === "task") hideSheet();
        const p = pt(e);
        drag = { x: e.clientX, y: e.clientY, p, moved: false };
        try { board.setPointerCapture(e.pointerId); } catch (x) { /* synthetic event */ }
        if (wire) { drag.term = termAt(p, 26); drag.at = p; return; }
        if (hand) { drag.ghost = p; draw(); return; }
        const k = hitP(e);
        if (k) {
          const q = cur0(k);
          sel = k; drag.q = q; drag.dx = q.x - p.x; drag.dy = q.y - p.y; drag.before = JSON.stringify(W.s);
          draw();
        }
      });
      // At most one redraw per frame, however fast the screen reports the finger.
      let frame = 0, last = null;
      const flush = () => { if (frame) cancelAnimationFrame(frame); frame = 0; if (last) { const e = last; last = null; move(e); } };
      board.addEventListener("pointermove", (e) => { if (!drag) return; last = e; if (!frame) frame = requestAnimationFrame(flush); });
      const move = (e) => {
        if (!drag) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
        drag.moved = true;
        const p = pt(e);
        if (drag.term) { drag.at = p; draw(); return; }
        if (drag.ghost) { drag.ghost = p; draw(); return; }
        if (!drag.q) return;
        const ox = drag.q.x, oy = drag.q.y;
        drag.q.x = p.x + drag.dx; drag.q.y = p.y + drag.dy; guide = settle(def, drag.q, W.s);
        if (ox !== drag.q.x || oy !== drag.q.y) { bad = null; draw(); }
      };
      const up = (e) => {
        flush();
        const d = drag;
        drag = null; guide = null;
        if (!d) return;
        const p = pt(e);
        if (wire) {
          if (d.term && d.moved) { const t = termAt(p, 26); if (t && t !== d.term) { from = d.term; connect(t); } else draw(); return; }
          if (d.term) { connect(d.term); return; }
          from = null; draw(); return;
        }
        if (hand) { if (p.x > 0 && p.y > 0 && p.x < def.w && p.y < def.h) place(hand, p); else draw(); return; }
        if (d.q) { if (d.moved && d.before !== JSON.stringify(W.s)) save(d.before); draw(); return; }
        const w = under(e, "[data-w]");
        sel = w ? w.getAttribute("data-w") : null; from = null;
        draw();
      };
      board.addEventListener("pointerup", up);
      board.addEventListener("pointercancel", () => { last = null; if (drag && drag.q && drag.moved) { W.s = JSON.parse(drag.before); } drag = null; guide = null; draw(); });
      board.addEventListener("keydown", (e) => {
        const t = e.target.getAttribute("data-t"), k = hitP(e);
        if (showSol) return;
        if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); connect(t); refocus('[data-t="' + t + '"]'); return; }
        if (k && wire && def.flow && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); if (defOf(cur0(k)).node) connect(k + ".*"); refocus('[data-p="' + k + '"]'); return; }
        if (!k) return;
        const mv = { ArrowLeft: [-G, 0], ArrowRight: [G, 0], ArrowUp: [0, -G], ArrowDown: [0, G] }[e.key];
        sel = k;
        if (mv) { e.preventDefault(); save(); bad = null; const q = cur(); q.x += mv[0]; q.y += mv[1]; clamp(def, q); draw(); }
        else if (e.key === "r" || e.key === "R") rotate();
        else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); remove(); return; }
        else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); draw(); }
        else return;
        refocus('[data-p="' + k + '"]');
      });
    }

    // ----- sheet: task, result, mistakes, solution -----
    function openSheet(mode, cls, nodes, acts) {
      sheetMode = mode; sheet.className = "dr-sheet is-open " + cls;
      sheet.replaceChildren(el("div", { class: "dr-sheet-in" }, ...nodes), el("div", { class: "dr-acts" }, ...acts.filter(Boolean)));
      ws.classList.add("has-sheet"); status.hidden = true; fit();
      const f = sheet.querySelector(".dr-prime"); if (f) f.focus({ preventScroll: true });
    }
    function hideSheet() { sheetMode = ""; sheet.className = "dr-sheet"; sheet.replaceChildren(); ws.classList.remove("has-sheet"); fit(); }
    const fix = (text) => btn(text, "", () => { hideSheet(); draw(); }, "dr-prime", text);
    const bSol = () => btn("Megoldás megnézése", "", solution, "dr-second", "Megoldás");
    function openTask() {
      openSheet("task", "", [el("h3", { text: "Feladat" }), brief()], [onBoard().length || W.tries ? btn("Újrakezdés üres lapról", "", clear, "dr-second", "Üres lap") : null, fix(onBoard().length ? "Folytatom" : "Kezdem")]);
    }
    function check() {
      hand = null; wire = false; from = null; sel = null; bad = null; showSol = false;
      if (!W.s.p.length) { openSheet("result", "", [el("h3", { text: "Üres a lap" }), el("p", { text: "Tegyél rá legalább egy elemet!" })], [fix("Rendben")]); draw(); return; }
      const iss = issues();
      W.tries++;
      if (!iss.length) {
        const again = W.seen;
        if (!again) Tracker.recordDrawing(topicId, def.id);
        const last = index === entries.length - 1;
        openSheet("result", "is-good", [el("h3", { class: "dr-win" }, icon("check"), "Hibátlan rajz"), again ? el("p", { text: "A megoldást már láttad, ezért rajzold le még egyszer üres lapról, akkor számít késznek." }) : null, el("p", { class: "dr-say", text: "Most mondd el hozzá hangosan:" }), el("ul", null, ...def.say.map((s) => el("li", { text: s })))].filter(Boolean),
          [btn("Újra üres lapról", "", clear, again ? "dr-prime" : "dr-second", "Üres lapról újra"), again ? null : last ? btn("Bezárás", "", close, "dr-prime", "Kész") : btn("Következő rajz", "", () => go(index + 1), "dr-prime", "Következő rajz")]);
        W.fin = !again;
      } else {
        const n = {};
        iss.forEach((i) => { n[i.kind] = (n[i.kind] || 0) + 1; });
        openSheet("result", "is-bad", [el("h3", { text: iss.length + " hiba van a rajzon" }), el("ul", { class: "dr-kinds" }, ...Object.keys(n).map((k) => el("li", null, el("b", { text: String(n[k]) }), " " + (def.links ? KIND[k].replace("nyíl", "tag") : KIND[k])))),
          el("p", { text: W.tries < 2 ? "Keresd meg és javítsd! A második próba után megmutatom, hol vannak." : "Ha elakadtál, megnézheted a hibák helyét vagy a megoldást." })],
          [W.tries < 2 ? null : bSol(), W.tries < 2 ? null : btn("Hibák helye", "", spots, "dr-second", "Hibák helye"), fix("Javítom")]);
      }
      draw();
    }
    // Mistakes as the learner sees them: an unanswered question is named by its question, a wrong answer is a mistake of its own kind.
    function issues() {
      const answered = (ids) => W.s.p.some((q) => ids.split(" ").includes(q.t)), open = (def.notes || []).filter((n) => !answered(n[1])), note = {};
      W.s.p.forEach((q) => { if (defOf(q).note) note[q.id] = 1; });
      // Graded with the open questions filled in, so that only real mistakes of the drawing are left.
      const fill = def.solution.p.filter((q) => open.some((n) => n[1].split(" ").includes(q.t))).map((q, k) => Object.assign({}, q, { id: "fill" + k }));
      return grade(def, { p: W.s.p.concat(fill), w: W.s.w }).map((i) => { const k = i.ids.find((x) => note[x]), n = k && def.notes.find((x) => x[1].split(" ").includes(cur0(k).t)); return n ? Object.assign({}, i, { kind: "note", text: n[0] + " " + i.text }) : i; })
        .concat(open.map((n) => ({ kind: "note", text: "Nincs válasz erre: " + n[0], ids: [] })));
    }
    function spots() {
      const iss = issues();
      showSol = false; sel = null; hand = null; wire = false; bad = {};
      const rows = []; // the same sentence is listed once
      iss.forEach((i) => { let r = rows.find((x) => x.text === i.text); if (!r) rows.push(r = { text: i.text, n: 0, ids: [] }); r.n++; r.ids.push(...i.ids); });
      rows.forEach((r, k) => r.ids.forEach((x) => { if (!bad[x]) bad[x] = String(k + 1); }));
      openSheet("spots", "is-bad", [el("h3", { text: "A hibák" }), el("ol", null, ...rows.map((r) => el("li", null, el("span", { text: r.text + (r.n > 1 ? " (" + r.n + "×)" : "") }))))], [bSol(), fix("Javítom")]);
      draw();
    }
    function solution() {
      showSol = true; W.seen = true; sel = null; hand = null; wire = false; bad = null;
      const right = def.solution.p.map((q) => def.parts.find((p) => p.id === q.t)).filter((p) => p.note).map((p) => p.name.replace(/^felirat: /, ""));
      openSheet("sol", "", [el("h3", { text: "Egy jó megoldás" }), el("p", { text: "Más elrendezés is helyes lehet." }), right.length ? el("ul", null, ...right.map((t) => el("li", { text: t }))) : null].filter(Boolean),
        [btn("Vissza a rajzomhoz", "", () => { showSol = false; hideSheet(); draw(); }, "dr-second", "Vissza a rajzomhoz"), btn("Üres lapról újra", "", clear, "dr-prime", "Üres lapról")]);
      draw();
    }

    // ----- paint everything -----
    function draw() {
      const s = showSol ? def.solution : W.s;
      const active = document.activeElement && board.contains(document.activeElement) ? document.activeElement.getAttribute("data-p") : null;
      let extra = "";
      (guide || []).forEach((g) => { extra += g.x !== undefined && g.y !== undefined ? '<circle cx="' + g.x + '" cy="' + g.y + '" r="7" class="dr-guide"/>' : g.x !== undefined ? '<path d="M' + g.x + " 0V" + def.h + '" class="dr-guide"/>' : '<path d="M0 ' + g.y + "H" + def.w + '" class="dr-guide"/>'; });
      if (drag && drag.ghost && hand) { const q = { id: "ghost", t: hand.id, x: drag.ghost.x, y: drag.ghost.y, r: hand.r0 || 0 }; settle(def, q, W.s); extra += '<g class="dr-ghost" transform="translate(' + q.x + " " + q.y + ") rotate(" + q.r + ')">' + hand.draw(q.r) + "</g>"; }
      if (drag && drag.term && drag.moved) { const q = Board(def, W.s), a = def.flow ? q.P.find((p) => p.id + ".*" === drag.term) : [].concat(...q.P.map((p) => p.term)).find((t) => t.key === drag.term); if (a) extra += L(a.x + "," + a.y + " " + drag.at.x + "," + drag.at.y, "var(--accent)", 2, "stroke-dasharray:5 5;"); }
      board.innerHTML = '<path d="' + grid(def) + '" class="dr-dots"/>' + paint(def, s, showSol ? { ro: true } : { sel, wire, from, bad }) + extra;
      if (active) refocus('[data-p="' + active + '"]');
      board.classList.toggle("is-hand", !!hand); board.classList.toggle("is-wire", !!wire); board.classList.toggle("is-sol", !!showSol);
      const q = cur(), wsel = W.s.w.some((w) => w.id === sel);
      Object.keys(chips).forEach((k) => { chips[k].setAttribute("aria-pressed", String(!!hand && hand.id === k)); chips[k].disabled = showSol; });
      Object.keys(noteBtns).forEach((k) => { const a = s.p.find((x) => x.t === k), n = a && bad && bad[a.id]; noteBtns[k].setAttribute("aria-pressed", String(!!a)); noteBtns[k].classList.toggle("is-bad", !!n); noteBtns[k].disabled = showSol; });
      if (tabs.note) { const n = def.notes.filter((x) => x[1].split(" ").some((k) => W.s.p.some((p) => p.t === k))).length; tabs.note.replaceChildren(el("span", { text: "Kérdések" }), el("small", { text: n + "/" + def.notes.length })); }
      bWire.setAttribute("aria-pressed", String(!!wire)); bWire.disabled = showSol;
      bRot.disabled = showSol || !q || defOf(q).rots.length < 2;
      bDel.disabled = showSol || !(q || wsel);
      bUndo.disabled = showSol || !W.hist.length; bRedo.disabled = showSol || !W.redo.length;
      bCheck.disabled = showSol;
      const say = showSol || sheetMode ? "" : hand ? "Koppints a lapra, ahová teszed"
        : wire && def.links ? (from ? "Mihez kapcsolódik?" : "Koppints arra, ahonnan a tag indul")
        : wire && def.flow ? (from ? "Hová érkezik a nyíl?" : "Koppints arra, ahonnan a nyíl indul")
        : wire ? (from ? "Koppints a másik karikára" : "Koppints arra a karikára, ahonnan indul")
        : !onBoard().length ? "Válassz egy elemet, aztán koppints ide" : "";
      status.textContent = say; status.hidden = !say;
      later();
    }
    openWs();
  }
  function grid(def) { let d = ""; for (let x = 20; x < def.w; x += 20) for (let y = 20; y < def.h; y += 20) d += "M" + x + " " + y + "h.01"; return d; }

  window.StudyDraw = { mount, mountAll, view, grade: (d, st) => grade(prep(d), st), settle, prep, preview: (d) => paint(prep(d), d.solution, { ro: true }), PARTS, L, T, HEAD, lead, up, along, label, arrow, block, node, named, two };
})();

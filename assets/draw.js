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
        term: (d.term || []).map((t) => Object.assign(at(t.x, t.y), { key: q.id + "." + t.id, id: t.id, piece: q.id, dx: Math.round(t.dx * c - t.dy * s), dy: Math.round(t.dx * s + t.dy * c) })) };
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
      near: (p, list) => list.slice().sort((a, b) => dist(p, a) - dist(p, b))[0] || null,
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
      wired: (p) => p.term.some((t) => state.w.some((w) => w.a === t.key || w.b === t.key)),
      dist,
    };
    return B;
  }
  const grade = (def, state) => { const b = Board(def, state); def.check(b); return b.issues; };

  // ---------- wire routing: shortest path on the grid, avoiding parts and other wires ----------
  function route(b, def, a, z, used) {
    const W = def.w / G, H = def.h / G, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const cost = new Float32Array((W + 1) * (H + 1));
    b.P.forEach((p) => {
      const c = p.def.solid ? 60 : p.def.text || p.def.arrow ? 5 : p.def.back ? 1 : 0;
      if (!c) return;
      for (let x = Math.ceil((p.x - p.w / 2 + 1) / G); x <= (p.x + p.w / 2 - 1) / G; x++) for (let y = Math.ceil((p.y - p.h / 2 + 1) / G); y <= (p.y + p.h / 2 - 1) / G; y++) if (x >= 0 && y >= 0 && x <= W && y <= H) cost[y * (W + 1) + x] += c;
    });
    const N = (W + 1) * (H + 1), best = new Float32Array(N * 4).fill(Infinity), from = new Int32Array(N * 4).fill(-1);
    const sx = Math.round(a.x / G), sy = Math.round(a.y / G), ex = Math.round(z.x / G), ey = Math.round(z.y / G);
    if (sx < 0 || sy < 0 || ex < 0 || ey < 0 || sx > W || ex > W || sy > H || ey > H) return [a, z];
    const Q = [];
    const push = (k, v) => { (Q[Math.round(v)] = Q[Math.round(v)] || []).push(k); };
    D.forEach((d, i) => { const k = (sy * (W + 1) + sx) * 4 + i, v = d[0] === a.dx && d[1] === a.dy ? 0 : 4; best[k] = v; push(k, v); });
    let end = -1, ev = Infinity;
    for (let v = 0; v < Q.length && v < ev; v++) for (let i = 0; Q[v] && i < Q[v].length; i++) {
      const k = Q[v][i], dir = k % 4, n = (k - dir) / 4, x = n % (W + 1), y = (n - x) / (W + 1);
      if (Math.round(best[k]) !== v) continue;
      if (x === ex && y === ey) { const t = v + (D[dir][0] === -z.dx && D[dir][1] === -z.dy ? 0 : 4); if (t < ev) { ev = t; end = k; } continue; }
      for (let j = 0; j < 4; j++) {
        if ((j + 2) % 4 === dir && !(x === sx && y === sy)) continue;
        const nx = x + D[j][0], ny = y + D[j][1];
        if (nx < 0 || ny < 0 || nx > W || ny > H) continue;
        const m = ny * (W + 1) + nx, last = nx === ex && ny === ey;
        const c = best[k] + 1 + (j === dir ? 0 : 3) + (last ? 0 : cost[m]) + (used[m] ? (used[m] & (1 << (j % 2)) ? 14 : 3) : 0);
        const q = m * 4 + j;
        if (c < best[q]) { best[q] = c; from[q] = k; push(q, c); }
      }
    }
    if (end < 0) return [a, z];
    const pts = [];
    for (let k = end; k >= 0; k = from[k]) { const n = (k - k % 4) / 4, x = n % (W + 1); pts.unshift({ x: x * G, y: (n - x) / (W + 1) * G }); used[n] |= 1 << (k % 2); }
    return pts.filter((p, i) => !i || i === pts.length - 1 || !((pts[i - 1].x === p.x && p.x === pts[i + 1].x) || (pts[i - 1].y === p.y && p.y === pts[i + 1].y)));
  }

  function paint(def, state, opt) {
    const b = Board(def, state), out = [], used = {};
    const piece = (p) => {
      const bad = opt.bad && opt.bad[p.id], sel = opt.sel === p.id, hw = Math.max(p.w, 36), hh = Math.max(p.h, 30);
      return '<g data-p="' + p.id + '" class="dr-piece"' + (opt.ro ? "" : ' tabindex="0" role="button" aria-label="' + p.def.name + '"') + ">" +
        '<rect x="' + (p.x - hw / 2) + '" y="' + (p.y - hh / 2) + '" width="' + hw + '" height="' + hh + '" rx="6" class="dr-hit' + (sel ? " is-sel" : "") + (bad ? " is-bad" : "") + '"/>' +
        '<g transform="translate(' + p.x + " " + p.y + ") rotate(" + p.r + ')">' + p.def.draw(p.r) + "</g>" +
        (bad ? '<circle cx="' + (p.x + hw / 2 - 2) + '" cy="' + (p.y - hh / 2 + 2) + '" r="9" style="fill:var(--bad)"/>' + T(p.x + hw / 2 - 2, p.y - hh / 2 + 6.5, bad, "font-weight:700;fill:var(--surface)") : "") + "</g>";
    };
    b.P.filter((p) => p.def.back).forEach((p) => out.push(piece(p)));
    const T0 = {}, deg = {};
    b.P.forEach((p) => p.term.forEach((t) => { T0[t.key] = t; }));
    state.w.forEach((w) => {
      const a = T0[w.a], z = T0[w.b];
      if (!a || !z) return;
      deg[w.a] = (deg[w.a] || 0) + 1; deg[w.b] = (deg[w.b] || 0) + 1;
      const pts = (def.rays ? [a, z] : route(b, def, a, z, used)).map((p) => p.x + "," + p.y).join(" ");
      out.push('<g data-w="' + w.id + '" class="dr-wire' + (def.rays ? " is-ray" : "") + (opt.sel === w.id ? " is-sel" : "") + (opt.bad && opt.bad[w.id] ? " is-bad" : "") + '"><polyline points="' + pts + '" class="dr-whit"/><polyline points="' + pts + '" class="dr-line"/></g>');
    });
    b.P.filter((p) => !p.def.back).forEach((p) => out.push(piece(p)));
    Object.keys(T0).forEach((k) => {
      const t = T0[k], c = 'cx="' + t.x + '" cy="' + t.y + '"';
      if (opt.wire) out.push("<circle " + c + ' r="7" data-t="' + k + '" class="dr-term' + (opt.from === k ? " is-from" : "") + '" tabindex="0" role="button" aria-label="kivezetés: ' + b.P.find((p) => p.id === t.piece).def.name + '"/>');
      else if (deg[k] > 1) out.push("<circle " + c + ' r="3.5" style="fill:' + TX + '"/>');
      else if (!deg[k] && !opt.ro) out.push("<circle " + c + ' r="3" style="fill:var(--surface);stroke:' + TX + ';stroke-width:1.5"/>');
    });
    return out.join("");
  }

  const KIND = { missing: "hiányzó elem", extra: "fölösleges elem", wrong: "rossz elem", place: "rossz helyen lévő elem", dir: "rossz irány", pol: "fordított polaritás", wire: "hibás bekötés", label: "rossz felirat", order: "rossz sorrend" };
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
    const bWire = B(def.rays ? "Sugár" : "Vezeték", () => { wire = !wire; from = null; hand = null; sel = null; draw(); });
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
      palette.append(groupBox[g] = el("div", { class: "dr-chips dr-" + g + (list.every((p) => p.text) ? " dr-words" : "") }, ...list.map((p) => {
        const c = el("button", { type: "button", class: "dr-chip", "aria-label": p.name, "aria-pressed": "false" });
        // Optional: `vw` = thumbnail width in board units (keeps relative lengths visible), `icon` = [viewBox, drawing] without the text.
        const pad = 6, vw = p.vw || p.w, vb = p.icon ? [p.icon[0]] : [-(vw / 2) - pad, -(p.h / 2) - pad, vw + 2 * pad, p.h + 2 * pad];
        if (vw > 110 && !p.text && !p.arrow) c.classList.add("dr-wide");
        if (p.text) c.append(el("span", { text: p.name.replace(/^(felirat|határ): /, "") }));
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
    const cur = () => W.s.p.find((q) => q.id === sel);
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
      if (from !== key && !W.s.w.some((w) => (w.a === from && w.b === key) || (w.a === key && w.b === from))) {
        save(); bad = null; W.s.w.push({ id: "w" + (++W.n), a: from, b: key });
      }
      from = null; draw();
    }
    function termAt(p, max) {
      let best = null, bd = max;
      Board(def, W.s).P.forEach((q) => q.term.forEach((t) => { const d = dist(p, t); if (d < bd) { bd = d; best = t.key; } }));
      return best;
    }

    // Pointer: tap places / selects, dragging a piece moves it, in wire mode terminals are joined.
    const hitP = (e) => { const g = e.target.closest && e.target.closest("[data-p]"); return g ? g.getAttribute("data-p") : null; };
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
      const w = e.target.closest && e.target.closest("[data-w]");
      sel = w ? w.getAttribute("data-w") : null; from = null;
      draw();
    });
    board.addEventListener("pointercancel", () => { if (drag && drag.q && drag.moved) W.hist.push(drag.before); drag = null; });
    board.addEventListener("keydown", (e) => {
      const t = e.target.getAttribute("data-t"), id = hitP(e);
      if (showSol) return;
      if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); connect(t); refocus('[data-t="' + t + '"]'); return; }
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
          el("ul", null, ...Object.keys(n).map((k) => el("li", { text: n[k] + " " + KIND[k] }))),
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
        : wire ? (from ? "Koppints a másik karikára!" : "Koppints az egyik karikára, onnan indul!")
        : q ? "Húzd a helyére" + (defOf(q).rots.length > 1 ? ", vagy forgasd el." : ".")
        : wsel ? (def.rays ? "Sugár" : "Vezeték") + " kijelölve." : W.s.p.length ? "Koppints egy elemre a mozgatáshoz." : "Válassz egy elemet!";
    }
    draw();
  }
  function grid(def) { let d = ""; for (let x = 20; x < def.w; x += 20) for (let y = 20; y < def.h; y += 20) d += "M" + x + " " + y + "h.01"; return d; }

  window.StudyDraw = { mount, grade, PARTS, L, T, HEAD, up, label, arrow, block, named, two };
})();

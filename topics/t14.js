/* Topic 14 – MQTT. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NIXSI1IBNE.md (deck 02a: 44–49, deck MQ: 2–23) and docs/forras/ZH-jegyzet.md (point 12) only.
   02a: 48 state diagram: the "cleanStart = false" arrow is used in its corrected direction (disconnected → connected). */
(function () {
  "use strict";

  // ---------------------------------------------------------------- helpers
  var SVGNS = "http://www.w3.org/2000/svg";
  var UID = 0;

  function setAttrs(e, a) {
    if (!a) return;
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === "text") e.textContent = v;
      else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : String(v));
    });
  }
  function addKids(e, kids) {
    if (kids === null || kids === undefined) return;
    if (!Array.isArray(kids)) kids = [kids];
    kids.forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    });
  }
  function h(tag, attrs, kids) { var e = document.createElement(tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function sv(tag, attrs, kids) { var e = document.createElementNS(SVGNS, tag); setAttrs(e, attrs); addKids(e, kids); return e; }
  function clear(e) { while (e.firstChild) e.removeChild(e.firstChild); }
  function touch(ctx) { if (ctx && typeof ctx.onInteract === "function") ctx.onInteract(); }
  function btn(label, onclick) { return h("button", { type: "button", onclick: onclick, text: label }); }
  function press(b, on) { b.setAttribute("aria-pressed", on ? "true" : "false"); }
  function txt(x, y, s, cls, anchor) { return sv("text", { x: x, y: y, "text-anchor": anchor || "middle", class: cls || null, text: s }); }

  // All SVG text is >= 13 user units on 340-wide viewBoxes (a widget is about 272–330 px wide on a 360 px phone),
  // so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t14w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t14w *{box-sizing:border-box}" +
    ".t14w .t14-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t14w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t14w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t14w button:disabled{opacity:.45;cursor:default}" +
    ".t14w svg{display:block;width:100%;max-width:560px;height:auto;margin:0 auto}" +
    ".t14w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t14w svg text.t14-b{font-weight:700}" +
    ".t14w svg text.t14-sm{fill:var(--muted)}" +
    ".t14w svg text.t14-bad{fill:var(--bad);font-weight:700}" +
    ".t14w svg text.t14-good{fill:var(--good);font-weight:700}" +
    ".t14w svg .t14-node rect{fill:var(--surface);stroke:var(--border);stroke-width:2}" +
    ".t14w svg .t14-node.t14-on rect{stroke:var(--accent);stroke-width:3;fill:var(--bg)}" +
    ".t14w svg .t14-ln{stroke:var(--border);stroke-width:2;fill:none}" +
    ".t14w svg .t14-ln.t14-on{stroke:var(--accent);stroke-width:3}" +
    ".t14w .t14-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t14w .t14-box p{margin:0 0 4px}" +
    ".t14w .t14-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t14w .t14-lab{font-weight:700;margin:10px 0 2px}" +
    ".t14w .t14-code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13px;word-break:break-all;margin:4px 0}" +
    ".t14w .t14-sub{border:1px solid var(--border);border-radius:10px;padding:6px 8px;margin:6px 0}" +
    ".t14w .t14-sub .t14-row{margin:4px 0}" +
    ".t14w .t14-sub button{font-weight:500;font-size:14px;padding:6px 8px}" +
    ".t14w .t14-grid{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}" +
    ".t14w .t14-cell{width:52px;min-height:52px;border:2px solid var(--border);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:13px;background:var(--surface)}" +
    ".t14w .t14-cell b{font-size:17px}" +
    ".t14w .t14-c0{border-color:var(--bad)}.t14w .t14-c0 b{color:var(--bad)}" +
    ".t14w .t14-c1{border-color:var(--good)}.t14w .t14-c1 b{color:var(--good)}" +
    ".t14w .t14-c2{border-color:var(--warn)}.t14w .t14-c2 b{color:var(--warn)}" +
    ".t14w ol.t14-leg{margin:6px 0;padding-left:22px;font-size:14px}" +
    ".t14w ol.t14-leg li.t14-on{font-weight:700;color:var(--fig)}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t14w" });
    el.appendChild(r);
    return r;
  }

  // ---------------------------------------------------------------- widget 1 (halado): publish/subscribe demo
  // Topic names from the topic-structure example (MQ: 22). Subscriber names are illustrative.
  var PUBS = [["Kert", "levegő, 2 m"], ["Kert", "talaj, 10 cm"], ["Üvegház", "levegő, 2 m"]];
  var TOPICS = [
    { t: "v1/sensors/garden/air/h2m/temp", s: "kert levegő" },
    { t: "v1/sensors/garden/soil/d10cm/moisture", s: "kert talaj" },
    { t: "v1/sensors/greenhouse/air/h2m/temp", s: "üvegház" }
  ];
  var SUBS = [{ l: ["Kijelző"], n: "Kijelző" }, { l: ["Öntözés-", "vezérlő"], n: "Öntözésvezérlő" }, { l: ["Backend", "feldolgozó"], n: "Backend feldolgozó" }];
  var DEFSUB = [[true, false, true], [false, true, false], [true, true, true]];

  function pubsubWidget(el, ctx) {
    var r = root(el);
    var subs = DEFSUB.map(function (a) { return a.slice(); });
    var got = [0, 0, 0], sel = 0, msg = null, raf = 0, paused = false, lastTs = 0, DUR = 900;
    var PY = [14, 116, 218], BX = 120, BW = 100, BY = 112, BH = 72;

    r.appendChild(h("p", { class: "t14-lab", text: "1. Melyik szenzor publikáljon?" }));
    var selRow = h("div", { class: "t14-row" });
    var selB = PUBS.map(function (p, i) {
      var b = btn(p[0] + ", " + p[1], function () { touch(ctx); sel = i; draw(); });
      selRow.appendChild(b); return b;
    });
    r.appendChild(selRow);
    var code = h("p", { class: "t14-code" });
    r.appendChild(code);

    var svg = sv("svg", { viewBox: "0 0 340 296", role: "img", "aria-label": "Három szenzor (publisher), középen a broker, jobbra három előfizető (subscriber)" });
    var pubG = [], subG = [], pubL = [], subL = [], cnt = [];
    PUBS.forEach(function (p, i) {
      var l = sv("line", { class: "t14-ln", x1: 96, y1: PY[i] + 30, x2: BX, y2: BY + BH / 2 });
      svg.appendChild(l); pubL.push(l);
    });
    SUBS.forEach(function (s, j) {
      var l = sv("line", { class: "t14-ln", x1: BX + BW, y1: BY + BH / 2, x2: 244, y2: PY[j] + 30 });
      svg.appendChild(l); subL.push(l);
    });
    PUBS.forEach(function (p, i) {
      var g = sv("g", { class: "t14-node" }, [sv("rect", { x: 4, y: PY[i], width: 92, height: 60, rx: 9 }),
        txt(50, PY[i] + 24, p[0], "t14-b"), txt(50, PY[i] + 42, p[1])]);
      svg.appendChild(g); pubG.push(g);
    });
    svg.appendChild(sv("g", { class: "t14-node" }, [sv("rect", { x: BX, y: BY, width: BW, height: BH, rx: 12 }),
      txt(BX + BW / 2, BY + 30, "Broker", "t14-b"), txt(BX + BW / 2, BY + 50, "szűr, továbbít", "t14-sm")]));
    SUBS.forEach(function (s, j) {
      var kids = [sv("rect", { x: 244, y: PY[j], width: 92, height: 60, rx: 9 })];
      if (s.l.length === 1) kids.push(txt(290, PY[j] + 24, s.l[0], "t14-b"));
      else { kids.push(txt(290, PY[j] + 18, s.l[0], "t14-b")); kids.push(txt(290, PY[j] + 34, s.l[1], "t14-b")); }
      var c = txt(290, PY[j] + 52, "kapott: 0", "t14-sm"); kids.push(c); cnt.push(c);
      var g = sv("g", { class: "t14-node" }, kids);
      svg.appendChild(g); subG.push(g);
    });
    var lost = txt(BX + BW / 2, BY + BH + 20, "", "t14-bad");
    svg.appendChild(lost);
    var dot = sv("circle", { r: 8, style: "fill:var(--sig1);display:none" });
    svg.appendChild(dot);
    var dd = SUBS.map(function () { var d = sv("circle", { r: 8, style: "fill:var(--sig2);display:none" }); svg.appendChild(d); return d; });
    r.appendChild(svg);

    var bSend = btn("▶ Küldés", function () { touch(ctx); paused = false; start(true); });
    var bPause = btn("⏸ Szünet", function () {
      touch(ctx);
      if (!paused) { paused = true; cancelAnimationFrame(raf); }
      else { paused = false; if (msg && msg.mv) { lastTs = 0; raf = requestAnimationFrame(frame); } }
      draw();
    });
    var bStep = btn("Lépés ›", function () {
      touch(ctx); paused = false;
      if (!msg || msg.ph >= 2) { start(false); return; }
      msg.auto = false;
      if (msg.mv) { cancelAnimationFrame(raf); finish(); } else move();
    });
    var bReset = btn("↺ Alaphelyzet", function () {
      touch(ctx); cancelAnimationFrame(raf); msg = null; paused = false; sel = 0; got = [0, 0, 0];
      subs = DEFSUB.map(function (a) { return a.slice(); }); draw();
    });
    r.appendChild(h("div", { class: "t14-row" }, [bSend, bPause, bStep, bReset]));
    var cap = h("div", { class: "t14-box", "aria-live": "polite" });
    r.appendChild(cap);

    r.appendChild(h("p", { class: "t14-lab", text: "2. Ki melyik topicra iratkozott fel? Koppints a váltáshoz." }));
    r.appendChild(h("p", { class: "t14-note", text: "kert levegő = …/garden/air/h2m/temp · kert talaj = …/garden/soil/d10cm/moisture · üvegház = …/greenhouse/air/h2m/temp" }));
    var subB = SUBS.map(function (s, j) {
      var row = h("div", { class: "t14-row" });
      var bs = TOPICS.map(function (t, i) {
        var b = btn(t.s, function () { touch(ctx); subs[j][i] = !subs[j][i]; draw(); });
        row.appendChild(b); return b;
      });
      r.appendChild(h("div", { class: "t14-sub" }, [h("strong", { text: s.n }), row]));
      return bs;
    });

    function targets(tp) { var a = []; subs.forEach(function (s, j) { if (s[tp]) a.push(j); }); return a; }
    function names(a) { return a.map(function (j) { return SUBS[j].n; }).join(", "); }
    function start(auto) {
      cancelAnimationFrame(raf);
      msg = { tp: sel, ph: 0, k: 0, mv: false, auto: auto, tg: [] };
      draw();
      if (auto) move();
    }
    function move() {
      if (!msg || msg.ph >= 2) return;
      if (msg.ph === 1) msg.tg = targets(msg.tp);
      msg.mv = true; msg.k = 0;
      if (ctx.reducedMotion) { finish(); return; }
      lastTs = 0; draw();
      if (!paused) raf = requestAnimationFrame(frame);
    }
    function frame(ts) {
      if (!msg) return;
      if (!lastTs) lastTs = ts;
      msg.k = Math.min(1, msg.k + (ts - lastTs) / DUR); lastTs = ts;
      draw();
      if (msg.k >= 1) finish(); else raf = requestAnimationFrame(frame);
    }
    function finish() {
      msg.mv = false; msg.k = 0; msg.ph++;
      if (msg.ph === 2) msg.tg.forEach(function (j) { got[j]++; });
      draw();
      if (msg.auto && msg.ph < 2) move();
    }
    function lerp(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
    function put(c, p) { c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.style.display = ""; }
    function draw() {
      selB.forEach(function (b, i) { press(b, i === sel); });
      subB.forEach(function (bs, j) { bs.forEach(function (b, i) { press(b, subs[j][i]); }); });
      cnt.forEach(function (c, j) { c.textContent = "kapott: " + got[j]; });
      code.textContent = "Topic: " + TOPICS[sel].t;
      bPause.textContent = paused ? "▶ Folytatás" : "⏸ Szünet";
      press(bPause, paused);
      bPause.disabled = !(msg && msg.mv);
      var tp = msg ? msg.tp : sel;
      pubG.forEach(function (g, i) { g.classList.toggle("t14-on", i === tp); });
      pubL.forEach(function (l, i) { l.classList.toggle("t14-on", i === tp && !!msg && msg.ph === 0); });
      subL.forEach(function (l, j) { l.classList.toggle("t14-on", subs[j][tp] && !!msg && msg.ph >= 1); });
      subG.forEach(function (g, j) { g.classList.toggle("t14-on", !!msg && msg.ph === 2 && msg.tg.indexOf(j) >= 0); });
      dot.style.display = "none"; dd.forEach(function (d) { d.style.display = "none"; });
      lost.textContent = "";
      var P0 = [96, PY[tp] + 30], B0 = [BX, BY + BH / 2], B1 = [BX + BW / 2, BY + BH / 2], B2 = [BX + BW, BY + BH / 2];
      clear(cap);
      if (!msg) {
        cap.appendChild(h("p", { text: "Válassz szenzort, majd nyomd meg a Küldés gombot. A Lépés gombbal fázisonként haladhatsz. Alul átállíthatod, ki melyik topicra iratkozott fel." }));
        return;
      }
      var pn = PUBS[tp].join(", ");
      if (msg.ph === 0) {
        put(dot, msg.mv ? lerp(P0, B0, msg.k) : P0);
        cap.appendChild(h("p", { text: "1/3 – A(z) „" + pn + "” szenzor publikál (publish) egy mérést a(z) " + TOPICS[tp].t + " topicra. Az üzenetet a brokernek küldi; a fogadókat nem ismeri." }));
      } else if (msg.ph === 1) {
        if (msg.mv) msg.tg.forEach(function (j) { put(dd[j], lerp(B2, [244, PY[j] + 30], msg.k)); });
        else put(dot, B1);
        var t = msg.mv ? msg.tg : targets(tp);
        cap.appendChild(h("p", { text: "2/3 – A broker megkapta az üzenetet, és megnézi, kik iratkoztak fel erre a topicra: " + (t.length ? names(t) + "." : "senki.") }));
      } else {
        msg.tg.forEach(function (j) { put(dd[j], [244, PY[j] + 30]); });
        if (msg.tg.length) cap.appendChild(h("p", { text: "3/3 – A broker továbbította az üzenetet: " + names(msg.tg) + ". Aki erre a topicra nem iratkozott fel, nem kapja meg." }));
        else {
          lost.textContent = "✕ az üzenet elvész";
          cap.appendChild(h("p", { text: "3/3 – Erre a topicra senki sem iratkozott fel: a broker figyelmen kívül hagyja az üzenetet, és az elvész." }));
        }
      }
    }
    draw();
    return function () { cancelAnimationFrame(raf); msg = null; };
  }

  // ---------------------------------------------------------------- widget 2 (halado): QoS explorer
  var QOS = [
    { n: "QoS 0 – legfeljebb egyszer (at most once)", d: "Nem garantált átvitel: legjobb szándékú (best effort) kézbesítés. A fogadó nem nyugtázza az üzenetet, a küldő nem próbálkozik újra. Az üzenet egyszer vagy egyszer sem érkezik meg." },
    { n: "QoS 1 – legalább egyszer (at least once)", d: "Garantált átvitel: az üzenet legalább egyszer biztosan megérkezik a fogadóhoz. Elveszni nem vész el, de ugyanaz az üzenet többször is megérkezhet." },
    { n: "QoS 2 – pontosan egyszer (exactly once)", d: "A legmagasabb szint: biztosítja, hogy az üzenet helyesen átment, és erről a küldő és a fogadó is tudomást szerez. Cserébe lassabb, és ritkábban használják." }
  ];
  function qosWidget(el, ctx) {
    var r = root(el);
    var q = 0, lossy = false, seed = 1, N = 10;
    var qb = [0, 1, 2].map(function (i) { return btn("QoS " + i, function () { touch(ctx); q = i; draw(); }); });
    r.appendChild(h("div", { class: "t14-row" }, qb));
    var bL = btn("Veszteséges hálózat", function () { touch(ctx); lossy = !lossy; draw(); });
    var bN = btn("↺ Új próba", function () { touch(ctx); seed++; draw(); });
    r.appendChild(h("div", { class: "t14-row" }, [bL, bN]));
    var def = h("div", { class: "t14-box" });
    r.appendChild(def);
    r.appendChild(h("p", { class: "t14-lab", text: "10 elküldött üzenet – hányszor érkezett meg egy-egy üzenet?" }));
    var grid = h("div", { class: "t14-grid" });
    r.appendChild(grid);
    var sum = h("div", { class: "t14-box", "aria-live": "polite" });
    r.appendChild(sum);
    r.appendChild(h("p", { class: "t14-note", text: "Szemléltetés: a veszteséges hálózaton az elveszett vagy ismétlődő üzenetek helye véletlenszerű; a lényeg, hogy az egyes szintek mit garantálnak." }));

    function rnd(i) { var x = Math.sin(seed * 99.13 + i * 12.7 + 0.5) * 43758.5453; return x - Math.floor(x); }
    function arrivals() {
      var a = [], rs = [], min = 0, hit = false, i;
      for (i = 0; i < N; i++) { rs.push(rnd(i)); if (rs[i] < rs[min]) min = i; }
      for (i = 0; i < N; i++) {
        var bad = lossy && (rs[i] < 0.3 || i === min);
        if (bad) hit = true;
        a.push(!bad ? 1 : q === 0 ? 0 : q === 1 ? 2 : 1);
      }
      return { a: a, hit: hit };
    }
    function draw() {
      qb.forEach(function (b, i) { press(b, i === q); });
      press(bL, lossy); bL.textContent = "Veszteséges hálózat: " + (lossy ? "be" : "ki");
      bN.disabled = !lossy;
      clear(def);
      def.appendChild(h("p", {}, [h("strong", { text: QOS[q].n })]));
      def.appendChild(h("p", { text: QOS[q].d }));
      clear(grid);
      var res = arrivals(), ok = 0, lostN = 0, dup = 0;
      res.a.forEach(function (n, i) {
        if (n === 0) lostN++; else ok++;
        if (n > 1) dup++;
        grid.appendChild(h("div", { class: "t14-cell t14-c" + n, "aria-label": (i + 1) + ". üzenet: " + n + " alkalommal érkezett meg" },
          [h("span", { text: "#" + (i + 1) }), h("b", { text: "×" + n })]));
      });
      clear(sum);
      sum.appendChild(h("p", { text: "Megérkezett: " + ok + " üzenet · elveszett: " + lostN + " · többször érkezett: " + dup }));
      var m;
      if (!lossy) m = "Jó hálózaton mindhárom szinten minden üzenet egyszer érkezik meg. A különbség akkor látszik, ha a hálózat megbízhatatlan: kapcsold be a veszteséges hálózatot!";
      else if (q === 0) m = "QoS 0: nincs nyugtázás és újraküldés, ezért ami elveszett, az elveszett. Ez a legegyszerűbb, minimális szint.";
      else if (q === 1) m = "QoS 1: egyetlen üzenet sem veszett el, de némelyik kétszer érkezett meg. A „legalább egyszer” garancia ezt megengedi.";
      else m = "QoS 2: minden üzenet pontosan egyszer érkezett meg, még a veszteséges hálózaton is. Ez a legbiztosabb, de leglassabb szint.";
      sum.appendChild(h("p", { text: m }));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget 3 (intenziv): connection lifecycle + retained
  // States and transitions of the MQTT v5 state diagram (02a: 48), with the cleanStart = false arrow in the
  // corrected direction (disconnected → connected, SessionPresent = true). Will rules: 02a: 47–48. Retained: 02a: 47, MQ: 21.
  function lifeWidget(el, ctx) {
    var r = root(el);
    var id = "t14m" + (++UID);
    var st = "void", arrow = 0, will = true, willExp = false, willPending = false, willSent = false, msgText = "";

    var svg = sv("svg", { viewBox: "0 0 340 316", role: "img", "aria-label": "A munkamenet állapotai: nincs munkamenet, munkamenet kapcsolódva, munkamenet lekapcsolódva" });
    var defs = sv("defs");
    [["", "var(--muted)"], ["h", "var(--accent)"]].forEach(function (m) {
      defs.appendChild(sv("marker", { id: id + m[0], viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" },
        [sv("path", { d: "M0,0 L10,5 L0,10 z", style: "fill:" + m[1] })]));
    });
    svg.appendChild(defs);
    var ARROWS = [
      null,
      { d: "M170,48 L170,94", b: [186, 71] },
      { d: "M110,152 L110,220", b: [94, 186] },
      { d: "M160,152 L160,220", b: [144, 186] },
      { d: "M240,220 L240,152", b: [256, 186] },
      { d: "M60,249 L22,249 L22,123 L58,123", b: [22, 186] }
    ];
    var arrEl = [null], badge = [null];
    ARROWS.forEach(function (a, i) {
      if (!a) return;
      var p = sv("path", { d: a.d, class: "t14-ln", "marker-end": "url(#" + id + ")" });
      svg.appendChild(p); arrEl.push(p);
    });
    var nodes = {
      void: sv("g", { class: "t14-node" }, [sv("rect", { x: 90, y: 6, width: 160, height: 42, rx: 10 }), txt(170, 32, "Nincs munkamenet", "t14-b")]),
      conn: sv("g", { class: "t14-node" }, [sv("rect", { x: 60, y: 96, width: 220, height: 56, rx: 10 }), txt(170, 119, "Munkamenet létezik", "t14-b"), txt(170, 139, "(kapcsolódva)")]),
      disc: sv("g", { class: "t14-node" }, [sv("rect", { x: 60, y: 222, width: 220, height: 56, rx: 10 }), txt(170, 245, "Munkamenet létezik", "t14-b"), txt(170, 265, "(lekapcsolódva)")])
    };
    Object.keys(nodes).forEach(function (k) { svg.appendChild(nodes[k]); });
    ARROWS.forEach(function (a, i) {
      if (!a) return;
      var c = sv("circle", { cx: a.b[0], cy: a.b[1], r: 11, style: "fill:var(--surface);stroke:var(--border);stroke-width:2" });
      svg.appendChild(c); svg.appendChild(txt(a.b[0], a.b[1] + 5, String(i), "t14-b"));
      badge.push(c);
    });
    var willT = txt(170, 304, "", "t14-good");
    svg.appendChild(willT);
    r.appendChild(svg);

    var LEG = [
      "Connect – új munkamenet; a broker válasza (Connack): SessionPresent = false",
      "Disconnect – szabályos lekapcsolódás",
      "Hálózati megszakadás (Network Break) – nem szabályos lekapcsolódás",
      "Connect, cleanStart = false – a meglévő munkamenet folytatódik; SessionPresent = true",
      "Connect, cleanStart = true – a régi munkamenet megszűnik, új jön létre"
    ];
    var leg = h("ol", { class: "t14-leg" });
    var legLi = LEG.map(function (s) { var li = h("li", { text: s }); leg.appendChild(li); return li; });
    r.appendChild(leg);

    r.appendChild(h("p", { class: "t14-lab", text: "Csatlakozási beállítások (csak csatlakozás előtt állíthatók)" }));
    var bW = btn("", function () { touch(ctx); will = !will; draw(); });
    var bE = btn("", function () { touch(ctx); willExp = !willExp; draw(); });
    r.appendChild(h("div", { class: "t14-row" }, [bW, bE]));
    r.appendChild(h("p", { class: "t14-lab", text: "Események" }));
    var bC = btn("1 Connect", function () { go(1); });
    var bD = btn("2 Disconnect", function () { go(2); });
    var bB = btn("3 Hálózati megszakadás", function () { go(3); });
    var bR = btn("4 Connect, cleanStart = false", function () { go(4); });
    var bF = btn("5 Connect, cleanStart = true", function () { go(5); });
    var bX = btn("↺ Alaphelyzet", function () { touch(ctx); st = "void"; arrow = 0; willPending = false; willSent = false; msgText = ""; draw(); });
    r.appendChild(h("div", { class: "t14-row" }, [bC, bD, bB, bR, bF, bX]));
    var cap = h("div", { class: "t14-box", "aria-live": "polite" });
    r.appendChild(cap);

    function go(a) {
      touch(ctx); arrow = a; willSent = false;
      if (a === 1) { st = "conn"; msgText = "A kliens csatlakozik. Új munkamenet jön létre, a broker válaszában SessionPresent = false. Most már publikálhat és feliratkozhat."; }
      else if (a === 2) { st = "disc"; willPending = false; msgText = "Szabályos lekapcsolódás: a munkamenet megmarad, a Last Will üzenet nem megy ki."; }
      else if (a === 3) {
        st = "disc";
        if (!will) msgText = "A kapcsolat váratlanul megszakadt, a munkamenet megmarad. Last Will nincs megadva, így a broker nem küld értesítést.";
        else if (!willExp) { willSent = true; msgText = "A kapcsolat váratlanul megszakadt, a munkamenet megmarad. A Will nincs a munkamenet lejáratához kötve, ezért a broker most elküldi a Last Will üzenetet a topicra feliratkozott klienseknek."; }
        else { willPending = true; msgText = "A kapcsolat váratlanul megszakadt, a munkamenet megmarad. A Will a munkamenet lejáratához van kötve, ezért a broker most még nem küldi el."; }
      } else if (a === 4) { st = "conn"; willPending = false; msgText = "Újracsatlakozás cleanStart = false beállítással: a kliens a meglévő munkamenetét folytatja, a broker válaszában SessionPresent = true."; }
      else if (a === 5) {
        st = "conn";
        if (willPending) { willSent = true; msgText = "Újracsatlakozás cleanStart = true beállítással: a régi munkamenet megszűnik, és új jön létre. Mivel a Will a munkamenet lejáratához volt kötve, a broker most küldi el a Last Will üzenetet."; }
        else msgText = "Újracsatlakozás cleanStart = true beállítással: a régi munkamenet megszűnik, és új munkamenet jön létre.";
        willPending = false;
      }
      draw();
    }
    function draw() {
      Object.keys(nodes).forEach(function (k) { nodes[k].classList.toggle("t14-on", k === st); });
      for (var i = 1; i <= 5; i++) {
        arrEl[i].classList.toggle("t14-on", i === arrow);
        arrEl[i].setAttribute("marker-end", "url(#" + id + (i === arrow ? "h" : "") + ")");
        badge[i].style.stroke = i === arrow ? "var(--accent)" : "var(--border)";
        legLi[i - 1].classList.toggle("t14-on", i === arrow);
      }
      willT.textContent = willSent ? "✉ Last Will elküldve a feliratkozóknak" : willPending ? "Last Will: függőben (a munkamenet végéig)" : "";
      willT.setAttribute("class", willSent ? "t14-good" : "t14-sm");
      bW.textContent = "Last Will megadva: " + (will ? "igen" : "nem"); press(bW, will);
      bE.textContent = "Will a munkamenet lejáratához kötve: " + (willExp ? "igen" : "nem"); press(bE, willExp);
      bW.disabled = st !== "void"; bE.disabled = st !== "void" || !will;
      bC.disabled = st !== "void"; bD.disabled = st !== "conn"; bB.disabled = st !== "conn";
      bR.disabled = st !== "disc"; bF.disabled = st !== "disc";
      clear(cap);
      cap.appendChild(h("p", {}, [h("strong", { text: "Állapot: " + (st === "void" ? "nincs munkamenet" : st === "conn" ? "munkamenet létezik, kapcsolódva" : "munkamenet létezik, lekapcsolódva") })]));
      cap.appendChild(h("p", { text: msgText || "Állítsd be, adjon-e meg a kliens Last Will üzenetet, majd csatlakozz (1). Utána próbáld ki a szabályos lekapcsolódást (2) és a hálózati megszakadást (3), végül a kétféle újracsatlakozást (4, 5)." }));
    }
    draw();

    // retained message part
    var TOPIC = "v1/sensors/garden/air/h2m/temp";
    var stored = null, nsub = 0, val = 20;
    r.appendChild(h("h4", { text: "Retained üzenet: állapot a később érkezőknek" }));
    r.appendChild(h("p", { class: "t14-code", text: "Topic: " + TOPIC }));
    var bPR = btn("Publikálás (retained)", function () { pub(true); });
    var bPN = btn("Publikálás (sima)", function () { pub(false); });
    var bS = btn("Új kliens feliratkozik", function () {
      touch(ctx); nsub++;
      rmsg = stored !== null
        ? "Az új kliens azonnal megkapja a megőrzött üzenetet (" + fmt(stored) + " °C), nem kell a következő mérésre várnia."
        : "Nincs megőrzött üzenet: az új kliens csak a következő közzétételkor kap adatot.";
      rdraw();
    });
    var bRX = btn("↺ Alaphelyzet", function () { touch(ctx); stored = null; nsub = 0; val = 20; rmsg = ""; rdraw(); });
    r.appendChild(h("div", { class: "t14-row" }, [bPR, bPN, bS, bRX]));
    var rbox = h("div", { class: "t14-box", "aria-live": "polite" });
    r.appendChild(rbox);
    var rmsg = "";
    function fmt(v) { return v.toFixed(1).replace(".", ","); }
    function pub(ret) {
      touch(ctx); val += 0.5;
      var to = nsub ? "A broker továbbítja a(z) " + nsub + " feliratkozónak" : "Még nincs feliratkozó";
      if (ret) { stored = val; rmsg = "Mérés: " + fmt(val) + " °C, retained jelzővel. " + to + ", és megőrzi az üzenetet a később feliratkozóknak."; }
      else rmsg = "Mérés: " + fmt(val) + " °C, retained jelző nélkül. " + (nsub ? to + "; az üzenetet nem őrzi meg." : "Nincs feliratkozó: a broker figyelmen kívül hagyja, az üzenet elvész.");
      rdraw();
    }
    function rdraw() {
      clear(rbox);
      rbox.appendChild(h("p", {}, [h("strong", { text: "Feliratkozók: " + nsub + " · megőrzött üzenet: " + (stored !== null ? fmt(stored) + " °C" : "nincs") })]));
      rbox.appendChild(h("p", { text: rmsg || "Publikálj egy mérést retained jelzővel, majd iratkoztass fel egy új klienst. Hasonlítsd össze azzal, amikor csak sima üzenet ment ki." }));
    }
    rdraw();
    return function () {};
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var N = D.node;
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); }

    var pubsub = {
      id: "publish-subscribe", title: "Publish/subscribe",
      notes: [["Kit ismer a küldő?", "k0 k1"], ["Mi lesz az üzenettel, ha senki sem iratkozott fel?", "e0 e1"]], w: 340, h: 380, wires: true, flow: true,
      task: "Egy szenzor a temp topicra küld mérést. A kijelző erre a topicra, az öntöző viszont a moisture topicra iratkozott fel. Rajzold fel az összes üzenetet nyíllal! Nevezd meg a két szerepet és a két fő nyilat!",
      parts: [N("sz", ["szenzor", "(temp)"], 80), N("br", "broker", 80), N("ki", ["kijelző", "(temp)"], 80), N("on", ["öntöző", "(moisture)"], 100), N("dns", "DNS-kiszolgáló", 120), N("web", "webböngésző", 100),
        D.label("np", "publisher"), D.label("ns", "subscriber"), D.label("nm", "master"), D.label("w1", "publikál"), D.label("w2", "továbbküld"), D.label("w3", "lekérdez"),
        D.label("k0", "a küldő csak a brokert ismeri"), D.label("k1", "a küldő ismeri a fogadókat"), D.label("e0", "feliratkozó nélkül az üzenet elvész"), D.label("e1", "a broker minden üzenetet eltárol")],
      check: function (b) {
        b.foreign({ dns: "Névfeloldó nem szereplője az MQTT-nek.", web: "Böngésző nem kell a körbe.", nm: "Az MQTT-ben nincs master és slave.", w3: "A fogadó nem kérdez le: feliratkozik, és a broker küldi neki az üzenetet." });
        var s = b.one("sz", "Hiányzik, aki a mérést küldi."), r = b.one("br", "Hiányzik, aki a feleket összeköti."), k = b.one("ki", "Hiányzik, aki a mérést várja."), o = b.one("on", "Hiányzik, aki másra iratkozott fel.");
        b.flow([[s, r, "A küldő a brokernek publikál."], [k, r, "A kijelzőnek előbb fel kell iratkoznia a brokernél."], [r, k, "A broker továbbküldi az üzenetet a feliratkozottnak."], [o, r, "Az öntöző is a brokernél iratkozik fel, csak más topicra."]]);
        b.wireTags([["w1", s, r, "A szenzor publikál a brokernek."], ["w2", r, k, "A broker a kijelzőnek küldi tovább az üzenetet."]], "Hiányzik egy nyíl neve.");
        var np = b.one("np", "Hiányzik egy szerep neve."), ns = b.one("ns", "Hiányzik egy szerep neve."), box = [s, r, k, o].filter(Boolean);
        if (np && s && box.length > 1 && !b.at(np, s, box)) b.issue("label", "A publisher az a kliens, amelyik üzenetet küld.", np);
        if (ns && (k || o) && box.length > 1 && !b.at(ns, [k, o], box)) b.issue("label", "A subscriber az a kliens, amelyik feliratkozik és üzenetet kap.", ns);
        b.choice("k0", { k1: "A felek nem ismerik egymást, ez a lényeg: a broker leválasztja őket." }, "Hiányzik, kit ismer a küldő.");
        b.choice("e0", { e1: "Alapesetben nem tárol. Kivétel a retained üzenet és a tartós munkamenet." }, "Hiányzik, mi lesz az üzenettel feliratkozó nélkül.");
      },
      solution: { p: S([["sz", 170, 40], ["br", 170, 140], ["ki", 60, 240], ["on", 280, 240], ["l1", 265, 40, "np"], ["l2", 60, 275, "ns"], ["l3", 212, 90, "w1"], ["l4", 222, 192, "w2"], ["l5", 170, 315, "k0"], ["l6", 170, 350, "e0"]]), w: W([["sz", "br"], ["br", "ki"], ["ki", "br"], ["on", "br"]]) },
      say: ["A küldő topicra publikál, a fogadó topicra iratkozik fel; egymást nem ismerik, csak a brokert.", "A broker téma szerint szűr: az öntöző nem kap hőmérsékletet.", "Feliratkozó nélkül az üzenet elvész; a retained üzenetet viszont az új feliratkozó azonnal megkapja.", "QoS 0: legfeljebb egyszer, 1: legalább egyszer, 2: pontosan egyszer."]
    };

    var tree = {
      id: "topicfa", title: "Topicfa",
      notes: [["Mire lehet feliratkozni?", "k0 k1"]], w: 340, h: 400, wires: true, flow: true,
      task: "Rajzold fel a kerti mérőrendszer topicfáját a gyökértől! Két mérés legyen benne: a levegő hőmérséklete 2 m magasan és a talaj nedvessége 10 cm mélyen. A másik két fő ágat is tedd fel, és írd melléjük, mire valók!",
      parts: [N("v1", "v1", 40), N("sen", "sensors", 80), N("sta", "status", 60), N("met", "meta", 60), N("gar", "garden", 80), N("gre", "greenhouse", 100), N("air", "air", 40), N("soi", "soil", 60), N("h2m", "h2m", 60), N("d10", "d10cm", 60), N("tem", "temp", 60), N("moi", "moisture", 80), N("rh", "rh", 40), N("bro", "broker", 80),
        D.label("ts", "eszközök állapota"), D.label("tm", "mérések leírása"), D.label("tx", "jelszavak"), D.label("k0", "ágra is fel lehet iratkozni"), D.label("k1", "csak teljes topicra lehet feliratkozni")],
      check: function (b) {
        b.foreign({ gre: "A feladat kerti méréseket kér, nem üvegháziakat.", rh: "A páratartalom nincs a feladatban.", bro: "A broker kezeli a topicokat, de nem része a fának.", tx: "Jelszó nem kerül topicba." });
        var p = {}; [["v1", "Hiányzik a fa gyökere."], ["sen", "Hiányzik a mérések fő ága."], ["sta", "Hiányzik egy fő ág."], ["met", "Hiányzik egy fő ág."], ["gar", "Hiányzik a helyszín."], ["air", "Hiányzik az egyik közeg."], ["soi", "Hiányzik az egyik közeg."], ["h2m", "Hiányzik a mérési magasság."], ["d10", "Hiányzik a mérési mélység."], ["tem", "Hiányzik az egyik mért mennyiség."], ["moi", "Hiányzik az egyik mért mennyiség."]].forEach(function (x) { p[x[0]] = b.one(x[0], x[1]); });
        b.flow([["v1", "sen", "A mérések ága a gyökérből indul."], ["v1", "sta", "Az állapotok ága a gyökérből indul, nem a méréseké alól."], ["v1", "met", "A leíró adatok ága a gyökérből indul, nem a méréseké alól."], ["sen", "gar", "A mérések ága alatt a helyszín jön."], ["gar", "air", "A helyszín után a közeg jön."], ["gar", "soi", "A helyszín után a közeg jön."], ["air", "h2m", "A levegőnél a magasság következik."], ["soi", "d10", "A talajnál a mélység következik."], ["h2m", "tem", "A végén a mért mennyiség áll."], ["d10", "moi", "A végén a mért mennyiség áll."]].map(function (e) { return [p[e[0]], p[e[1]], e[2]]; }));
        b.tags([["ts", "sta", "Az eszközök állapota a status ágon van."], ["tm", "met", "A mérések leírása (helyszín, mértékegység, kalibráció) a meta ágon van."]], "Hiányzik, mire való az egyik fő ág.");
        b.choice("k0", { k1: "Topic-ágra is fel lehet iratkozni, így egyszerre kapod meg például az összes talajadatot." }, "Hiányzik, mire lehet feliratkozni.");
      },
      solution: { p: S([["v1", 170, 30], ["sen", 170, 90], ["sta", 50, 90], ["met", 290, 90], ["gar", 170, 150], ["air", 90, 210], ["soi", 250, 210], ["h2m", 90, 270], ["d10", 250, 270], ["tem", 90, 330], ["moi", 250, 330], ["l1", 72, 124, "ts"], ["l2", 275, 124, "tm"], ["l3", 170, 375, "k0"]]), w: W([["v1", "sen"], ["v1", "sta"], ["v1", "met"], ["sen", "gar"], ["gar", "air"], ["gar", "soi"], ["air", "h2m"], ["soi", "d10"], ["h2m", "tem"], ["d10", "moi"]]) },
      say: ["A topic perjelekkel tagolt fa, például v1/sensors/garden/air/h2m/temp.", "Az általánostól a konkrét felé halad: gyökér, ág, helyszín, közeg, magasság vagy mélység, mennyiség.", "Feliratkozni egy topicra vagy egész ágra lehet; a wildcard rugalmas szűrést ad."]
    };

    var life = {
      id: "kapcsolat", title: "Kapcsolat és Last Will",
      notes: [["Mikor adja meg a kliens a Last Will üzenetet?", "m0 m1"], ["Mikor folytatja a korábbi munkamenetet?", "c0 c1"]], w: 340, h: 390, wires: true, flow: true,
      task: "Rajzold fel egy MQTT-kliens kapcsolatának menetét a csatlakozástól! Mutasd meg mindkét befejezést: amikor szabályosan lép ki, és amikor szó nélkül eltűnik! Írd oda, melyik melyik!",
      parts: [N("con", "Connect", 80), N("ps", ["Publish,", "Subscribe"], 80), N("dis", "Disconnect", 100), N("ka", ["keep-alive", "lejár"], 80), N("lw", ["a broker elküldi:", "Last Will"], 120), N("cl", "többi kliens", 100), N("ack", "START bit", 80), N("dlq", "DLQ", 60), N("adv", "hirdetés", 80),
        D.label("t0", "szabályos"), D.label("t1", "nem szabályos"), D.label("m0", "Last Will: csatlakozáskor adja meg"), D.label("m1", "Last Will: kiesés után írja meg"), D.label("c0", "cleanStart = false: folytatja"), D.label("c1", "cleanStart = true: folytatja")],
      check: function (b) {
        b.foreign({ ack: "START bit az UART-ban van.", dlq: "A kézbesíthetetlen üzenetek sora a klasszikus üzenetsoré.", adv: "Hirdetés a BLE-ben van." });
        var c = b.one("con", "Hiányzik a kezdet."), p = b.one("ps", "Hiányzik, amit a kliens a kapcsolat alatt csinál."), d = b.one("dis", "Hiányzik a szabályos kilépés."), k = b.one("ka", "Hiányzik, amiből kiderül, hogy a kliens eltűnt."), l = b.one("lw", "Hiányzik, amit a broker a kiesés után tesz."), o = b.one("cl", "Hiányzik, akik a kiesésről értesülnek.");
        b.flow([[c, p, "Csatlakozás után lehet publikálni és feliratkozni."], [p, d, "Az egyik befejezés a szabályos lekapcsolódás."], [p, k, "A másik befejezés: az életjel elmarad, és lejár az időkorlát."], [k, l, "Nem szabályos lekapcsolódáskor a broker lép."], [l, o, "Az üzenetet a topicra feliratkozott többi kliens kapja."]]);
        b.tags([["t0", "dis", "A Disconnect a szabályos lekapcsolódás; ilyenkor nincs Last Will."], ["t1", "ka", "A keep-alive időkorlát lejárta nem szabályos lekapcsolódás."]], "Hiányzik, melyik befejezés szabályos.");
        b.choice("m0", { m1: "A kiesett kliens már nem tud írni: az üzenetet előre, a csatlakozáskor adja meg." }, "Hiányzik, mikor adja meg a kliens a Last Will üzenetet.");
        b.choice("c0", { c1: "cleanStart = true új munkamenetet kezd, a régi megszűnik." }, "Hiányzik, hogyan folytatható a munkamenet.");
      },
      solution: { p: S([["con", 170, 30], ["ps", 170, 100], ["dis", 70, 190], ["ka", 260, 180], ["lw", 260, 240], ["cl", 110, 270], ["l1", 60, 155, "t0"], ["l2", 278, 145, "t1"], ["l3", 170, 330, "m0"], ["l4", 170, 365, "c0"]]), w: W([["con", "ps"], ["ps", "dis"], ["ps", "ka"], ["ka", "lw"], ["lw", "cl"]]) },
      say: ["Connect, majd Publish és Subscribe, végül Disconnect.", "Ha a kliens eltűnik, a keep-alive időkorlátja lejár, és a broker elküldi a Last Will üzenetet.", "Tartós munkamenet: cleanStart = false esetén folytatódik, a broker válasza SessionPresent = true.", "Biztonság: TLS, hitelesítés, ACL."]
    };
    return [pubsub, tree, life];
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
    function box(x, y, w, h, a, b, col, on) { return K.R(x, y, w, h, on ? col : K.OFF, on ? "var(--soft)" : "var(--surface)", 8, on ? 3 : 2) + T(x + w / 2, y + (b ? h / 2 - 2 : h / 2 + 5), a, K.B) + (b ? T(x + w / 2, y + h / 2 + 14, b, K.MUT + "font-size:12px;") : ""); }
    function letter(x, y, col, t) { return K.R(x - 17, y - 11, 34, 22, col, col, 4, 1) + T(x, y + 5, t || "21°", "font-weight:700;font-size:13px;fill:var(--bg);"); }
    // legs of the three lanes: [direction, label, lost, delivered]
    var LG = [[[1, "üzenet", 1, 0]], [[1, "üzenet", 0, 1], [-1, "nyugta", 1, 0], [1, "újra", 0, 1], [-1, "nyugta", 0, 0]], [[1, "üzenet", 0, 1], [-1, "megjött", 1, 0], [1, "újra", 0, 0], [-1, "megjött", 0, 0], [1, "jó, zárd", 0, 0], [-1, "kész", 0, 0]]], ST = [0, 0.2, 0.54, 1];
    return {
      pubsub: { h: 262, secs: 12, still: 0.62, label: "Publish/subscribe: a hőmérő a brokernek küld, a broker a feliratkozott telefonnak és fűtésnek továbbítja, a kamerának nem.",
        steps: [[0, "A telefon és a fűtés feliratkozott a „kert/hőm” témára, a kamera a „kert/mozgás” témára."], [0.25, "A hőmérő publikál. Csak a brokert ismeri, neki küldi el."], [0.5, "A broker megnézi a témát, és mindkét feliratkozónak ad egy-egy másolatot. A kamera nem kap semmit."]],
        draw: function (u, s) {
          var o = "", Y = [18, 98, 178], N = [["telefon", "kert/hőm"], ["fűtés", "kert/hőm"], ["kamera", "kert/mozgás"]], p = K.clamp((u - 0.28) / 0.16, 0, 1), q = K.clamp((u - 0.54) / 0.2, 0, 1), i;
          o += L([[82, 121], [124, 121]], K.HI, 2.5) + K.HEAD(130, 121, "r", K.HI); for (i = 0; i < 3; i++) o += L([[210, 121], [226, 121], [226, Y[i] + 23], [236, Y[i] + 23]], i < 2 ? K.ELE : K.OFF, i < 2 ? 2.5 : 1.8, i < 2 ? "" : "stroke-dasharray:4 5;");
          o += box(4, 98, 78, 46, "hőmérő", "publisher", K.HI, u > 0.25 && u < 0.46) + K.R(132, 76, 78, 90, u > 0.4 && u < 0.6 ? K.LO : K.ON, "var(--surface)", 10, 3) + T(171, 118, "broker", K.B) + T(171, 135, "a gondnok", K.MUT + "font-size:12px;");
          for (i = 0; i < 3; i++) o += box(240, Y[i], 96, 46, N[i][0], N[i][1], K.ELE, i < 2 && (q >= 1 || u < 0.22 && Math.floor(s * 1.4) % 2 === 0));
          if (p > 0 && p < 1) o += letter(82 + 50 * p, 121, K.HI); if (p >= 1 && q <= 0) o += letter(171, 151, K.HI);
          if (q > 0 && q < 1) [0, 1].forEach(function (k) { var y2 = Y[k] + 23, a = q < 0.7 ? q / 0.7 : 1, b = q < 0.7 ? 0 : (q - 0.7) / 0.3; o += letter(k ? 218 + 0 + 20 * q : 226 + 14 * b, 121 + (y2 - 121) * a, K.ELE); });
          if (q >= 1) o += T(288, 82, "21 °C megjött", K.fc(K.HI) + "font-size:12px;") + T(288, 162, "21 °C megjött", K.fc(K.HI) + "font-size:12px;") + T(288, 242, "nem érdekli", K.MUT + "font-size:12px;");
          return o + T(43, 162, "nem tudja,", K.MUT + "font-size:12px;") + T(43, 177, "ki olvassa", K.MUT + "font-size:12px;");
        } },
      qos: { h: 262, secs: 18, still: 0.99, label: "QoS-szintek csomagvesztéssel: QoS 0-nál az üzenet elveszhet, QoS 1-nél megismétlődhet, QoS 2-nél pontosan egyszer érkezik meg.",
        steps: [[0, "QoS 0: elküldi, és elfelejti. Ha útközben elvész, senki sem veszi észre."], [0.2, "QoS 1: nyugtát vár. Itt a nyugta vész el, ezért újraküldi, és az üzenet kétszer érkezik meg."], [0.54, "QoS 2: a fogadó megjegyzi, hogy ezt már látta, és a végén mindketten lezárják. Pontosan egyszer."]],
        draw: function (u) {
          var o = T(66, 18, "küldő", K.MUT) + T(246, 18, "fogadó", K.MUT) + T(306, 18, "hányszor?", K.MUT);
          LG.forEach(function (lane, i) {
            var y = 58 + i * 76, q = K.clamp((u - ST[i]) / (ST[i + 1] - ST[i] - 0.03), 0, 1) * lane.length, k = Math.min(lane.length - 1, Math.floor(q)), f = q - k, act = u >= ST[i] && u < ST[i + 1], got = 0, j, lbl = "";
            for (j = 0; j < lane.length; j++) if (lane[j][3] && q >= j + 0.9) got++;
            o += T(6, y - 20, "QoS " + i, K.fc(act ? K.HI : K.ON) + "font-size:15px;", "start") + K.R(54, y - 12, 20, 32, act ? K.HI : K.ON, "var(--surface)", 4) + K.R(236, y - 12, 20, 32, act ? K.HI : K.ON, "var(--surface)", 4) + L([[80, y + 4], [230, y + 4]], "var(--border)", 2);
            if (act && q > 0 && q < lane.length) { var e = lane[k], lim = e[2] ? Math.min(f, 0.5) : Math.min(1, f / 0.9), x = e[0] > 0 ? 92 + 126 * lim : 218 - 126 * lim, c = e[0] > 0 ? K.ELE : K.LO; if (e[2] && f > 0.5) o += L([[147, y - 4], [163, y + 12]], K.BAD, 4) + L([[163, y - 4], [147, y + 12]], K.BAD, 4); else o += K.R(x - 12, y - 6, 24, 20, c, c, 4, 1) + K.HEAD(K.f1(x + e[0] * 20), y + 4, e[0] > 0 ? "r" : "l", c); lbl = e[1] + (e[2] && f > 0.5 ? ": elveszett!" : e[1] === "újra" && f > 0.9 && i === 2 ? ": ezt már láttam" : ""); o += T(155, y + 34, lbl, e[2] && f > 0.5 ? K.fc(K.BAD) : K.MUT); }
            var done = u >= ST[i + 1] - 0.03; if (done || act) o += T(306, y + 10, got + "×", K.fc(done ? (i === 0 ? K.BAD : i === 1 ? "var(--sig2)" : K.HI) : K.ON) + "font-size:22px;");
            if (done && !act || done) o += T(155, y + 34, ["elveszett, senki sem tudja", "megjött, de kétszer", "pontosan egyszer"][i], K.fc(i === 0 ? K.BAD : i === 1 ? "var(--sig2)" : K.HI));
          });
          return o;
        } },
      will: { h: 246, secs: 14, still: 0.8, label: "Keep-alive és Last Will: amikor a hőmérő életjele elmarad, a broker elküldi a hőmérő előre letett utolsó üzenetét.",
        steps: [[0, "Csatlakozáskor a hőmérő letesz egy borítékot a brokernél: „Ha eltűnnék, mondd meg nekik!” Ez a Last Will."], [0.2, "Közben rendszeresen életjelet ad: „megvagyok”. Ez a keep-alive."], [0.5, "Kiesett. Nincs több életjel, a broker vár egy darabig."], [0.72, "Lejárt az idő. A broker felbontja a borítékot, és szétküldi: „a hőmérő kiesett”."]],
        draw: function (u, s) {
          var dead = u > 0.5, fire = u > 0.72, o = box(6, 76, 84, 50, "hőmérő", dead ? "" : "él", K.HI, !dead) + (dead ? L([[14, 82], [82, 120]], K.BAD, 4) + L([[82, 82], [14, 120]], K.BAD, 4) : "") + K.R(136, 56, 84, 92, fire ? K.BAD : K.ON, "var(--surface)", 10, 3) + T(178, 78, "broker", K.B) + box(262, 24, 74, 42, "telefon", "", K.ELE, fire && u > 0.82) + box(262, 134, 74, 42, "kijelző", "", K.ELE, fire && u > 0.82);
          o += L([[90, 101], [136, 101]], dead ? K.OFF : K.HI, 2.5, dead ? "stroke-dasharray:4 5;" : "") + L([[220, 101], [240, 101], [240, 45], [262, 45]], K.OFF, 2) + L([[240, 101], [240, 155], [262, 155]], K.OFF, 2);
          function env(x, y, c) { return K.R(x - 15, y - 10, 30, 20, c, "var(--bg)", 3, 2.5) + L([[x - 15, y - 9], [x, y + 3], [x + 15, y - 9]], c, 2); }
          if (u < 0.14) o += env(90 + 60 * K.clamp(u / 0.12, 0, 1), 101, K.LO); if (u >= 0.14 && !fire) o += env(178, 101, K.LO); if (u > 0.2 && !dead) { var f = (s * 0.9) % 1; o += '<path transform="translate(' + K.f1(94 + 34 * f) + ' 92)" d="M0 0 c-3 -6 -11 -3 -7 3 l7 8 l7 -8 c4 -6 -4 -9 -7 -3 z" style="fill:var(--bad)"/>'; }
          var w = dead ? K.clamp((u - 0.5) / 0.22, 0, 1) : 0; o += K.R(146, 124, 64, 10, K.OFF, null, 5, 1.5) + K.R(146, 124, Math.max(1, 64 * (1 - w)), 10, w > 0.7 ? K.BAD : K.HI, w > 0.7 ? K.BAD : K.HI, 5, 1) + T(178, 166, dead ? (fire ? "lejárt!" : "vár…") : "keep-alive óra", dead ? K.fc(fire ? K.BAD : K.ON) : K.MUT);
          if (fire) { var q = K.clamp((u - 0.73) / 0.1, 0, 1); if (q < 1) o += env(228 + 26 * q, 101 - 56 * q, K.BAD) + env(228 + 26 * q, 101 + 54 * q, K.BAD); else o += T(299, 84, "„kiesett!”", K.fc(K.BAD)) + T(299, 194, "„kiesett!”", K.fc(K.BAD)); }
          return o + T(170, 226, u < 0.2 ? "a boríték: Last Will" : dead ? (fire ? "a broker szól a feliratkozóknak" : "a hőmérő elhallgatott") : "megvagyok, megvagyok…", K.fc(fire ? K.BAD : dead ? K.ON : u < 0.2 ? K.LO : K.HI));
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["14"] = {
    id: "14",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-miert-uzenetkuldes", level: "alap", src: "MQ: 2, 4, 10; 02a: 44",
        title: "„Van már új adat? És most? És most?”",
        html:
          STORY(`<p>A kertedben ül egy hőmérő. Az adatára kíváncsi a telefonod, a fűtés, a nappali kijelzője, és jövő héten talán még valaki. Ha a hőmérőnek mindegyiket ismernie kellene, minden új eszköznél <strong>át kellene írni a programját</strong>.</p><p>A másik ötlet, hogy mindenki percenként megkérdezi: „Van új adat?” Olyan ez, mint a gyerek a hátsó ülésen: <strong>„Ott vagyunk már?”</strong></p>`) +
          `<h3>A folyton kérdezősködő</h3>` +
          "<p>Egy IoT-rendszerben akár több ezer vagy millió eszköz küld adatot egy központi szervernek. Egy ilyen rendszer nem egyetlen nagy (monolit) program, hanem többé-kevésbé független építőkockákból áll. Ezek eltérő technológiával készülnek, más-más fejlesztők írják őket, és eltérő az életciklusuk.</p>" +
          "<p>A kézenfekvő megoldás a <strong>távoli szolgáltatás elérése</strong> (például REST vagy gRPC): a szerver szabványos interfészen szolgáltatásokat kínál, a kliens pedig meghívja őket. Ennek két gyengéje van:</p>" +
          "<ul>" +
          "<li>A kliensnek <strong>ismernie kell a szervert</strong>: a résztvevők szorosan össze vannak kötve.</li>" +
          "<li>A szerver szempontjából ez alapvetően <strong>lekérdezéses (poll)</strong> modell. Ha a szerver felől kellene értesítést küldeni, azt rendszeres lekérdezéssel vagy egy visszirányú szolgáltatással lehet kiváltani.</li>" +
          "</ul>" +
          "<p>A cél ezért a <strong>laza csatolás</strong>: fejlesztéskor nem is tudjuk, ki fogja igénybe venni a szolgáltatásunkat, és az adat „termelője” nem tudja (nem is érdekli), ki lesz a „fogyasztója”. Ezt egy közvetítő szereplővel lehet elérni. Az IoT-ben erre szolgál például az <strong>MQTT</strong>.</p>" +
          THINK(`A hőmérséklet óránként egyszer változik, te percenként kérdezed. A kérdéseid hány százaléka felesleges?`, `Hatvanból ötvenkilenc, kb. <strong>98 %</strong>. Gombelemről élő eszköznél ez luxus. Jobb volna, ha a hőmérő szólna, amikor van miről.`) +
          SAY(`Az IoT-ben sok független eszköz cserél adatot. Közvetlen hívásnál a kliensnek ismernie kell a szervert, és folyton le kell kérdeznie. A cél a laza csatolás: a termelő nem tudja, ki lesz a fogyasztó. Ezt egy közvetítővel érjük el, erre szolgál az MQTT.`),
        keyPoints: [
          "Sok, egymástól független eszköz és szolgáltatás cserél adatot.",
          "Közvetlen hívásnál a kliensnek ismernie kell a szervert (szoros csatolás), és a működés lekérdezéses (poll).",
          "Cél a laza csatolás: a termelő nem tudja, ki lesz a fogyasztó."
        ]
      },
      {
        id: "alap-kozvetito", level: "alap", src: "MQ: 6; 02a: 45–46",
        title: "A gondnok és a hirdetőtábla",
        html:
          STORY(`A társasház földszintjén van egy hirdetőtábla rovatokkal, és egy gondnok, aki mindent tud. Mi lenne, ha a hőmérő <strong>csak neki</strong> szólna, és ő vinné tovább mindenkinek, akit érdekel?`) +
          `<h3>A hirdetőtábla</h3>` +
          "<p><em>Hasonlat:</em> képzelj el egy hirdetőtáblát, amely rovatokra van osztva, és egy gondnokot, aki kezeli. Aki hirdetni akar, odaadja a hirdetését a gondnoknak, és megmondja, melyik rovatba való. Nem kell tudnia, ki fogja olvasni. Aki egy rovat iránt érdeklődik, szól a gondnoknak, hogy arra a rovatra „előfizet”. Ettől kezdve a gondnok minden új hirdetést eljuttat hozzá. Az érdeklődőnek sem kell tudnia, ki tette ki a hirdetést.</p>" +
          LOOP("pubsub", `A hőmérő nem tudja, hányan figyelik. A kamera más témára iratkozott fel, ezért nem kapja meg.`) +
          "<p>Ez a <strong>közzététel–feliratkozás (publish/subscribe)</strong> modell. A gondnok szerepét a <strong>broker</strong> (közvetítő szerver) tölti be:</p>" +
          "<ul>" +
          "<li>A küldő és a fogadó teljesen független, nem is kell ismerniük egymást. Mindenkinek csak a brokert kell ismernie.</li>" +
          "<li>A küldő egy témába küld (publish), a fogadó onnan vár üzenetet (subscribe).</li>" +
          "<li>A küldőt és a fogadót <strong>időben is szétválasztja</strong>: amit valaki közzétett, arra az előfizető bármikor reagálhat.</li>" +
          "<li>Mivel a résztvevők között nincs sem fizikai, sem időbeli kötés, a modell nagyon jól skálázható, akár extrém nagy méretig.</li>" +
          "</ul>" +
          "<p>A hasonlat egy ponton sántít. Ha egy rovatra senki sem fizetett elő, a broker alapesetben nem teszi el a hirdetést: azt egyszerűen figyelmen kívül hagyja, és az elvész. (Egy kivételt, a megőrzött, retained üzenetet, később látunk.)</p>" +
          THINK(`Jövő héten veszel egy új kijelzőt. Mit kell átállítani a hőmérőn?`, `<strong>Semmit.</strong> Az új kijelző feliratkozik a brokernél, és kész. A hőmérő észre sem veszi. Ez a laza csatolás haszna.`) +
          SAY(`A publish/subscribe modellben a küldő egy témába publikál, a fogadó témára iratkozik fel, köztük a broker közvetít. A két fél nem ismeri egymást, csak a brokert, és időben is szét vannak választva. Ezért a modell nagyon jól skálázható.`),
        keyPoints: [
          "Publish/subscribe: a küldő témába publikál, a fogadó témára iratkozik fel, köztük a broker közvetít.",
          "A küldő és a fogadó nem ismeri egymást, csak a brokert; időben is szét vannak választva.",
          "A laza kötés miatt a modell nagyon jól skálázható.",
          "Ha egy témára senki sem iratkozott fel, az üzenet alapesetben elvész."
        ]
      },
      {
        id: "alap-topic", level: "alap", src: "MQ: 6, 22; 02a: 46, 49",
        title: "A rovat neve: a topic",
        html:
          STORY(`A gondnok asztalán ezer cetli. Honnan tudja, melyik kinek kell? Mindegyik tetején ott a <strong>rovat neve</strong>. Olyan, mint egy mappa elérési útja a gépeden.`) +
          `<h3>A cím, mint egy mappa</h3>` +
          "<p>A <strong>topic</strong> (téma) az a „rovat”, amelybe a küldő az üzenetet teszi, és amelyre a fogadó feliratkozik. Minden közzétett üzenetnek tartalmaznia kell egy topicot. A broker ez alapján dönti el, hogy az üzenetet kinek továbbítja, vagy figyelmen kívül hagyja.</p>" +
          "<p>A topic perjelekkel tagolt, faszerkezetű név, hasonlóan egy mappa elérési útjához. Egy kerti mérőrendszer egyik topicja például:</p>" +
          "<p><code>v1/sensors/garden/air/ground/temp</code></p>" +
          "<ul>" +
          "<li><code>v1</code>: a fa gyökere;</li>" +
          "<li><code>sensors</code>: a szenzoradatok ága;</li>" +
          "<li><code>garden</code>: a helyszín (kert; lehetne <code>greenhouse</code>, üvegház is);</li>" +
          "<li><code>air</code>: a közeg (levegő; a talaj <code>soil</code>);</li>" +
          "<li><code>ground</code>: a mérési magasság (talajszint; a 2 m-es magasság <code>h2m</code>);</li>" +
          "<li><code>temp</code>: a mért mennyiség (hőmérséklet; a relatív páratartalom <code>rh</code>).</li>" +
          "</ul>" +
          "<p>A kliensek topicokra és egész topic-ágakra iratkozhatnak fel, így nem kapnak több adatot, mint amennyit akarnak. Az üzenet tartalma (payload) bármilyen adat lehet, leggyakrabban JSON szöveg vagy bináris adat. A küldőnek és a fogadónak meg kell egyeznie az adatformátumban.</p>" +
          THINK(`Csak a kert adatai érdekelnek, az üvegházé nem. Kell mindegyik szenzorra külön feliratkozni?`, `<strong>Nem.</strong> Elég a kert ágára (v1/sensors/garden/…) feliratkozni, helyettesítő karakterrel. Minden megjön, ami alatta van.`) +
          SAY(`A topic az üzenet témája, perjelekkel tagolt, faszerkezetű név. Minden közzétett üzenetnek van topicja, a broker ez alapján dönti el, kinek továbbítja. Feliratkozni egyes topicokra vagy egész ágra is lehet. A tartalom formátuma szabad, leggyakrabban JSON vagy bináris adat.`),
        keyPoints: [
          "A topic az üzenet „címkéje”: minden közzétett üzenetnek van topicja.",
          "A topic perjelekkel tagolt fa, pl. v1/sensors/garden/air/ground/temp.",
          "Feliratkozni topicra és topic-ágra is lehet: a kliens csak azt kapja, amit kér.",
          "A tartalom formátuma szabad (leggyakrabban JSON vagy bináris), ebben a feleknek meg kell egyezniük."
        ]
      },
      // ============================== HALADÓ
      {
        id: "halado-mqtt-jellemzok", level: "halado", src: "02a: 44–46; MQ: 15, 17, 21; ZH: 12",
        title: "Mire találták ki az MQTT-t?",
        html:
          STORY(`Olajvezeték a sivatagban, műholdas kapcsolattal. Drága, lassú, és <strong>folyton megszakad</strong>. Ilyen helyre kellett egy protokoll, amely minden bájttal spórol, és nem omlik össze, ha elmegy a vonal.`) +
          `<h3>A legrosszabb vonalra tervezve</h3>` +
          "<p>Az <strong>MQTT</strong> neve az MQ Telemetry Transport rövidítése (másik kifejtésben Message Queuing Telemetry Transport). Publish/subscribe elvű, rendkívül egyszerű és könnyű (lightweight) üzenetküldő protokoll.</p>" +
          "<p><strong>Célja:</strong> korlátozott erőforrású eszközök kommunikációja <strong>kis sávszélességű, nagy késleltetésű vagy megbízhatatlan</strong> hálózatokon. Ezért robusztus. Eredetileg gép–gép (M2M) kommunikációra készült.</p>" +
          "<p><strong>Háttér:</strong> az MQTT sokáig az IBM belső, zárt protokollja volt, 2010-ben jogdíjmentes lett. Az OASIS konzorcium szabványosította (MQTT 3.1.1 és MQTT 5), a 3.1.1-es változat ISO szabvány is. Az internetes (TCP/IP) protokollok között szerepel, a HTTP-alapú protokollok, a WebSocket és a CoAP mellett; maga az MQTT TCP fölött fut.</p>" +
          "<h4>Alapvető jellemzők</h4>" +
          "<ul>" +
          "<li><strong>Leválasztja a küldőket a fogyasztókról:</strong> a feleket nem kell fizikai jellemzők alapján azonosítani.</li>" +
          "<li><strong>Időben független:</strong> egy közzétett üzenetet az előfizető bármikor elolvashat, és reagálhat rá.</li>" +
          "<li><strong>Jól skálázható:</strong> a fizikai és időbeli kötés hiánya miatt extrém nagy méretig.</li>" +
          "<li><strong>Adatformátum-független:</strong> a tartalomban (payload) bármilyen adat lehet, leggyakrabban JSON szöveg vagy bináris adat.</li>" +
          "<li><strong>Kis többletterhelésű (overhead)</strong> protokoll IoT-, mobil és beágyazott rendszerekhez.</li>" +
          "</ul>" +
          "<h4>Az MQTT 5 két újdonsága</h4>" +
          "<ul>" +
          "<li><strong>Megosztott feliratkozás (shared subscription):</strong> a korábbi változatokban egy közös feliratkozás minden kliense saját másolatot kapott az üzenetből. Megosztott feliratkozásnál a csoport tagjai felváltva (round-robin) kapják az üzeneteket. Ez terheléselosztás több fogyasztó között.</li>" +
          "<li><strong>Topic-álnév (topic alias):</strong> sok eszköz folyamatosan, nagy gyakorisággal küld kis üzeneteket, gyakran korlátozott energiával. Náluk az elküldött adat jelentős részét a hosszú topicnevek teszik ki. A topic-álnév a hosszú topicnevet egy egész számmal helyettesíti.</li>" +
          "</ul>" +
          "<h4>Az MQTT legfontosabb szolgáltatásai</h4>" +
          "<table><thead><tr><th>Szolgáltatás</th><th>Leírás</th></tr></thead><tbody>" +
          "<tr><td>Publish/subscribe modell</td><td>topic-alapú, laza kapcsolású kommunikáció</td></tr>" +
          "<tr><td>QoS-szintek</td><td>az üzenetkézbesítés megbízhatósági fokozatai</td></tr>" +
          "<tr><td>Retained üzenet</td><td>az utolsó üzenet megőrzése az új kliensek számára</td></tr>" +
          "<tr><td>Munkamenet (session) és Last Will</td><td>állapotkezelés, automatikus értesítés a lekapcsolódásról</td></tr>" +
          "<tr><td>Megosztott feliratkozás (v5)</td><td>terheléselosztás több fogyasztó között</td></tr>" +
          "<tr><td>Biztonság</td><td>TLS, hitelesítés, ACL</td></tr>" +
          "<tr><td>Helyettesítő karakterek (wildcard)</td><td>rugalmas topicszűrés</td></tr>" +
          "<tr><td>Könnyű protokoll</td><td>IoT-, mobil és beágyazott rendszerekhez optimalizálva</td></tr>" +
          "</tbody></table>" +
          THINK(`Miért jó, hogy az MQTT-t nem érdekli, mi van az üzenetben?`, `Mert így <strong>bármit</strong> küldhetsz vele: egy számot, JSON-t vagy képet. Ára is van: a feleknek maguknak kell megegyezniük a formátumban.`) +
          SAY(`Az MQTT egyszerű, könnyű, publish/subscribe elvű üzenetküldő protokoll. Célja a korlátozott erőforrású eszközök kommunikációja kis sávszélességű, nagy késleltetésű vagy megbízhatatlan hálózaton. TCP fölött fut. Leválasztja egymásról a feleket, időben független, jól skálázható és adatformátum-független.`),
        keyPoints: [
          "MQTT: egyszerű, könnyű publish/subscribe protokoll korlátozott eszközökhöz és kis sávszélességű, nagy késleltetésű, megbízhatatlan hálózatokhoz.",
          "Eredetileg M2M-re készült; IBM-protokoll, 2010 óta jogdíjmentes, OASIS- és ISO-szabvány; TCP/IP fölött fut.",
          "Leválasztja a feleket, időben független, jól skálázható, adatformátum-független.",
          "MQTT 5: megosztott feliratkozás (round-robin terheléselosztás) és topic-álnév (hosszú név helyett egész szám)."
        ]
      },
      {
        id: "halado-szereplok", level: "halado", src: "02a: 45–46, 49; MQ: 6, 10, 21–23; ZH: 12",
        title: "Ki kicsoda? Publisher, subscriber, broker",
        html:
          STORY(`A nappali kijelzője mutatja a kerti hőmérsékletet. De van rajta egy gomb is, amellyel a fűtést kapcsolod. Akkor most ő <strong>hallgató vagy beszélő</strong>?`) +
          `<h3>A három szerep</h3>` +
          "<p>A brokeren kívül minden résztvevő <strong>kliens</strong> (publisher vagy subscriber); a kommunikáció közepén a <strong>broker</strong> áll, amely a kliensek összekapcsolásáért és az adatok szűréséért felel.</p>" +
          "<ul>" +
          "<li><strong>Publisher</strong> (közzétevő, termelő, producer): az a kliens, amely üzenetet küld.</li>" +
          "<li><strong>Subscriber</strong> (előfizető, fogyasztó, consumer): az a kliens, amely üzenetet kap. Ugyanaz a kliens lehet mindkettő: ha üzenetet küld, publisher, ha üzenetet kap, subscriber.</li>" +
          "<li>Egy rendszerben sok termelő és sok fogyasztó lehet.</li>" +
          "<li><strong>Broker:</strong> összekapcsolja a klienseket és szűri az adatokat. Ismert brokerek például az EMQX, a Mosquitto és a RabbitMQ MQTT-bővítménye.</li>" +
          "</ul>" +
          "<h4>A szűrés három fajtája</h4>" +
          "<ul>" +
          "<li><strong>Téma szerinti szűrés (subject filtering):</strong> a kliensek topicokra és topic-ágakra iratkoznak fel, így nem kapnak több adatot, mint amennyit akarnak. Minden közzétett üzenetben van topic, a broker pedig vagy továbbküldi a feliratkozott klienseknek, vagy figyelmen kívül hagyja.</li>" +
          "<li><strong>Tartalom szerinti szűrés (content filtering):</strong> a broker megvizsgálhatja és szűrheti a közzétett adatot. A nem titkosított adatot tárolás vagy továbbküldés előtt kezelheti.</li>" +
          "<li><strong>Típus szerinti szűrés (type filtering):</strong> a feliratkozott kliens maga is szűrhet. A beérkező adatot értelmezi, majd tovább dolgozza fel, vagy figyelmen kívül hagyja.</li>" +
          "</ul>" +
          "<h4>Egy topicstruktúra a gyakorlatban</h4>" +
          "<p>Kerti és üvegházi mérőrendszer, faszerkezetben (a csúcsos zárójel egy tetszőleges, behelyettesítendő értéket jelöl, pl. garden vagy greenhouse):</p>" +
          "<ul>" +
          "<li><code>v1/</code>" +
          "<ul>" +
          "<li><code>sensors/</code> → <code>&lt;helyszín&gt;/</code> (garden, greenhouse, …)" +
          "<ul>" +
          "<li><code>air/</code> → <code>&lt;magasság&gt;/</code> (ground vagy h2m) → <code>temp</code>, <code>rh</code></li>" +
          "<li><code>soil/</code> → <code>&lt;mélység&gt;/</code> (d5cm, d10cm, …) → <code>temp</code>, <code>moisture</code></li>" +
          "</ul></li>" +
          "<li><code>status/</code> → <code>&lt;eszköz&gt;/_id</code></li>" +
          "<li><code>meta/</code>: leíró adatok</li>" +
          "</ul></li>" +
          "</ul>" +
          "<p>Ebből képzett topicok például: <code>v1/sensors/garden/air/h2m/temp</code>, <code>v1/sensors/garden/soil/d10cm/moisture</code>, <code>v1/sensors/greenhouse/air/h2m/temp</code>.</p>" +
          "<p>A <code>meta</code> ág a mérések leírását hordozza:</p>" +
          "<table><thead><tr><th>Cél</th><th>Példa</th></tr></thead><tbody>" +
          "<tr><td>Eszközazonosítás</td><td><code>v1/meta/device/&lt;device_id&gt;/info</code>: JSON formátumban, a helyszínnel együtt</td></tr>" +
          "<tr><td>Mérési pont leírása</td><td><code>v1/meta/&lt;helyszín&gt;/soil/d5cm/label</code>: olvasható név</td></tr>" +
          "<tr><td>Mérési mélység</td><td><code>v1/meta/&lt;helyszín&gt;/soil/d5cm/depth_cm</code></td></tr>" +
          "<tr><td>Mértékegységek</td><td><code>v1/meta/units/&lt;param&gt;</code>: pl. °C, %</td></tr>" +
          "<tr><td>Szenzorkalibráció</td><td><code>v1/meta/&lt;helyszín&gt;/soil/d5cm/calibration</code>: JSON, pl. {\"offset\": -0.3}</td></tr>" +
          "<tr><td>Címkék a grafikus felülethez</td><td><code>v1/meta/&lt;helyszín&gt;/display_name</code></td></tr>" +
          "</tbody></table>" +
          "<p>A helyettesítő karakterek (wildcard) rugalmas topicszűrést tesznek lehetővé.</p>" +
          TRY(`Válaszd ki, melyik szenzor publikáljon, állítsd be a feliratkozásokat, és kövesd, kihez jut el az üzenet:`) +
          THINK(`Mi hát a kijelző: publisher vagy subscriber?`, `<strong>Mindkettő.</strong> Amikor a hőmérsékletet kapja, subscriber, amikor a gombnyomást küldi, publisher. A szerep nem a dobozra van írva, hanem a pillanatra.`) +
          SAY(`A publisher üzenetet küldő, a subscriber üzenetet kapó kliens, és ugyanaz a kliens lehet mindkettő. Középen a broker áll: összekapcsolja a klienseket, és szűri az adatokat. A szűrés lehet téma, tartalom vagy típus szerinti. Az utóbbit maga a kliens végzi.`),
        widget: pubsubWidget,
        keyPoints: [
          "Publisher: üzenetet küldő kliens; subscriber: üzenetet kapó kliens; ugyanaz a kliens lehet mindkettő.",
          "A broker középen áll: összekapcsolja a klienseket és szűri az adatokat.",
          "Szűrés: téma szerint (broker), tartalom szerint (broker, csak nem titkosított adatnál), típus szerint (kliens).",
          "Jól tervezett topicfa: gyökér (v1), adatfajta (sensors, status, meta), helyszín, közeg, magasság/mélység, mennyiség."
        ]
      },
      {
        id: "halado-qos", level: "halado", src: "02a: 47; MQ: 18–19, 21",
        title: "Sima levél, ajánlott levél, aláírt átvétel",
        html:
          STORY(`Három dolgot postázol. Egy képeslapot: ha elveszik, <strong>kit érdekel</strong>. Egy számlát: <strong>muszáj</strong> odaérnie, akkor is, ha kétszer kapja meg. És egy átutalást: annak <strong>pontosan egyszer</strong> szabad megérkeznie.`) +
          `<h3>Három szint</h3><p>Nézd meg, mi történik, ha útközben elvész valami:</p>` +
          LOOP("qos", `Egyszerűsített rajz. A piros X az útközben elveszett csomag. Jobbra: hányszor jutott el az üzenet az alkalmazáshoz.`) +
          "<p>A <strong>szolgáltatásminőség (Quality of Service, QoS)</strong> szintje az üzenetkézbesítés megbízhatósági fokozatát adja meg. Az MQTT-ben három szint van:</p>" +
          "<table><thead><tr><th>Szint</th><th>Garancia</th><th>Működés</th></tr></thead><tbody>" +
          "<tr><td><strong>QoS 0</strong><br>nem garantált átvitel</td><td>legfeljebb egyszer (at most once)</td><td>A minimális szint. Legjobb szándékú (best effort) kézbesítés: a fogadó nem nyugtázza az üzenetet, a küldő nem próbálkozik újra.</td></tr>" +
          "<tr><td><strong>QoS 1</strong><br>garantált átvitel</td><td>legalább egyszer (at least once)</td><td>Garantálja, hogy az üzenet legalább egyszer megérkezik a fogadóhoz.</td></tr>" +
          "<tr><td><strong>QoS 2</strong><br>garantált szolgáltatás</td><td>pontosan egyszer (exactly once)</td><td>A legmagasabb szint: biztosítja, hogy az üzenet helyesen átment, és erről a küldő és a fogadó is tudomást szerez. Ritkábban használják, lassabb.</td></tr>" +
          "</tbody></table>" +
          "<p><strong>Miért fontos?</strong> A szint megválasztása kompromisszum. A QoS 0 a legegyszerűbb, de nem garantál semmit. A QoS 1 nem veszít üzenetet, viszont ugyanaz az üzenet többször is megérkezhet. A QoS 2 a legbiztosabb, de a leglassabb. Az MQTT nyugtázási és újraküldési mechanizmusa egyszerű, kliensoldali.</p>" +
          `<div data-widget></div>` +
          THINK(`Melyik szintet adnád: a) percenkénti hőmérséklet, b) „nyisd a kaput” parancs, c) „tűz van” riasztás?`, `a) <strong>QoS 0</strong>, jön helyette a következő. b) <strong>QoS 2</strong>, ha a kétszeri nyitás bajt okoz. c) <strong>QoS 1</strong>: inkább kétszer, mint egyszer sem.`) +
          SAY(`A QoS 0 legfeljebb egyszer kézbesít, nyugta és újraküldés nélkül. A QoS 1 legalább egyszer: nem vész el, de ismétlődhet. A QoS 2 pontosan egyszer: a legbiztosabb, de a leglassabb. A választás kompromisszum a megbízhatóság és a sebesség között.`),
        widget: qosWidget,
        keyPoints: [
          "QoS 0: legfeljebb egyszer; nincs nyugtázás, nincs újraküldés (best effort).",
          "QoS 1: legalább egyszer; nem vész el, de ismétlődhet.",
          "QoS 2: pontosan egyszer; a küldő és a fogadó is tudja, hogy átment; ritkább és lassabb.",
          "A szint választása a megbízhatóság és a sebesség közötti kompromisszum."
        ]
      },
      {
        id: "halado-mqtt-vs-mq", level: "halado", src: "02a: 45; MQ: 3, 6, 9, 15, 17–20",
        title: "A rádióadás és a sorszámos pult",
        html:
          STORY(`A rádióban bemondják a híreket: <strong>mindenki</strong> hallja, aki épp bekapcsolta. A postán sorszámot húzol: téged <strong>egyetlen</strong> ügyintéző szolgál ki, és addig vársz, amíg sorra kerülsz. Az MQTT a rádió, a klasszikus üzenetsor a posta.`) +
          `<h3>Nem ugyanaz a sor</h3>` +
          "<p>Az MQTT üzenetsoron alapuló kommunikáció, de <strong>nem klasszikus üzenetsor (message queue, MQ)</strong>. A klasszikus üzenetsor egy FIFO típusú sor. Ilyen rendszer például a RabbitMQ, a Kafka, a Redis MQ, a ZeroMQ és az IBM MQ. Ezek természetüknél fogva tárolják az üzeneteket. Az MQTT alapesetben nem: ha egy topicra senki sem iratkozott fel, az üzenetet a broker figyelmen kívül hagyja, és az elvész.</p>" +
          "<ul>" +
          "<li><strong>MQTT:</strong> könnyű, IoT-eszközökhöz való, valós idejű publish/subscribe protokoll.</li>" +
          "<li><strong>Klasszikus MQ:</strong> megbízható, tartós, szerveroldali feldolgozásra szánt üzenetközvetítő rendszer.</li>" +
          "</ul>" +
          "<table><thead><tr><th>Szempont</th><th>MQTT</th><th>Klasszikus MQ</th></tr></thead><tbody>" +
          "<tr><td>Alapfilozófia</td><td>könnyű, kis többletterhelésű protokoll, főleg IoT-eszközökhöz (kis sávszélesség, instabil kapcsolat)</td><td>nehézsúlyú, garantált kézbesítésű üzenetközvetítő (vállalati, szerveroldali kommunikáció)</td></tr>" +
          "<tr><td>Eredeti cél</td><td>gép–gép (M2M) kommunikáció</td><td>alkalmazás–alkalmazás kommunikáció, adatfeldolgozás, mikroszolgáltatások</td></tr>" +
          "<tr><td>Modell</td><td>publish–subscribe (topic-alapú)</td><td>queue–consumer (sor-alapú)</td></tr>" +
          "<tr><td>Ki kapja az üzenetet?</td><td>több előfizető is megkapja (broadcast)</td><td>egy fogyasztó dolgozza fel (terheléselosztás)</td></tr>" +
          "<tr><td>Tárolás</td><td>átmeneti, opcionális (QoS, retain, tartós munkamenet)</td><td>tartós, általában kötelező (lemez, nyugta, DLQ)</td></tr>" +
          "<tr><td>QoS 0 és QoS 1</td><td>van</td><td>–</td></tr>" +
          "<tr><td>Pontosan egyszeri kézbesítés</td><td>QoS 2 (ritka, lassabb)</td><td>van (pl. IBM MQ, Kafka tranzakciók)</td></tr>" +
          "<tr><td>Nyugtázás, újraküldés</td><td>egyszerű, kliensoldali</td><td>összetett (tranzakció, nyugta, DLQ)</td></tr>" +
          "<tr><td>Tipikus felhasználás</td><td>IoT, szenzoradatok, okoseszközök, mobil kliensek; eszköz → szerver adatküldés (telemetria)</td><td>mikroszolgáltatások, backend rendszerek, banki és vállalati folyamatok; szolgáltatás → szolgáltatás feldolgozás (üzleti logika)</td></tr>" +
          "</tbody></table>" +
          "<p>A DLQ (dead letter queue) a kézbesíthetetlen üzenetek sora: ha egy üzenet feldolgozása hibás, a klasszikus MQ újra kézbesíti, vagy ebbe a sorba teszi.</p>" +
          THINK(`Webáruház: minden rendelést pontosan egy raktárosnak kell összekészítenie. MQTT vagy klasszikus üzenetsor?`, `<strong>Klasszikus üzenetsor.</strong> Egy üzenetet egy fogyasztó dolgoz fel, és semmi sem veszhet el. MQTT-nél minden raktáros megkapná ugyanazt.`) +
          SAY(`Az MQTT könnyű, IoT-re szánt publish/subscribe protokoll: minden előfizető megkapja az üzenetet, a tárolás átmeneti és opcionális. A klasszikus üzenetsor tartósan tárol, és egy üzenetet egy fogyasztó dolgoz fel. Az MQTT tipikusan telemetriára, az üzenetsor szerveroldali feldolgozásra való.`),
        keyPoints: [
          "Az MQTT üzenetsoron alapul, de nem klasszikus MQ: könnyű, IoT-re szánt publish/subscribe protokoll.",
          "MQTT: topic-alapú, minden előfizető megkapja; klasszikus MQ: sor-alapú, egy fogyasztó dolgozza fel.",
          "MQTT-ben a tárolás átmeneti és opcionális (retain, tartós munkamenet); klasszikus MQ-ban tartós és általában kötelező.",
          "MQTT: telemetria eszközről szerverre; klasszikus MQ: üzleti logika szolgáltatások között."
        ]
      },
      // ============================== INTENZÍV
      {
        id: "intenziv-kapcsolatkezeles", level: "intenziv", src: "02a: 47–48; MQ: 19, 21",
        title: "Mi van, ha a hőmérő egyszer csak elhallgat?",
        html:
          STORY(`Három órája 21 fok van a kijelzőn. Szép idő? Vagy a hőmérő <strong>három órája halott</strong>? A csend a legveszélyesebb üzenet. A gondnoknak ezért van néhány trükkje.`) +
          `<h3>A kapcsolat élete</h3>` +
          "<p>Egy kliens kapcsolata három lépésből áll: <strong>csatlakozás (Connect)</strong>, ezalatt <strong>publikálás (Publish)</strong> és <strong>feliratkozás (Subscribe)</strong>, végül <strong>lekapcsolódás (Disconnect)</strong>.</p>" +
          LOOP("will", `Az életjel ritmusa csak szemléltetés, a valóságban beállítható.`) +
          "<h4>Keep-alive</h4>" +
          "<p>Bár az MQTT TCP-re épül, a kapcsolat megszakadhat, különösen vezeték nélküli szenzorhálózatban. Ezért az MQTT keep-alive (életjel-) rendszert használ. Ha a keep-alive időkorlátja lejár, az nem szabályos lekapcsolódásnak számít.</p>" +
          "<h4>Last Will (utolsó akarat, Last Will and Testament, LWT)</h4>" +
          "<ul>" +
          "<li>Opcionális szolgáltatás: egy üzenet, amelyet a kliens a <strong>csatlakozáskor</strong> ad meg.</li>" +
          "<li>Ha a kliens <strong>nem szabályosan</strong> kapcsolódik le a brokerről, a broker köteles ezt az üzenetet elküldeni az adott topicra feliratkozott összes többi kliensnek. Nem szabályos lekapcsolódás például a keep-alive időkorlát lejárta, egy I/O-hiba, vagy ha a kliens Disconnect nélkül zárja le a munkamenetet.</li>" +
          "<li>Így a többi kliens automatikus értesítést kap arról, hogy egy eszköz kiesett.</li>" +
          "</ul>" +
          "<h4>Retained (megőrzött) üzenet</h4>" +
          "<ul>" +
          "<li>A broker egy üzenetet korlátlan ideig megőrizhet: ez az utolsó üzenet megőrzése az új kliensek számára.</li>" +
          "<li>A megőrzött üzenetet a broker minden kliensnek elküldi, amely az adott topic-ágra feliratkozik, mégpedig azonnal.</li>" +
          "<li>Így egy új kliens várakozás nélkül megkapja egy frissen feliratkozott topic állapotát vagy jelzését.</li>" +
          "</ul>" +
          "<h4>Munkamenet (session) és állapotai az MQTT 5-ben</h4>" +
          "<p>A munkamenet az állapotkezelést szolgálja, és tartós munkamenetként (persistent session) a kapcsolat bontása után is megmaradhat. Állapotai:</p>" +
          "<ol>" +
          "<li><strong>Nincs munkamenet → munkamenet létezik (kapcsolódva):</strong> Connect; a broker válasza (Connack) SessionPresent = false.</li>" +
          "<li><strong>Kapcsolódva → lekapcsolódva:</strong> szabályos Disconnect vagy hálózati megszakadás (Network Break). A munkamenet ilyenkor is megmarad. Hálózati megszakadáskor a broker elküldi a Last Will üzenetet, <em>ha a Will nincs a munkamenet lejáratához kötve</em>.</li>" +
          "<li><strong>Lekapcsolódva → kapcsolódva:</strong> Connect cleanStart = false beállítással. A kliens a meglévő munkamenetét folytatja, a broker válasza SessionPresent = true.</li>" +
          "<li><strong>Lekapcsolódva → új munkamenet:</strong> Connect cleanStart = true beállítással. A régi munkamenet megszűnik, és új jön létre. A broker ekkor küldi el a Will üzenetet, <em>ha a Will a munkamenet lejáratához van kötve</em>.</li>" +
          "</ol>" +
          TRY(`Próbáld ki az állapotgépet, majd alul a retained üzenetet:`) +
          THINK(`Bekapcsolsz egy új kijelzőt. A hőmérő csak óránként küld. Üres lesz a képernyő egy órán át?`, `Nem, ha az utolsó mérés <strong>retained</strong>. A broker megőrizte, és a feliratkozás pillanatában átadja.`) +
          SAY(`A kapcsolat csatlakozásból, publikálásból vagy feliratkozásból és lekapcsolódásból áll. A keep-alive kideríti, ha megszakadt. A Last Will egy előre megadott üzenet, amelyet a broker nem szabályos lekapcsolódáskor küld el. A retained üzenetet az új feliratkozó azonnal megkapja. A tartós munkamenet újracsatlakozáskor folytatódik.`),
        widget: lifeWidget,
        keyPoints: [
          "A kapcsolat: Connect → Publish/Subscribe → Disconnect; a keep-alive segít kideríteni, ha a kapcsolat megszakadt.",
          "Last Will: csatlakozáskor megadott üzenet, amelyet a broker nem szabályos lekapcsolódáskor elküld a topic feliratkozóinak.",
          "Retained: a broker megőrzi az utolsó üzenetet, és az új feliratkozó azonnal megkapja.",
          "cleanStart = false: a meglévő munkamenet folytatódik (SessionPresent = true); cleanStart = true: új munkamenet indul."
        ]
      },
      {
        id: "intenziv-megbizhatosag-biztonsag", level: "intenziv", src: "02a: 45, 47–49; MQ: 18–19, 21",
        title: "Megbízhatok benne? És ki olvashatja?",
        html:
          STORY(`Két kérdés, amelyet könnyű összekeverni. Az egyik: <strong>megérkezik-e</strong> az üzenet? A másik: <strong>ki láthatja</strong>, és ki küldhet? Ha a szomszéd is tud „nyisd a kaput” üzenetet küldeni, hiába megbízható a kézbesítés.`) +
          "<h4>Mitől megbízható a kézbesítés?</h4>" +
          "<p>Az MQTT-t megbízhatatlan hálózatokra tervezték, ezért több eszköze is a megbízható kézbesítést szolgálja:</p>" +
          "<ul>" +
          "<li><strong>TCP-alap:</strong> a protokoll TCP fölött fut, de a kapcsolat ettől még megszakadhat, főleg vezeték nélküli környezetben.</li>" +
          "<li><strong>Keep-alive:</strong> a megszakadt kapcsolat a keep-alive időkorlát lejártával kiderül.</li>" +
          "<li><strong>QoS-szintek:</strong> legfeljebb egyszer, legalább egyszer vagy pontosan egyszer.</li>" +
          "<li><strong>Retained üzenet:</strong> az új kliens azonnal megkapja az utolsó állapotot.</li>" +
          "<li><strong>Tartós munkamenet:</strong> cleanStart = false újracsatlakozáskor a munkamenet folytatódik.</li>" +
          "<li><strong>Last Will:</strong> a többi kliens értesül, ha egy eszköz nem szabályosan esett ki.</li>" +
          "</ul>" +
          "<p><strong>Korlátok:</strong> az MQTT nem klasszikus üzenetsor. A tárolás nála átmeneti és opcionális (retain, tartós munkamenet), nem kötelező. Ha egy topicra senki sem iratkozott fel, az üzenet elvész. A nyugtázás és az újraküldés egyszerű, kliensoldali. Nincs olyan összetett mechanizmus, mint a klasszikus MQ tranzakciói vagy kézbesíthetetlen üzenetek sora (DLQ).</p>" +
          "<h4>Biztonság</h4>" +
          "<p>Az MQTT biztonsági megoldásai:</p>" +
          "<ul>" +
          "<li><strong>Titkosított kommunikáció:</strong> TLS.</li>" +
          "<li><strong>Hitelesítés</strong> (authentication).</li>" +
          "<li><strong>Hozzáférés-szabályozás:</strong> ACL (access control list).</li>" +
          "</ul>" +
          "<h4>Tartalom szerinti szűrés</h4>" +
          "<p>Ez a biztonsági megoldásoktól külön szempont: a broker a közzétett adatot megvizsgálhatja és szűrheti, de a tartalom szerinti szűréshez az adatnak olvashatónak, vagyis <strong>nem titkosítottnak</strong> kell lennie.</p>" +
          THINK(`TLS-t bekapcsoltad, jelszó van, de bárki, aki belépett, bármelyik topicra írhat. Mi hiányzik?`, `Az <strong>ACL</strong>, vagyis a hozzáférés-szabályozás. A TLS elrejti az adatot, a hitelesítés megmondja, ki vagy, az ACL pedig azt, hogy <strong>mit szabad</strong> neked.`) +
          SAY(`A megbízhatóságot a TCP-alap, a keep-alive, a QoS-szintek, a retained üzenet, a tartós munkamenet és a Last Will szolgálja. Korlát, hogy feliratkozó nélkül az üzenet alapesetben elvész. A biztonság három eleme: TLS-titkosítás, hitelesítés és hozzáférés-szabályozás ACL-lel.`),
        keyPoints: [
          "Megbízhatóság: TCP, keep-alive, QoS 0/1/2, retained üzenet, tartós munkamenet, Last Will.",
          "Korlát: a tárolás átmeneti és opcionális; feliratkozó nélkül az üzenet alapesetben elvész (kivétel a retained üzenet, amelyet a broker megőriz, és a később feliratkozóknak elküld); egyszerű, kliensoldali nyugtázás.",
          "Biztonság: TLS (titkosított kommunikáció), hitelesítés, ACL (hozzáférés-szabályozás).",
          "Tartalom szerinti szűréshez az adatnak nem titkosítottnak kell lennie: a broker csak ilyet tud vizsgálni és szűrni."
        ]
      },
      {
        id: "intenziv-alkalmazasok", level: "intenziv", src: "02a: 45–47; MQ: 10, 14, 20–23",
        title: "Hol dolgozik a gondnok?",
        html:
          STORY(`Most fordítsd meg: nem az eszközhöz keresel szót, hanem a <strong>feladathoz eszközt</strong>. „Tudnom kell, ha kiesik.” „Az új képernyő se legyen üres.” Melyik szolgáltatás a válasz?`) +
          `<h3>Öt tipikus helyzet</h3>` +
          "<ul>" +
          "<li><strong>Szenzoradatok gyűjtése (telemetria):</strong> több ezer vagy millió eszköz küld adatot egy központi szervernek. A szenzorok MQTT-n publikálnak, például <code>/sensor/temperature</code> topicokra. A broker (pl. EMQX, Mosquitto, RabbitMQ MQTT-bővítmény) átveszi az üzeneteket, majd egy backend feldolgozó olvassa őket. A közvetítés célja, hogy ne vesszen el adat, ha a szerver túlterhelt.</li>" +
          "<li><strong>Okoseszközök és mobil kliensek:</strong> az MQTT jellemző felhasználási területe az IoT, a szenzoradatok, az okoseszközök és a mobil kliensek; az adat jellemzően eszközről szerverre megy.</li>" +
          "<li><strong>Korlátozott eszközök:</strong> sok eszköz nagy gyakorisággal küld kis üzeneteket, korlátozott energiával. Számukra fontos a kis többletterhelés, és a topic-álnév is az elküldött adatmennyiséget csökkenti.</li>" +
          "<li><strong>Állapot és kiesés jelzése:</strong> a retained üzenettel egy új kliens (pl. egy kijelző) azonnal megkapja a legutóbbi állapotot. A Last Will üzenettel a többiek értesülnek, ha egy eszköz váratlanul kiesett.</li>" +
          "<li><strong>Terheléselosztás:</strong> megosztott feliratkozással több feldolgozó felváltva kapja az üzeneteket.</li>" +
          "</ul>" +
          "<p><strong>Példa:</strong> egy kerti és üvegházi mérőrendszerben a levegő hőmérsékletét és páratartalmát talajszinten és 2 m-en, a talaj hőmérsékletét és nedvességét több mélységben mérik. Minden mérés saját topicra kerül (<code>v1/sensors/…</code>). Az eszközök állapota a <code>v1/status/…</code> ágon, a leíró adatok (helyszín, mértékegység, kalibráció, megjelenítési név) a <code>v1/meta/…</code> ágon érhetők el.</p>" +
          THINK(`Tíz feldolgozó program ugyanazt a témát figyeli, és mind a tíz feldolgozza ugyanazt az adatot. Mi a megoldás?`, `A <strong>megosztott feliratkozás</strong> (MQTT 5): a csoport tagjai felváltva kapják az üzeneteket, így megoszlik a terhelés.`) +
          SAY(`Az MQTT fő területe a telemetria: a szenzorok publikálnak, a broker átveszi, a háttérrendszer feldolgozza. Használják okoseszközökben és mobil kliensekben is. A legutóbbi állapothoz retained üzenetet, a kiesés jelzéséhez Last Willt, terheléselosztáshoz megosztott feliratkozást használunk.`),
        keyPoints: [
          "Fő terület: szenzoradatok, telemetria eszközről szerverre; okoseszközök, mobil kliensek.",
          "Szenzorok publikálnak, a broker átveszi, a backend feldolgozó olvassa.",
          "Retained a legutóbbi állapothoz, Last Will a kiesés jelzéséhez, megosztott feliratkozás a terheléselosztáshoz."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "02a: 44–49; MQ: 6, 10, 15, 17–23; ZH: 12",
        title: "Felelet-vázlat",
        html: `<p><strong>Fonal:</strong> gondnok és hirdetőtábla. „Van már új adat?” → rovat → képeslap, ajánlott, átutalás → ha elhallgat → ki láthatja</p>
<h3>1. Az MQTT célja</h3>
<ul class="draft">
<li>MQ Telemetry Transport: könnyű üzenetküldő protokoll</li>
<li>korlátozott eszközökhöz, rossz hálózatra: kis sávszélesség, nagy késleltetés, szakadozó vonal</li>
<li>eredetileg M2M; IBM, 2010-től jogdíjmentes, OASIS- és ISO-szabvány</li>
</ul>
<h3>2. Jellemzők, működési elv</h3>
<ul class="draft">
<li>TCP/IP fölött fut</li>
<li>leválasztja a feleket, időben független</li>
<li>jól skálázható, kis többletterhelés</li>
<li>adatformátum-független: JSON, bináris</li>
</ul>
<h3>3. Publish/subscribe</h3>
<ul class="draft">
<li>rajz: publisher → broker → több subscriber</li>
<li>a küldő és a fogadó nem ismeri egymást, csak a brokert</li>
<li>küldő: témára publikál; fogadó: témára iratkozik fel</li>
<li>nincs feliratkozó: az üzenet elvész (kivétel: retained)</li>
</ul>
<h3>4. Broker, publisher, subscriber</h3>
<ul class="draft">
<li><strong>publisher</strong>: üzenetet küldő kliens</li>
<li><strong>subscriber</strong>: üzenetet kapó kliens; egy kliens lehet mindkettő</li>
<li><strong>broker</strong>: középen, összekapcsol és szűr
<ul><li>téma szerint; tartalom szerint, ha az adat nem titkosított</li><li>típus szerint a kliens szűr</li></ul></li>
</ul>
<h3>5. Topicok</h3>
<ul class="draft">
<li>minden üzenetnek van topicja</li>
<li>perjellel tagolt fa: v1/sensors/garden/air/h2m/temp</li>
<li>feliratkozás topicra vagy ágra, helyettesítő karakterrel</li>
<li>MQTT 5: topic-álnév, megosztott feliratkozás</li>
</ul>
<h3>6. QoS-szintek</h3>
<ul class="draft">
<li><strong>0</strong>: legfeljebb egyszer; nincs nyugta, nincs újraküldés</li>
<li><strong>1</strong>: legalább egyszer; ismétlődhet</li>
<li><strong>2</strong>: pontosan egyszer; biztos, de lassú, ritka</li>
<li>kompromisszum: megbízhatóság vagy sebesség</li>
</ul>
<h3>7. Kapcsolatkezelés</h3>
<ul class="draft">
<li>Connect → Publish / Subscribe → Disconnect</li>
<li>keep-alive: kiderül, ha megszakadt</li>
<li>Last Will: csatlakozáskor megadott üzenet, nem szabályos lekapcsolódáskor a broker küldi ki</li>
<li>retained: az utolsó üzenet, az új feliratkozó azonnal megkapja</li>
<li>munkamenet
<ul><li>cleanStart = false: folytatódik (SessionPresent = true)</li><li>cleanStart = true: új indul</li></ul></li>
</ul>
<h3>8. A kézbesítés megbízhatósága</h3>
<ul class="draft">
<li>TCP, keep-alive, QoS, retained, tartós munkamenet, Last Will</li>
<li>korlát: a tárolás átmeneti és opcionális
<ul><li>klasszikus üzenetsor: tartós tárolás, tranzakció, DLQ</li></ul></li>
</ul>
<h3>9. Biztonság</h3>
<ul class="draft">
<li>titkosított kommunikáció: TLS</li>
<li>hitelesítés: ki vagy</li>
<li>hozzáférés-szabályozás: ACL, mit szabad</li>
</ul>
<h3>10. IoT-alkalmazások</h3>
<ul class="draft">
<li>telemetria: szenzor → broker → háttérrendszer</li>
<li>okoseszközök, mobil kliensek</li>
<li>állapot: retained; kiesés: Last Will; terheléselosztás: megosztott feliratkozás</li>
<li>példa: kerti és üvegházi mérőrendszer</li>
</ul>
<h3>Le ne maradjon</h3>
<ul class="draft">
<li>a broker van középen</li>
<li>QoS 1: kétszer is megjöhet</li>
<li>az MQTT nem klasszikus üzenetsor</li>
</ul>`,
        keyPoints: ["Egy rajz: publisher, broker, subscriberek.", "QoS 0, 1, 2: legfeljebb, legalább, pontosan egyszer.", "TLS, hitelesítés, ACL."]
      }
    ],

    cards: [
      { level: "alap", q: "Mi a probléma a közvetlen (pl. REST) szolgáltatáseléréssel egy sok szereplős rendszerben?", a: "A kliensnek ismernie kell a szervert (szoros csatolás), és a működés alapvetően lekérdezéses (poll)." },
      { level: "alap", q: "Mit jelent a laza csatolás?", a: "Fejlesztéskor nem tudjuk, ki veszi igénybe a szolgáltatást: a termelő nem tudja (nem is érdekli), ki lesz a fogyasztó." },
      { level: "alap", q: "Mi a publish/subscribe modell lényege?", a: "A küldő egy témába (topic) publikál, a fogadó témára iratkozik fel; köztük a broker közvetít, a felek nem ismerik egymást, csak a brokert." },
      { level: "alap", q: "Milyen kétféle szétválasztást ad a publish/subscribe modell?", a: "Fizikait (a feleket nem kell fizikai jellemzők alapján közvetlenül azonosítani) és időbelit (a közzétett üzenetre az előfizető bármikor reagálhat)." },
      { level: "alap", q: "Mi a topic?", a: "Az üzenet témája: perjelekkel tagolt, faszerkezetű név; minden közzétett üzenetnek tartalmaznia kell." },
      { level: "alap", q: "Mi történik egy üzenettel, ha a topicjára senki sem iratkozott fel?", a: "A broker figyelmen kívül hagyja, és az üzenet elvész (kivéve, ha retained üzenetként megőrzi)." },
      { level: "halado", q: "Mit jelent az MQTT rövidítés?", a: "MQ Telemetry Transport (másik kifejtésben Message Queuing Telemetry Transport)." },
      { level: "halado", q: "Milyen hálózatokra tervezték az MQTT-t?", a: "Kis sávszélességű, nagy késleltetésű vagy megbízhatatlan hálózatokra, korlátozott erőforrású eszközökhöz." },
      { level: "halado", q: "Ki fejlesztette az MQTT-t, és milyen szabvány?", a: "Az IBM belső, zárt protokollja volt; 2010-ben jogdíjmentes lett. OASIS-szabvány (3.1.1 és 5), a 3.1.1 ISO-szabvány is." },
      { level: "halado", q: "Milyen formátumú adat lehet egy MQTT-üzenetben?", a: "Bármilyen; leggyakrabban JSON szöveg vagy bináris adat. A küldőnek és a fogadónak meg kell egyeznie a formátumban." },
      { level: "halado", q: "Mikor publisher és mikor subscriber egy MQTT-kliens?", a: "Ha üzenetet küld, publisher (termelő); ha üzenetet kap, subscriber (fogyasztó)." },
      { level: "halado", q: "Mi a broker feladata?", a: "A kommunikáció közepén összekapcsolja a klienseket és szűri az adatokat." },
      { level: "halado", q: "Mi a téma, a tartalom és a típus szerinti szűrés?", a: "Téma: a broker a topic alapján továbbít vagy figyelmen kívül hagy. Tartalom: a broker vizsgálja a nem titkosított adatot. Típus: a kliens maga szűri a beérkező adatot." },
      { level: "halado", q: "Mit garantál a QoS 0?", a: "Legfeljebb egyszeri kézbesítést (best effort): nincs nyugtázás, nincs újraküldés." },
      { level: "halado", q: "Mit garantál a QoS 1?", a: "Hogy az üzenet legalább egyszer megérkezik a fogadóhoz (akár többször is)." },
      { level: "halado", q: "Mit garantál a QoS 2?", a: "Pontosan egyszeri kézbesítést: a küldő és a fogadó is tudomást szerez róla, hogy az üzenet helyesen átment. Ritkább, lassabb." },
      { level: "halado", q: "Mi a megosztott feliratkozás (shared subscription, MQTT 5)?", a: "A közös feliratkozás tagjai nem mind kapnak másolatot, hanem felváltva (round-robin) kapják az üzeneteket: terheléselosztás." },
      { level: "halado", q: "Mi a topic-álnév (topic alias, MQTT 5)?", a: "A hosszú topicnevet egy egész számmal helyettesíti, hogy a gyakran küldő, korlátozott energiájú eszközök kevesebb adatot küldjenek." },
      { level: "halado", q: "Miben különbözik az MQTT a klasszikus üzenetsortól az üzenet címzettjeit illetően?", a: "MQTT-ben több előfizető is megkapja (broadcast); klasszikus MQ-ban egy fogyasztó dolgozza fel (terheléselosztás)." },
      { level: "intenziv", q: "Mi a Last Will (LWT)?", a: "Opcionális üzenet, amelyet a kliens csatlakozáskor ad meg; nem szabályos lekapcsolódáskor a broker elküldi a topic összes többi feliratkozójának." },
      { level: "intenziv", q: "Mi számít nem szabályos lekapcsolódásnak?", a: "Például a keep-alive időkorlát lejárta, egy I/O-hiba, vagy ha a kliens Disconnect nélkül zárja le a munkamenetet." },
      { level: "intenziv", q: "Mi a retained üzenet?", a: "A broker által korlátlan ideig megőrzött utolsó üzenet, amelyet minden új feliratkozó azonnal megkap." },
      { level: "intenziv", q: "Mi történik Connect cleanStart = false beállításnál lekapcsolt munkamenet után?", a: "A kliens a meglévő munkamenetét folytatja; a broker válasza SessionPresent = true." },
      { level: "intenziv", q: "Mi történik Connect cleanStart = true beállításnál?", a: "A régi munkamenet megszűnik, és új jön létre; ha a Will a munkamenet lejáratához van kötve, a broker ekkor küldi el." },
      { level: "intenziv", q: "Milyen biztonsági megoldásai vannak az MQTT-nek?", a: "TLS (titkosított kommunikáció), hitelesítés és ACL (hozzáférés-szabályozás)." },
      { level: "intenziv", q: "Mi az MQTT tipikus IoT-alkalmazása?", a: "Szenzoradatok gyűjtése, telemetria eszközről szerverre: a szenzorok publikálnak, a broker átveszi, a backend feldolgozó olvassa; okoseszközök, mobil kliensek." }
    ],

    quiz: [
      { level: "alap", q: "Mit kell ismernie a küldőnek a publish/subscribe modellben?", options: ["A fogadók címét", "Csak a brokert", "A fogadók számát", "A fogadók életciklusát"], answer: 1, explain: "A küldő és a fogadó nem ismeri egymást; mindenkinek csak a brokert kell ismernie." },
      { level: "alap", q: "Mit tartalmaz kötelezően minden közzétett MQTT-üzenet?", options: ["A fogadó címét", "Egy időbélyeget", "Egy JSON-objektumot", "Egy topicot"], answer: 3, explain: "Minden közzétett üzenetnek tartalmaznia kell egy topicot; a broker ez alapján továbbít." },
      { level: "alap", q: "Mi történik alapesetben az üzenettel, ha a topicjára senki sem iratkozott fel?", options: ["A broker sorba teszi, amíg jön feliratkozó", "Visszaküldi a küldőnek", "A broker figyelmen kívül hagyja, és elvész", "Minden kliensnek elküldi"], answer: 2, explain: "Feliratkozó nélkül a broker figyelmen kívül hagyja az üzenetet; kivétel a retained üzenet." },
      { level: "alap", q: "Miért skálázható jól a publish/subscribe modell?", options: ["Mert a felek között nincs fizikai és időbeli kötés", "Mert kizárólag UDP-t használ és nem épít kapcsolatot", "Mert a broker minden üzenetet örökre eltárol", "Mert egy topicra mindig csak egy fogyasztó iratkozhat fel"], answer: 0, explain: "A fizikai és időbeli kötés hiánya miatt a modell extrém nagy méretig skálázható." },
      { level: "halado", q: "Milyen hálózatokra tervezték az MQTT-t?", options: ["Nagy sávszélességű, kis késleltetésű, megbízható adatközponti hálózatokra", "Csak vezetékes, determinisztikus ipari terepbusz-hálózatokra", "Kizárólag 5G-hálózatokra, nagy sávszélességű mobilszolgáltatáshoz", "Kis sávszélességű, nagy késleltetésű vagy megbízhatatlan hálózatokra"], answer: 3, explain: "Az MQTT korlátozott eszközökhöz, kis sávszélességű, nagy késleltetésű vagy megbízhatatlan hálózatokra készült." },
      { level: "halado", q: "Melyik állítás igaz az MQTT-kliensre?", options: ["Vagy csak publisher, vagy csak subscriber lehet", "Ha üzenetet küld, publisher; ha kap, subscriber", "A broker is kliens", "Csak egy publisher lehet a rendszerben"], answer: 1, explain: "A szerepet az adja, mit csinál: küldéskor publisher, fogadáskor subscriber; sok termelő és fogyasztó lehet." },
      { level: "halado", q: "Melyik szűrést végzi maga a feliratkozott kliens?", options: ["Téma szerinti", "Tartalom szerinti", "Típus szerinti", "Egyiket sem"], answer: 2, explain: "A típus szerinti szűrésnél a kliens értelmezi a beérkező adatot, és feldolgozza vagy figyelmen kívül hagyja." },
      { level: "halado", q: "Melyik QoS-szint jelent legfeljebb egyszeri kézbesítést nyugtázás és újraküldés nélkül?", options: ["QoS 0", "QoS 1", "QoS 2", "QoS 3"], answer: 0, explain: "A QoS 0 legjobb szándékú (best effort) kézbesítés: nincs nyugta, nincs újraküldés." },
      { level: "halado", q: "Melyik QoS-szinten fordulhat elő, hogy ugyanaz az üzenet többször érkezik meg?", options: ["QoS 0", "QoS 1", "QoS 2", "Egyiken sem"], answer: 1, explain: "A QoS 1 garanciája „legalább egyszer”: nem vész el, de ismétlődhet." },
      { level: "halado", q: "Mire szolgál a topic-álnév (MQTT 5)?", options: ["Titkosítja a topicot", "Több topicot egy névvel jelöl a feliratkozáshoz", "A broker nevét rövidíti", "A hosszú topicnevet egész számmal helyettesíti"], answer: 3, explain: "A gyakran küldő, korlátozott energiájú eszközöknél a hosszú topicnevek sok adatot jelentenek; az álnév ezt csökkenti." },
      { level: "halado", q: "Mi a klasszikus üzenetsor jellemzője az MQTT-vel szemben?", options: ["Topic-alapú broadcast, minden feliratkozó megkapja", "Nincs tárolás, az üzenet elvész, ha éppen nincs fogadó", "Sor-alapú, egy fogyasztó dolgozza fel az üzenetet", "QoS 0 szintű, nyugtázás nélküli kézbesítés"], answer: 2, explain: "A klasszikus MQ queue–consumer modell: egy fogyasztó dolgozza fel (terheléselosztás), tartós tárolással." },
      { level: "intenziv", q: "Mikor küldi el a broker a Last Will üzenetet?", options: ["Nem szabályos lekapcsolódáskor, pl. keep-alive időkorlát lejártakor", "Minden szabályos Disconnect után, amikor a kliens kijelentkezik", "Minden publikáláskor, amikor a topicra új üzenet érkezik", "Csak a kliens kérésére, külön Publish üzenettel, a bontás előtt"], answer: 0, explain: "Az LWT-t a broker nem szabályos lekapcsolódáskor köteles elküldeni a topic többi feliratkozójának." },
      { level: "intenziv", q: "Mikor adja meg a kliens a Last Will üzenetet?", options: ["A lekapcsolódáskor", "A csatlakozáskor", "Minden feliratkozáskor", "Soha, a broker állítja elő"], answer: 1, explain: "Az LWT-t a kliens a csatlakozási fázisban adja meg." },
      { level: "intenziv", q: "Mit kap egy új feliratkozó, ha a topicon van retained üzenet?", options: ["Semmit a következő publikálásig", "A topic összes korábbi üzenetét", "Csak a Last Will üzenetet", "Azonnal megkapja a megőrzött üzenetet"], answer: 3, explain: "A retained üzenetet a broker azonnal elküldi minden új feliratkozónak." },
      { level: "intenziv", q: "Lekapcsolt munkamenet után a kliens cleanStart = false beállítással csatlakozik. Mi történik?", options: ["Új munkamenet jön létre, SessionPresent = false", "A broker elutasítja", "A meglévő munkamenet folytatódik, SessionPresent = true", "A broker elküldi a Last Will-t"], answer: 2, explain: "cleanStart = false: a kliens a meglévő munkamenetét folytatja, a broker válasza SessionPresent = true." },
      { level: "intenziv", q: "Melyik az MQTT biztonsági megoldásainak helyes felsorolása?", options: ["Csak a QoS 2", "TLS, hitelesítés, ACL", "Last Will és retained", "Topic-álnév és wildcard"], answer: 1, explain: "TLS a titkosított kommunikációhoz, hitelesítés, ACL a hozzáférés-szabályozáshoz." },
      { level: "intenziv", q: "Milyen adatot tud a broker tartalom szerint vizsgálni és szűrni?", options: ["Csak a nem titkosítottat", "Csak a titkosítottat", "Mindent", "Semmit"], answer: 0, explain: "A tartalom szerinti szűrésnél a broker a nem titkosított adatot tudja kezelni tárolás vagy továbbküldés előtt." },
      { level: "intenziv", q: "Melyik az MQTT tipikus felhasználása?", options: ["Banki tranzakciók DLQ-val", "Szolgáltatás → szolgáltatás üzleti logika", "Eszköz → szerver telemetria, szenzoradatok", "Nagy fájlok tartós archiválása"], answer: 2, explain: "Az MQTT jellemző területe az IoT, a szenzoradatok, az okoseszközök és a mobil kliensek: telemetria eszközről szerverre." }
    ],

    sources: [
      "Szenzorhálózatok, IoT rendszerek – Második előadás (IoT-ea-02a), 44–49. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Üzenetsorok – Message Queues (MQ.pdf), 2–23. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Hallgatói ZH-jegyzet, 12. pont; kivonat: docs/forras/ZH-jegyzet.md"
    ]
  };
})();

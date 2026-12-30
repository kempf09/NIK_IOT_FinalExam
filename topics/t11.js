/* Topic 11 – IoT fogalma és referenciaarchitektúra. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NIXSI1IBNE.md only (decks 01 = IoT-ea-01-v2, 02a = IoT-ea-02a slides 1–10). */
(function () {
  "use strict";

  // ---------------------------------------------------------------- helpers
  var SVGNS = "http://www.w3.org/2000/svg";
  var uid = 0;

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

  var CSS =
    ".t11w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t11w *{box-sizing:border-box}" +
    ".t11w .t11-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t11w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t11w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t11w button:disabled{opacity:.45;cursor:not-allowed}" +
    ".t11w svg{display:block;width:100%;max-width:560px;height:auto;margin:0 auto}" +
    ".t11w svg text{fill:var(--text);font-size:14px;font-family:inherit;pointer-events:none}" +
    ".t11w svg .t11-sm{font-size:14px;fill:var(--muted)}" +
    ".t11w svg.t11-big text{font-size:15px}" +
    ".t11w svg.t11-big text.t11-sm{font-size:14px}" +
    ".t11w svg .t11-node rect,.t11w svg .t11-node circle.t11-bg{fill:var(--surface);stroke:var(--border);stroke-width:1.5}" +
    ".t11w svg .t11-node.t11-on rect,.t11w svg .t11-node.t11-on circle.t11-bg{stroke:var(--accent);stroke-width:3}" +
    ".t11w svg .t11-node.t11-sel rect{fill:var(--accent)}" +
    ".t11w svg .t11-node.t11-sel text{fill:var(--surface);font-weight:700}" +
    ".t11w svg .t11-node.t11-dim{opacity:.6}" +
    ".t11w svg .t11-tap{cursor:pointer}" +
    ".t11w svg .t11-tap:focus{outline:none}" +
    ".t11w svg .t11-tap:focus-visible rect{stroke:var(--accent);stroke-width:3;stroke-dasharray:4 2}" +
    ".t11w svg .t11-edge{stroke:var(--muted);stroke-width:1.5;fill:none}" +
    ".t11w svg .t11-edge.t11-on{stroke:var(--accent);stroke-width:3}" +
    ".t11w svg .t11-edge.t11-dim{opacity:.35}" +
    ".t11w svg .t11-up{stroke:var(--sig1)}" +
    ".t11w svg .t11-down{stroke:var(--sig2)}" +
    ".t11w svg .t11-dot{stroke:var(--surface);stroke-width:2}" +
    ".t11w .t11-box{border:1px solid var(--border);border-radius:10px;padding:8px 10px;background:var(--surface);margin:8px 0;min-width:0;overflow-wrap:anywhere}" +
    ".t11w .t11-box h4{margin:0 0 4px;font-size:16px}" +
    ".t11w svg .t11-pl{font-size:12.5px}" +
    ".t11w .t11-box ul{margin:4px 0;padding-left:20px}" +
    ".t11w .t11-cap{min-height:6.2em}" +
    ".t11w .t11-tag{display:inline-block;font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;border:1px solid currentColor;margin:0 6px 4px 0}" +
    ".t11w .t11-tag.t11-tu{color:var(--sig1)}" +
    ".t11w .t11-tag.t11-td{color:var(--sig2)}" +
    ".t11w .t11-tag.t11-ts{color:var(--muted)}" +
    ".t11w .t11-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t11w .t11-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}" +
    ".t11w .t11-grid button{width:100%;font-size:14px;padding:6px 4px}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t11w" });
    el.appendChild(r);
    return r;
  }
  function btn(label, onclick) { return h("button", { type: "button", onclick: onclick, text: label }); }
  // multi-line centred SVG label
  function label(x, y, lines, cls, lh) {
    lh = lh || 16;
    var t = sv("text", { x: x, y: y - (lines.length - 1) * lh / 2, "text-anchor": "middle", "dominant-baseline": "middle", class: cls || null });
    lines.forEach(function (s, i) { t.appendChild(sv("tspan", { x: x, dy: i === 0 ? 0 : lh, text: s })); });
    return t;
  }
  function markers(svg, id) {
    var defs = sv("defs");
    [["n", "var(--muted)"], ["a", "var(--accent)"], ["u", "var(--sig1)"], ["d", "var(--sig2)"]].forEach(function (m) {
      defs.appendChild(sv("marker", { id: id + m[0], viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 8, markerHeight: 8, markerUnits: "userSpaceOnUse", orient: "auto-start-reverse" },
        sv("path", { d: "M0,0 L10,5 L0,10 z", style: "fill:" + m[1] })));
    });
    svg.appendChild(defs);
  }

  /* Generic step animation: a dot travels from step.a to step.b; captions in HTML.
     cfg: { svg, nodes:{id:g}, steps:[{a:[x,y], b:[x,y], hi:[ids], dir:'up'|'down'|'', tag, title, text}], dur, intro } */
  function flowPlayer(r, ctx, cfg) {
    var steps = cfg.steps, idx = -1, raf = 0, timer = 0, playing = false, t0 = 0;
    var dot = sv("circle", { r: 8, class: "t11-dot", style: "fill:var(--accent);display:none" });
    cfg.svg.appendChild(dot);
    var cap = h("div", { class: "t11-box t11-cap", "aria-live": "polite" });
    var bPlay = btn("▶ Lejátszás", function () { touch(ctx); playing ? pause() : play(); });
    var bStep = btn("Lépés ›", function () { touch(ctx); pause(); go(idx + 1); });
    var bBack = btn("‹ Vissza", function () { touch(ctx); pause(); go(idx - 1); });
    var bReset = btn("↺ Újra", function () { touch(ctx); pause(); go(-1); });
    r.appendChild(h("div", { class: "t11-row" }, [bPlay, bBack, bStep, bReset]));
    r.appendChild(cap);

    function place(p) { dot.setAttribute("cx", p[0]); dot.setAttribute("cy", p[1]); }
    function render() {
      Object.keys(cfg.nodes).forEach(function (k) { cfg.nodes[k].classList.remove("t11-on"); });
      clear(cap);
      bBack.disabled = idx < 0; bStep.disabled = idx >= steps.length - 1;
      if (idx < 0) {
        dot.style.display = "none";
        cap.appendChild(h("p", { style: "margin:0", text: cfg.intro }));
        return;
      }
      var s = steps[idx];
      (s.hi || []).forEach(function (k) { if (cfg.nodes[k]) cfg.nodes[k].classList.add("t11-on"); });
      dot.style.display = "";
      dot.style.fill = s.dir === "down" ? "var(--sig2)" : s.dir === "up" ? "var(--sig1)" : "var(--accent)";
      var tags = h("div", null, [h("span", { class: "t11-tag t11-ts", text: (idx + 1) + " / " + steps.length })]);
      if (s.tag) tags.appendChild(h("span", { class: "t11-tag " + (s.dir === "down" ? "t11-td" : s.dir === "up" ? "t11-tu" : "t11-ts"), text: s.tag }));
      cap.appendChild(tags);
      cap.appendChild(h("h4", { text: s.title }));
      cap.appendChild(h("p", { style: "margin:0", text: s.text }));
    }
    function animate(s, done) {
      cancelAnimationFrame(raf);
      if (ctx.reducedMotion || !s.a || (s.a[0] === s.b[0] && s.a[1] === s.b[1])) { place(s.b); if (done) done(); return; }
      t0 = 0;
      function frame(ts) {
        if (!t0) t0 = ts;
        var k = Math.min(1, (ts - t0) / (cfg.dur || 900));
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        place([s.a[0] + (s.b[0] - s.a[0]) * e, s.a[1] + (s.b[1] - s.a[1]) * e]);
        if (k < 1) raf = requestAnimationFrame(frame); else if (done) done();
      }
      raf = requestAnimationFrame(frame);
    }
    function go(i, done) {
      idx = Math.max(-1, Math.min(steps.length - 1, i));
      render();
      if (idx >= 0) animate(steps[idx], done); else cancelAnimationFrame(raf);
    }
    function play() {
      if (idx >= steps.length - 1) go(-1);
      playing = true; bPlay.textContent = "⏸ Szünet"; bPlay.setAttribute("aria-pressed", "true");
      next();
    }
    function next() {
      if (!playing) return;
      if (idx >= steps.length - 1) { pause(); return; }
      go(idx + 1, function () { if (playing) timer = setTimeout(next, ctx.reducedMotion ? 2600 : 1900); });
    }
    function pause() {
      playing = false; clearTimeout(timer); cancelAnimationFrame(raf);
      if (idx >= 0) place(steps[idx].b);
      bPlay.textContent = "▶ Lejátszás"; bPlay.setAttribute("aria-pressed", "false");
    }
    go(-1);
    return function () { playing = false; clearTimeout(timer); cancelAnimationFrame(raf); };
  }
  function box(svg, nodes, id, x, y, w, hh, lines, sub) {
    var g = sv("g", { class: "t11-node" });
    g.appendChild(sv("rect", { x: x, y: y, width: w, height: hh, rx: 9 }));
    g.appendChild(label(x + w / 2, y + hh / 2 - (sub ? 8 : 0), lines));
    if (sub) g.appendChild(sv("text", { x: x + w / 2, y: y + hh - 12, "text-anchor": "middle", class: "t11-sm", text: sub }));
    svg.appendChild(g); nodes[id] = g;
    return g;
  }

  // ---------------------------------------------------------------- widget 1 (alap): a nulladik közelítés köre
  function loopWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 252", class: "t11-big", role: "img", "aria-label": "Világ, mérés, központi feldolgozás, beavatkozás" });
    var id = "t11m" + (++uid); markers(svg, id);
    var nodes = {};
    svg.appendChild(sv("line", { x1: 78, y1: 96, x2: 176, y2: 96, class: "t11-edge t11-up", "marker-end": "url(#" + id + "u)" }));
    svg.appendChild(sv("text", { x: 127, y: 84, "text-anchor": "middle", class: "t11-sm", text: "Mérés" }));
    svg.appendChild(sv("line", { x1: 176, y1: 150, x2: 78, y2: 150, class: "t11-edge t11-down", "marker-end": "url(#" + id + "d)" }));
    svg.appendChild(sv("text", { x: 127, y: 170, "text-anchor": "middle", class: "t11-sm", text: "Beavatkozás" }));
    svg.appendChild(sv("path", { d: "M42,72 L42,50", class: "t11-edge", style: "stroke-dasharray:5 4", "marker-end": "url(#" + id + "n)" }));
    [200, 297].forEach(function (x) {
      svg.appendChild(sv("line", { x1: x, y1: 182, x2: x, y2: 212, class: "t11-edge", "marker-start": "url(#" + id + "n)", "marker-end": "url(#" + id + "n)" }));
    });
    box(svg, nodes, "vilag", 6, 74, 72, 98, ["Világ"]);
    box(svg, nodes, "modell", 6, 6, 164, 42, ["Modell", "(domain tudás)"]);
    box(svg, nodes, "kozpont", 178, 46, 156, 134, ["Kiértékelés,", "elemzés,", "következtetés,", "akció", "[beavatkozás]"], "Config · History");
    box(svg, nodes, "user", 150, 214, 100, 34, ["Felhasználó"]);
    box(svg, nodes, "rendszer", 260, 214, 74, 34, ["Rendszer"]);
    r.appendChild(svg);
    var steps = [
      { a: [78, 96], b: [170, 96], hi: ["vilag", "kozpont"], dir: "up", tag: "mérés", title: "1. Mérés",
        text: "A világból mérés érkezik: a fizikai jelből adat lesz. Okosotthonban például a hőmérő megméri a szoba hőmérsékletét." },
      { a: [256, 113], b: [256, 113], hi: ["kozpont", "modell"], dir: "", tag: "feldolgozás", title: "2. Kiértékelés, elemzés",
        text: "A központ kiértékeli és elemzi az adatot. Ehhez a világ egy modelljét használja: a modell a világ egy nézete, a megoldandó problémához (feladathoz) igazodik, és domain tudás kell hozzá." },
      { a: [256, 113], b: [256, 113], hi: ["kozpont", "user", "rendszer"], dir: "", tag: "feldolgozás", title: "3. Következtetés, akció",
        text: "A központ következtetést von le, és akciót indít. Tárolja a beállításokat (Config) és a korábbi adatokat (History), és kétirányú kapcsolatban áll a felhasználóval és más rendszerekkel." },
      { a: [170, 150], b: [84, 150], hi: ["kozpont", "vilag"], dir: "down", tag: "beavatkozás", title: "4. Beavatkozás",
        text: "Ha a rendszer be is avatkozik, az adatból újra fizikai jel lesz, és ez visszahat a világra (például kinyit a radiátorszelep)." }
    ];
    return flowPlayer(r, ctx, { svg: svg, nodes: nodes, steps: steps, dur: 900,
      intro: "Nyomd meg a Lejátszás vagy a Lépés gombot! Kék pötty: mérés a világból. Narancs pötty: beavatkozás a világba." });
  }

  // ---------------------------------------------------------------- widget 2 (haladó): rétegböngésző
  var LAYERS = [
    { id: "dev", name: "devices", hu: "Végberendezések",
      tasks: ["Kapcsolat a „fizikai világgal”; az IoT megoldások kulcsfontosságú elemei", "Fizikai érzékelők és beavatkozók: fizikai jelet alakítanak elektromos jellé, adattá, és viszont", "„Klasszikus” szenzor (mikrovezérlőhöz illesztve) vagy „okos” szenzor (önmagában kapcsolódik a rendszerhez)"],
      ex: "lámpaoszlop, széf, teherautó, közlekedési lámpa, kamera, hőmérő, szélmalom, gyár",
      talks: "A fizikai világgal. Az átjáróval eszköz-kommunikáción (BT, BLE, ZigBee, LoRa) keresztül; ha az eszköz maga is képes szabványos és biztonságos IP-kommunikációra (WiFi, GSM), átjáró nélkül kapcsolódik a platformhoz." },
    { id: "gw", name: "gateways", hu: "Átjárók",
      tasks: ["A végberendezések és az IoT-platform közötti kapcsolat kialakítása, ha erre az eszköz nem képes", "Ennek oka: az eszközön nincs elegendő hardvererőforrás (CPU, memória, energia), vagy nincs megfelelő kommunikációs infrastruktúra", "Átjáró az IP világ és az eszköz-kommunikáció (BT, BLE, ZigBee, LoRa) között", "Opcionálisan peremszámítási (edge computing) képességek"],
      ex: "router, adótorony, parabolaantenna",
      talks: "Az eszközök felé az eszköz-kommunikációval (BT, BLE, ZigBee, LoRa), az IoT platform felé az IP világgal." },
    { id: "pl", name: "IoT platform", hu: "IoT-platform",
      tasks: ["A teljes IoT megoldás irányítása", "Kommunikáció a végpontokkal", "Adatáramlás biztosítása", "„Nyers” adatok összegyűjtése, tárolása", "Végponti eszközök menedzsmentje"],
      ex: "egy platform belső blokkjai: Message Router, Time-series Storage, Rule Engine, Device Manager, ReST API, Edge Interface, Microservices, Application and User Management",
      talks: "Kétirányú kapcsolatban áll a végberendezésekkel (things), az alkalmazásokkal és más rendszerekkel." },
    { id: "app", name: "applications", hu: "Alkalmazások",
      tasks: ["Üzleti logika megvalósítása", "Sok esetben nagyvállalati alkalmazásokhoz kapcsolódik (ERP, HIS stb.)", "Felhasználói felület, az adatok megjelenítése érthető formában"],
      ex: "naptár, táblázat, levél, ellenőrzőlista, trenddiagram",
      talks: "Az IoT platformmal, a felhasználóval (felhasználói felület) és nagyvállalati rendszerekkel (ERP, HIS)." }
  ];
  function layerWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 296", class: "t11-big", role: "img", "aria-label": "A négy elem: végberendezések, átjárók, IoT-platform, alkalmazások" });
    var id = "t11m" + (++uid); markers(svg, id);
    var nodes = {}, edges = [];
    var Y = [6, 84, 162, 240], X = 12, W = 176, HH = 48;
    LAYERS.forEach(function (L, i) {
      var g = sv("g", { class: "t11-node t11-tap", tabindex: 0, role: "button", "aria-label": L.hu });
      g.appendChild(sv("rect", { x: X, y: Y[i], width: W, height: HH, rx: 9 }));
      g.appendChild(label(X + W / 2, Y[i] + HH / 2 + 1, [({ dev: "Végberendezések", gw: "Átjárók", pl: "IoT-platform", app: "Alkalmazások" })[L.id]]));
      g.addEventListener("click", function () { touch(ctx); select(i); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touch(ctx); select(i); } });
      svg.appendChild(g); nodes[L.id] = g;
      if (i < 3) {
        var ln = sv("line", { x1: X + W / 2, y1: Y[i] + HH + 2, x2: X + W / 2, y2: Y[i + 1] - 2, class: "t11-edge", "marker-start": "url(#" + id + "n)", "marker-end": "url(#" + id + "n)" });
        svg.appendChild(ln); edges.push(ln);
        svg.appendChild(sv("text", { x: X + W / 2 + 12, y: Y[i] + HH + 19, class: "t11-sm", text: ["BLE, LoRa", "IP", ""][i] }));
      }
    });
    // device with its own IP connection -> platform (no gateway)
    var dir = sv("path", { d: "M190,30 C252,30 252,186 190,186", class: "t11-edge", style: "stroke-dasharray:5 4", "marker-start": "url(#" + id + "n)", "marker-end": "url(#" + id + "n)" });
    svg.appendChild(dir);
    svg.appendChild(label(284, 108, ["saját IP", "(WiFi, GSM)"], "t11-sm"));
    r.appendChild(svg);
    var btns = h("div", { class: "t11-grid" });
    var bl = LAYERS.map(function (L, i) {
      var b = h("button", { type: "button", "aria-pressed": "false", onclick: function () { touch(ctx); select(i); }, text: L.hu });
      btns.appendChild(b); return b;
    });
    r.appendChild(btns);
    var info = h("div", { class: "t11-box", "aria-live": "polite" });
    r.appendChild(info);
    function select(i) {
      var L = LAYERS[i];
      bl.forEach(function (b, j) { b.setAttribute("aria-pressed", String(i === j)); });
      LAYERS.forEach(function (M, j) {
        var on = j === i, nb = Math.abs(j - i) === 1 || (i === 0 && j === 2) || (i === 2 && j === 0);
        nodes[M.id].classList.toggle("t11-sel", on);
        nodes[M.id].classList.toggle("t11-on", nb);
        nodes[M.id].classList.toggle("t11-dim", !on && !nb);
      });
      edges.forEach(function (e, j) {
        var on = j === i || j === i - 1;
        e.classList.toggle("t11-on", on); e.classList.toggle("t11-dim", !on);
        e.setAttribute("marker-start", "url(#" + id + (on ? "a" : "n") + ")"); e.setAttribute("marker-end", "url(#" + id + (on ? "a" : "n") + ")");
      });
      var dOn = i === 0 || i === 2;
      dir.classList.toggle("t11-on", dOn); dir.classList.toggle("t11-dim", !dOn);
      dir.setAttribute("marker-start", "url(#" + id + (dOn ? "a" : "n") + ")"); dir.setAttribute("marker-end", "url(#" + id + (dOn ? "a" : "n") + ")");
      clear(info);
      info.appendChild(h("h4", { text: L.hu + " (" + L.name + ")" }));
      info.appendChild(h("strong", { text: "Feladatai:" }));
      info.appendChild(h("ul", null, L.tasks.map(function (t) { return h("li", { text: t }); })));
      info.appendChild(h("p", { style: "margin:4px 0" }, [h("strong", { text: "Példák: " }), L.ex]));
      info.appendChild(h("p", { style: "margin:4px 0" }, [h("strong", { text: "Kivel kapcsolódik: " }), L.talks]));
    }
    select(0);
    return function () {};
  }

  // ---------------------------------------------------------------- widget 3 (intenzív): mérés → kiértékelés → beavatkozás részletesen
  function measureWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 184", class: "t11-big", role: "img", "aria-label": "Mérés, kiértékelés és beavatkozás köre a világ fölött" });
    var id = "t11m" + (++uid); markers(svg, id);
    var nodes = {};
    svg.appendChild(sv("line", { x1: 100, y1: 54, x2: 118, y2: 54, class: "t11-edge", "marker-end": "url(#" + id + "n)" }));
    svg.appendChild(sv("line", { x1: 222, y1: 54, x2: 240, y2: 54, class: "t11-edge", "marker-end": "url(#" + id + "n)" }));
    svg.appendChild(sv("line", { x1: 53, y1: 128, x2: 53, y2: 82, class: "t11-edge t11-up", "marker-end": "url(#" + id + "u)" }));
    svg.appendChild(sv("line", { x1: 287, y1: 82, x2: 287, y2: 128, class: "t11-edge t11-down", "marker-end": "url(#" + id + "d)" }));
    box(svg, nodes, "meres", 6, 30, 94, 50, ["Mérés"]);
    box(svg, nodes, "kiert", 120, 30, 100, 50, ["Kiértékelés"]);
    box(svg, nodes, "beav", 240, 30, 94, 50, ["Beavat-", "kozás"]);
    box(svg, nodes, "vilag", 6, 130, 328, 48, ["Világ (fizikai jelek)"]);
    r.appendChild(svg);
    var T = { m: [53, 14], k: [170, 14], b: [287, 14] };
    var steps = [
      { a: [53, 128], b: [53, 90], hi: ["vilag", "meres"], dir: "up", tag: "mérés", title: "Fizikai jel → adat",
        text: "Analóg szenzornál közvetlenül mérünk: analóg jelet (ellenállás, feszültség) vagy impulzust (impulzusszám, impulzusszélesség). Digitális kimenetű szenzortól már adatot kapunk: RS-232, RS-485, I2C, SPI, CAN busz, 1Wire." },
      { a: T.m, b: T.m, hi: ["meres"], dir: "up", tag: "mérés", title: "Hihető a jel?",
        text: "Alapellenőrzés: logikai és fizikai határértékek, ehhez domain tudás kell. Sokszor több jellemzőt együtt kell vizsgálni (mikor forr a víz?). A mérés ismételhetőségéhez átlag vagy módusz használható." },
      { a: T.m, b: T.m, hi: ["meres"], dir: "up", tag: "mérés", title: "Szenzorkérdések",
        text: "Adatlap, méréshatár, pontosság, reagálási idő és késleltetés, hőmérsékletfüggés. A kalibráció időben változhat, ezért tárolni kell (NVRAM). A jelek időállandója eltér: lassan változó környezeti hőmérséklet vagy nagyon gyors vakufény." },
      { a: T.m, b: T.k, hi: ["meres", "kiert"], dir: "", tag: "idő", title: "Az idő szerepe",
        text: "A mért adatnak érvényességi ideje van (vezérlés, riasztás, gyűjtés), és számít a késleltetés is (felhő). A hiányzó adatok pótlása nem triviális. Sávszélesség miatt az adat „tömöríthető”: származtatott adatokat küldünk." },
      { a: T.k, b: T.k, hi: ["kiert"], dir: "", tag: "kiértékelés", title: "Kiértékelés, elemzés, következtetés, akció",
        text: "Az adat kiértékelése és elemzése a világ egy modelljén alapul (probléma, feladat, domain tudás). A beállítások (Config) és a korábbi adatok (History) is rendelkezésre állnak." },
      { a: T.k, b: T.k, hi: ["kiert", "meres", "beav"], dir: "", tag: "döntés", title: "Hol szülessen a döntés?",
        text: "A központban vagy a végeken, esetleg a kettő között. Szempontok: idő (késleltetés), rendelkezésre álló adatok, rendelkezésre álló erőforrások, függés. A döntés alapja a mért adat, és opcionálisan egyéb információ." },
      { a: T.k, b: T.b, hi: ["kiert", "beav"], dir: "down", tag: "beavatkozás", title: "Adat → fizikai jel",
        text: "A beavatkozás kimenete két állapotú, diszkrét vagy folytonos(nak tekinthető). Megvalósítás: bináris kimenet, PWM, DAC, illetve digitális parancsok." },
      { a: [287, 82], b: [287, 120], hi: ["beav", "vilag"], dir: "down", tag: "beavatkozás", title: "Autonóm működés",
        text: "A beavatkozás visszahat a világra, és a következő mérés innen indul. Kérdés, hogy a végpont tud-e autonóm módon, akár csökkentett módban működni, és mi történik hiba esetén." }
    ];
    return flowPlayer(r, ctx, { svg: svg, nodes: nodes, steps: steps, dur: 1000,
      intro: "8 lépés: a mérés, a kiértékelés és a beavatkozás részletei. Kék: mérés, narancs: beavatkozás." });
  }

  // ---------------------------------------------------------------- widget 4 (intenzív): egy IoT platform belső blokkjai
  var PB = {
    ms: { x: 8, y: 116, w: 86, h: 64, l: ["Micro-", "services"], n: "Microservices" },
    ts: { x: 8, y: 14, w: 86, h: 64, l: ["Time-series", "Storage &", "Data Mgmt"], n: "Time-series Storage and Data Management" },
    re: { x: 116, y: 14, w: 92, h: 64, l: ["Rule", "Engine"], n: "Rule Engine" },
    api: { x: 8, y: 218, w: 86, h: 64, l: ["ReST API", "Interface"], n: "ReST API Interface" },
    mr: { x: 116, y: 116, w: 92, h: 64, l: ["Message", "Router &", "Comm. Mgmt"], n: "Message Router & Communication Management" },
    dm: { x: 232, y: 14, w: 96, h: 64, l: ["Device", "Manager"], n: "Device Manager" },
    ei: { x: 116, y: 218, w: 92, h: 64, l: ["Edge", "Interface,", "Msg Broker,", "Msg Bus"], n: "Edge Interface, Message Broker, Message Bus" },
    aum: { x: 232, y: 116, w: 96, h: 166, l: ["Application", "and User", "Manage-", "ment"], n: "Application and User Management" }
  };
  // [a, b, kind]: "b" = kétirányú, "f" = csak a → b; API–EI: két külön, ellentétes nyíl
  var PE = [
    ["ms", "ts", "b"], ["ms", "mr", "b"], ["ms", "api", "b"], ["mr", "ts", "b"], ["re", "ts", "b"], ["mr", "re", "b"],
    ["re", "dm", "f"], ["dm", "aum", "b"], ["re", "aum", "b"], ["mr", "aum", "f"], ["mr", "ei", "b"], ["api", "ei", "f"], ["ei", "api", "f"], ["ei", "aum", "f"]
  ];
  function platformWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 388", role: "img", "aria-label": "Egy IoT platform belső blokkjai, koppintható blokkokkal" });
    var id = "t11m" + (++uid); markers(svg, id);
    svg.appendChild(sv("rect", { x: 4, y: 4, width: 332, height: 286, rx: 14, style: "fill:none;stroke:var(--muted);stroke-width:1.5" }));
    function c(k) { var b = PB[k]; return [b.x + b.w / 2, b.y + b.h / 2]; }
    function edgePath(a, b) {
      if (a === "api" && b === "ei") return "M94,240 L116,240";
      if (a === "ei" && b === "api") return "M116,262 L94,262";
      var A = PB[a], B = PB[b], ca = c(a), cb = c(b);
      // clip the centre-to-centre line to the box borders
      function clip(bx, from, to) {
        var dx = to[0] - from[0], dy = to[1] - from[1];
        var tx = dx ? (bx.w / 2) / Math.abs(dx) : Infinity, ty = dy ? (bx.h / 2) / Math.abs(dy) : Infinity;
        var t = Math.min(tx, ty);
        return [from[0] + dx * t, from[1] + dy * t];
      }
      if (b === "aum" && a === "mr") return "M208,164 L232,164";
      if (b === "aum" && a === "ei") return "M208,250 L232,250";
      var p1 = clip(A, ca, cb), p2 = clip(B, cb, ca);
      return "M" + p1[0].toFixed(1) + "," + p1[1].toFixed(1) + " L" + p2[0].toFixed(1) + "," + p2[1].toFixed(1);
    }
    var edgeEls = PE.map(function (e) {
      var p = sv("path", { d: edgePath(e[0], e[1]), class: "t11-edge", "marker-end": "url(#" + id + "n)", "marker-start": e[2] === "b" ? "url(#" + id + "n)" : null });
      svg.appendChild(p); return p;
    });
    var nodes = {};
    Object.keys(PB).forEach(function (k) {
      var b = PB[k];
      var g = sv("g", { class: "t11-node t11-tap", tabindex: 0, role: "button", "aria-label": b.n });
      g.appendChild(sv("rect", { x: b.x, y: b.y, width: b.w, height: b.h, rx: 8 }));
      g.appendChild(label(b.x + b.w / 2, b.y + b.h / 2, b.l, "t11-pl", 14));
      g.addEventListener("click", function () { touch(ctx); select(k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touch(ctx); select(k); } });
      svg.appendChild(g); nodes[k] = g;
    });
    // external band
    [60, 170, 280].forEach(function (x) {
      svg.appendChild(sv("line", { x1: x, y1: 294, x2: x, y2: 330, class: "t11-edge", "marker-start": "url(#" + id + "n)", "marker-end": "url(#" + id + "n)" }));
    });
    var band = sv("g", { class: "t11-node t11-tap", tabindex: 0, role: "button", "aria-label": "Végberendezések, alkalmazások, más rendszerek" });
    band.appendChild(sv("rect", { x: 4, y: 334, width: 332, height: 50, rx: 10 }));
    band.appendChild(label(60, 359, ["Végberen-", "dezések"]));
    band.appendChild(label(170, 359, ["Alkalmazások"]));
    band.appendChild(label(280, 359, ["Más", "rendszerek"]));
    band.addEventListener("click", function () { touch(ctx); select("ext"); });
    band.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touch(ctx); select("ext"); } });
    svg.appendChild(band); nodes.ext = band;
    r.appendChild(svg);
    var info = h("div", { class: "t11-box", "aria-live": "polite" });
    var bReset = btn("↺ Mind látszik", function () { touch(ctx); select(null); });
    r.appendChild(h("div", { class: "t11-row" }, [bReset]));
    r.appendChild(info);
    function select(k) {
      Object.keys(nodes).forEach(function (n) { nodes[n].classList.remove("t11-sel", "t11-on", "t11-dim"); });
      edgeEls.forEach(function (p, j) {
        var e = PE[j], on = k && (e[0] === k || e[1] === k);
        p.classList.toggle("t11-on", !!on); p.classList.toggle("t11-dim", !!k && !on);
        var m = "url(#" + id + (on ? "a" : "n") + ")";
        p.setAttribute("marker-end", m); if (e[2] === "b") p.setAttribute("marker-start", m);
      });
      clear(info);
      if (!k) {
        info.appendChild(h("p", { style: "margin:0", text: "Koppints egy blokkra: kiemelődnek a kapcsolatai, és lent látod őket a nyilak irányával. A ReST API és az Edge Interface között két ellentétes nyíl van." }));
        return;
      }
      if (k === "ext") {
        nodes.ext.classList.add("t11-sel");
        Object.keys(PB).forEach(function (n) { nodes[n].classList.add("t11-dim"); });
        info.appendChild(h("h4", { text: "Végberendezések, alkalmazások, más rendszerek" }));
        info.appendChild(h("p", { style: "margin:4px 0", text: "A platform alatti külön sáv. A platform és a sáv között három kétirányú nyíl van; az ábra nem jelöli, hogy ezek melyik belső blokkhoz futnak." }));
        return;
      }
      var b = PB[k], links = [];
      nodes[k].classList.add("t11-sel");
      Object.keys(nodes).forEach(function (n) { if (n !== k) nodes[n].classList.add("t11-dim"); });
      PE.forEach(function (e) {
        var other = e[0] === k ? e[1] : e[1] === k ? e[0] : null;
        if (!other) return;
        nodes[other].classList.remove("t11-dim"); nodes[other].classList.add("t11-on");
        var arrow = e[2] === "b" ? "↔" : e[0] === k ? "→" : "←";
        links.push(arrow + " " + PB[other].n);
      });
      info.appendChild(h("h4", { text: b.n }));
      info.appendChild(h("strong", { text: "Kapcsolatai:" }));
      info.appendChild(h("ul", null, links.map(function (t) { return h("li", { text: t }); })));
      info.appendChild(h("p", { class: "t11-note", text: "↔ kétirányú, → innen kifelé, ← ide befelé mutató nyíl." }));
    }
    select(null);
    return function () {};
  }

  // ---------------------------------------------------------------- content
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var N = D.node;
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); }

    var loop = {
      id: "alapkor", title: "Az IoT alapköre",
      notes: [["Hogyan látja a központ a világot?", "m0 m1"]], w: 340, h: 370, wires: true, flow: true,
      task: "Rajzold fel nyilakkal az IoT-rendszer „nulladik közelítését”: a kört, amely a világból indul és oda tér vissza! Kösd a központhoz, amit tárol, és aki használja! Írd a két átalakítás mellé, miből mi lesz!",
      parts: [N("vil", "világ", 60), N("mer", "mérés", 80), N("koz", ["központ:", "kiértékelés"], 100), N("bea", "beavatkozás", 100), N("cfg", ["Config,", "History"], 80), N("fel", "felhasználó", 100), N("gw", "átjáró", 80), N("plc", "PLC", 60), N("tr", "trigger", 80),
        D.label("be", "fizikai jel → adat"), D.label("ki", "adat → fizikai jel"), D.label("aa", "adat → adat"), D.label("m0", "a központ a világ modelljével dolgozik"), D.label("m1", "a központ a teljes világot leképezi")],
      check: function (b) {
        b.foreign({ gw: "Az átjáró a részletes, négyelemű felépítés része; a nulladik közelítésben nincs.", plc: "A PLC a SCADA-rendszerekre jellemző.", tr: "Külön ilyen elem nincs a körben.", aa: "A kör két végén mindig fizikai jel és adat alakul egymásba." });
        var v = b.one("vil", "Hiányzik, ahonnan a mért jel érkezik."), m = b.one("mer", "Hiányzik, ami a fizikai jelet adattá alakítja."), k = b.one("koz", "Hiányzik, ahol a döntés születik."), a = b.one("bea", "Hiányzik, ami visszahat a világra."), c = b.one("cfg", "Hiányzik, amit a központ a beállításokról és a múltról tárol."), f = b.one("fel", "Hiányzik, aki a rendszert használja.");
        b.flow([[v, m, "A mérés a világból indul."], [m, k, "A mért adat a központba megy."], [k, a, "A központ indítja az akciót."], [a, v, "A beavatkozás a világra hat vissza: így zárul a kör."], [k, c, "A központ írja és olvassa a beállításokat és a korábbi adatokat.", true], [k, f, "A központ kétirányú kapcsolatban áll a felhasználóval.", true]]);
        b.tags([["be", "mer", "A mérés fizikai jelből csinál adatot."], ["ki", "bea", "A beavatkozás adatból csinál fizikai jelet."]], "Hiányzik, miből mi lesz az egyik átalakításnál.");
        b.choice("m0", { m1: "A modell a világ egy nézete, csak a feladathoz szükséges részt tartalmazza." }, "Hiányzik, hogyan látja a központ a világot.");
      },
      solution: { p: S([["vil", 40, 130], ["mer", 140, 50], ["koz", 260, 130], ["bea", 140, 210], ["fel", 260, 40], ["cfg", 260, 230], ["l1", 140, 14, "be"], ["l2", 110, 250, "ki"], ["l3", 170, 330, "m0"]]), w: W([["vil", "mer"], ["mer", "koz"], ["koz", "bea"], ["bea", "vil"], ["koz", "cfg"], ["koz", "fel"]]) },
      say: ["Mérés: a fizikai jelből adat lesz. Beavatkozás: az adatból újra fizikai jel.", "Közben a központ kiértékel, elemez, következtet, és akciót indít.", "A világ egy modelljével dolgozik; ehhez domain tudás kell.", "A beállításokat (Config) és a korábbi adatokat (History) tárolja, és kapcsolatban áll a felhasználóval és más rendszerekkel."]
    };

    var arch = {
      id: "negy-elem", title: "Referenciaarchitektúra",
      notes: [["Mikor kell átjáró?", "k0 k1"]], w: 340, h: 400, wires: true, flow: true,
      task: "Rajzold fel az IoT referenciaarchitektúra négy elemét sorban, és mellé egy olyan eszközt, amely maga is tud IP-t! Nevezd meg a két összeköttetés technológiáját! Írd mindegyik elem mellé a feladatát!",
      parts: [N("dev", "végberendezés", 120), N("gw", "átjáró", 100), N("plat", "IoT-platform", 120), N("app", "alkalmazás", 100), N("ipd", ["IP-képes", "eszköz"], 80), N("plc", "PLC", 60), N("reg", "regiszter", 100),
        D.label("w1", "BLE, ZigBee, LoRa"), D.label("w2", "IP"), D.label("w3", "infravörös"), D.label("r1", "fizikai jel ↔ adat"), D.label("r2", "protokollok közti átjárás"), D.label("r3", "adatgyűjtés, eszközmenedzsment"), D.label("r4", "üzleti logika, felület"), D.label("r5", "órajel előállítása"),
        D.label("k0", "átjáró: ha az eszköz nem tud IP-t"), D.label("k1", "átjáró: minden eszközhöz kell")],
      check: function (b) {
        b.foreign({ plc: "A PLC a SCADA-rendszerekre jellemző, nem a négy elem egyike.", reg: "Ez egy áramkör része, nem az architektúráé.", w3: "Erről a kapcsolatról itt nincs szó.", r5: "Ez egyik elemnek sem feladata." });
        var d = b.one("dev", "Hiányzik, ami a fizikai világgal kapcsolatban van."), g = b.one("gw", "Hiányzik, ami a kis eszközöket az internethez köti."), p = b.one("plat", "Hiányzik, ami az egész megoldást irányítja."), a = b.one("app", "Hiányzik, amit a felhasználó lát."), i = b.one("ipd", "Hiányzik az eszköz, amelyik maga is tud IP-t.");
        b.flow([[d, g, "A végberendezés az átjáróval beszél.", true], [g, p, "Az átjáró a platformhoz kapcsolódik.", true], [p, a, "Az alkalmazás a platformtól kapja az adatokat.", true], [i, p, "Az IP-képes eszköz átjáró nélkül, közvetlenül a platformhoz kapcsolódhat.", true]]);
        b.wireTags([["w1", d, g, "A kis fogyasztású rádiós technológiák az eszköz és az átjáró között vannak."], ["w2", g, p, "Az IP az átjárónál kezdődik: a platform felé már ez megy.", i, p]], "Hiányzik egy összeköttetés technológiája.");
        b.tags([["r1", "dev", "A fizikai világgal a végberendezés tart kapcsolatot."], ["r2", "gw", "Az átjáró jár át az eszköz-kommunikáció és az IP között."], ["r3", "plat", "Az adatokat és az eszközöket a platform kezeli."], ["r4", "app", "Az üzleti logika és a felület az alkalmazás dolga."]], "Hiányzik egy elem feladata.");
        b.choice("k0", { k1: "A WiFi-s vagy GSM-es eszköz önmagában is képes IP-kommunikációra." }, "Hiányzik, mikor kell az átjáró.");
      },
      solution: { p: S([["dev", 70, 40], ["gw", 70, 130], ["plat", 70, 230], ["app", 70, 330], ["ipd", 280, 180], ["l1", 155, 85, "w1"], ["l2", 95, 182, "w2"], ["l3", 220, 40, "r1"], ["l4", 235, 130, "r2"], ["l5", 225, 268, "r3"], ["l6", 225, 330, "r4"], ["l7", 170, 380, "k0"]]), w: W([["dev", "gw"], ["gw", "plat"], ["plat", "app"], ["ipd", "plat"]]) },
      say: ["A végberendezés adja a kapcsolatot a fizikai világgal.", "Az átjáró akkor kell, ha az eszköznek kevés a processzora, a memóriája vagy az energiája az IP-hez; edge computingot is végezhet.", "A platform irányít, adatot gyűjt és eszközöket kezel; az alkalmazás az üzleti logika és a felület.", "A platform mindenkivel kétirányú kapcsolatban áll."]
    };
    return [loop, arch];
  }


  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, n = function (v) { return v.toFixed(1).replace(".", ","); };
    function house(x, y, w, open, hot) { var h = w * 0.62, r = w * 0.34, c = K.ON, a = open * 0.7; return K.R(x, y, w, h, c, hot ? "var(--warn-soft, var(--soft))" : "var(--soft)", 3, 2.5) + L([[x - 4, y], [x + w / 2, y - r], [x + w + 4, y]], c, 3) + L([[x + w / 2, y - r], [x + w / 2 + (w / 2) * Math.cos(-0.6 + a * 1.4) * 0.9, y - r - (w / 2) * Math.sin(-0.6 + a * 1.4) * 0.9]], K.ELE, open > 0.05 ? 4 : 0.01) + [0.22, 0.5, 0.78].map(function (q) { return L([[x + w * q, y + h], [x + w * q, y + h * 0.45]], K.HI, 2.5) + K.C(x + w * q - 5, y + h * 0.62, 4, K.BAD, K.BAD, 1) + K.C(x + w * q + 5, y + h * 0.78, 4, K.BAD, K.BAD, 1); }).join(""); }
    function box(x, y, w, h, a, b, col, on) { return K.R(x, y, w, h, on ? col : K.OFF, on ? "var(--soft)" : "var(--surface)", 8, on ? 3 : 2) + T(x + w / 2, y + (b ? h / 2 - 3 : h / 2 + 5), a, K.B) + (b ? T(x + w / 2, y + h / 2 + 14, b, K.MUT + "font-size:12px;") : ""); }
    function cloud(x, y, col) { return '<path transform="translate(' + x + " " + y + ')" d="M-30 14 h58 a13 13 0 0 0 2 -26 a20 20 0 0 0 -37 -8 a15 15 0 0 0 -25 9 a13 13 0 0 0 2 25 z" style="fill:var(--surface);stroke:' + col + ';stroke-width:2.5"/>'; }
    return {
      cycle: { h: 262, secs: 14, still: 0.55, label: "Az IoT alapköre az üvegházban: mérés, kiértékelés, beavatkozás, majd a hőmérséklet visszaesik.",
        steps: [[0, "Süt a nap, melegszik az üvegház. A szenzor folyamatosan mér és küldi az adatot."], [0.32, "A központ kiértékel: 30 fok felett van. Szabály: ablakot kell nyitni."], [0.5, "Beavatkozás: a motor kinyitja az ablakot. Adatból fizikai hatás lett."], [0.66, "Hűl a levegő. A szenzor ezt is látja, a kör bezárult. 25 fok alatt az ablak becsukódik."]],
        draw: function (u, s) {
          var t = u < 0.42 ? 24 + 10 * (u / 0.42) : u < 0.56 ? 34 : 34 - 10 * K.clamp((u - 0.56) / 0.38, 0, 1), open = K.ramp(u, 0.5, 0.56) - K.ramp(u, 0.93, 0.98), ph = u < 0.32 ? 0 : u < 0.5 ? 1 : u < 0.66 ? 2 : 0, o = house(24, 78, 106, open, t > 30);
          o += T(77, 170, n(t) + " °C", K.fc(t > 30 ? K.BAD : K.HI) + "font-size:19px;") + T(77, 190, open > 0.5 ? "ablak nyitva" : "ablak zárva", K.MUT);
          o += box(206, 18, 126, 46, "mérés", "fizikai jel → adat", K.HI, ph === 0) + box(206, 92, 126, 46, "kiértékelés", t > 30 ? t.toFixed(0) + " > 30: túl meleg" : "rendben", K.ELE, ph === 1) + box(206, 166, 126, 46, "beavatkozás", "adat → fizikai jel", K.LO, ph === 2);
          o += L([[136, 92], [168, 92], [168, 41], [198, 41]], K.HI, 2.5) + K.HEAD(204, 41, "r", K.HI) + L([[269, 64], [269, 84]], K.ELE, 2.5) + K.HEAD(269, 90, "d", K.ELE) + L([[269, 138], [269, 158]], K.LO, 2.5) + K.HEAD(269, 164, "d", K.LO) + L([[206, 189], [168, 189], [168, 120], [144, 120]], K.LO, 2.5) + K.HEAD(137, 120, "l", K.LO);
          if (ph === 0) o += K.FLOW([[136, 92], [168, 92], [168, 41], [200, 41]], s, { col: K.HI }); if (ph === 1) o += K.FLOW([[269, 64], [269, 90]], s, { col: K.ELE }); if (ph === 2) o += K.FLOW([[269, 138], [269, 164]], s, { col: K.LO }) + K.FLOW([[206, 189], [168, 189], [168, 120], [140, 120]], s, { col: K.LO });
          return o + T(170, 246, "a kör ember nélkül fut", K.MUT);
        } },
      path: { h: 272, secs: 14, still: 0.3, label: "Az adat útja: végberendezés, átjáró, IoT-platform, alkalmazás; a parancs ugyanezen az úton megy vissza.",
        steps: [[0, "A hőmérő mér, és kis fogyasztású rádión (LoRa) elküldi. Internetet nem ismer."], [0.18, "Az átjáró lefordítja: ami rádión jött, interneten (IP) megy tovább."], [0.36, "A platform fogadja, eltárolja, és továbbadja az alkalmazásnak. Nagypapa a telefonján látja: 34 °C."], [0.58, "„Ablakot nyit!” A parancs ugyanezen az úton megy vissza a motorig."]],
        draw: function (u, s) {
          var Y = [14, 80, 146, 212], N = [["végberendezés", "hőmérő, ablaknyitó"], ["átjáró", "rádió ↔ internet"], ["IoT-platform", "fogad, tárol, irányít"], ["alkalmazás", "nagypapa telefonja"]], o = "", i;
          var p = u < 0.06 ? 0 : u < 0.5 ? K.clamp((u - 0.06) / 0.4, 0, 1) * 3 : u < 0.6 ? 3 : 3 - K.clamp((u - 0.6) / 0.34, 0, 1) * 3, back = u >= 0.58, k = Math.floor(p), f = p - k, z = p >= 3 ? 3 : k + (f < 0.45 ? 0 : (f - 0.45) / 0.55), at = Math.round(z);
          if (back) { var q = 3 - p, kk = Math.floor(q), ff = q - kk; z = q >= 3 ? 0 : 3 - (kk + (ff < 0.45 ? 0 : (ff - 0.45) / 0.55)); at = Math.round(z); }
          for (i = 0; i < 4; i++) o += box(96, Y[i], 176, 46, N[i][0], N[i][1], back ? K.LO : K.HI, at === i);
          for (i = 0; i < 3; i++) o += L([[176, Y[i] + 46], [176, Y[i + 1]]], K.OFF, 2.5) + T(284, Y[i] + 61, ["LoRa", "IP", "IP"][i], K.MUT, "start");
          var y = 37 + z * 66, col = back ? K.LO : K.HI, w = back ? 62 : 50; o += L([[92, y], [82, y]], col, 2.5) + K.R(82 - w - 8, y - 14, w + 6, 28, col, col, 6, 1) + T(82 - w / 2 - 5, y + 5, back ? "nyisd!" : "34 °C", "font-weight:700;fill:var(--bg);") ;
          return o + K.HEAD(300, back ? 100 : 180, back ? "u" : "d", "none");
        } },
      local: { h: 262, secs: 13, still: 0.7, label: "Megszakad az internet: ha a felhő dönt, az ablak zárva marad, ha az átjáró dönt, kinyílik.",
        steps: [[0, "Minden rendben. Bal oldalon a felhő dönt, jobb oldalon helyben, az átjáró."], [0.3, "Megszakad az internet, és közben egyre melegebb van."], [0.55, "Bal: hiába mér, nem jön válasz, az ablak zárva marad. Jobb: az átjáró maga dönt, és ablakot nyit."]],
        draw: function (u, s) {
          var cut = u > 0.3, o = ""; [[84, "a felhő dönt", 0], [256, "az átjáró dönt", 1]].forEach(function (r) {
            var x = r[0], open = r[2] ? K.ramp(u, 0.56, 0.62) : 0, t = u < 0.3 ? 26 : 26 + 8 * K.clamp((u - 0.3) / 0.26, 0, 1); t += u > 0.6 ? (r[2] ? -7 : 10) * K.clamp((u - 0.6) / 0.3, 0, 1) : 0;
            o += T(x, 18, r[1], K.B) + cloud(x, 56, r[2] ? K.OFF : K.ELE) + T(x, 60, "felhő", r[2] ? K.MUT : K.fc(K.ELE)) + L([[x, 74], [x, 98]], cut ? K.OFF : K.HI, 2.5, cut ? "stroke-dasharray:3 6;" : "") + (cut ? L([[x - 8, 78], [x + 8, 94]], K.BAD, 4) + L([[x + 8, 78], [x - 8, 94]], K.BAD, 4) : K.FLOW([[x, 98], [x, 74]], s, { col: K.HI }));
            o += box(x - 40, 100, 80, 28, "átjáró", "", K.ELE, r[2] === 1) + L([[x, 128], [x, 150]], K.HI, 2.5) + K.FLOW(r[2] || !cut ? [[x, 128], [x, 150]] : [[x, 150], [x, 128]], s, { col: K.HI });
            o += house(x - 34, 178, 68, open, t > 30) + T(x, 242, t.toFixed(0) + " °C", K.fc(t > 30 ? K.BAD : K.HI) + "font-size:17px;"); if (u > 0.66) o += T(x + (r[2] ? 40 : 40), 200, "", K.B) + T(x, 258, r[2] ? "működik" : "megfő a termés", K.fc(r[2] ? K.HI : K.BAD));
          }); return o + L([[170, 10], [170, 256]], "var(--border)", 1.2);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["11"] = {
    id: "11",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ===================================================== ALAP
      {
        id: "alap-mi-az-iot", level: "alap", src: "01: 3, 5–6, 20",
        title: "Nagypapa üvegháza felhív telefonon",
        html:
          STORY(`<p>Nagypapa paradicsomot nevel egy üvegházban, a falu szélén. Júliusban, délben ötven fok lehet benne, és ha senki sem nyitja ki az ablakot, estére megfő a termés. Nagypapa viszont a városban ül a fogorvosnál.</p><p>Mi lenne, ha az üvegház <strong>magától észrevenné</strong>, hogy meleg van, magától ablakot nyitna, és még üzenne is? Ez az IoT.</p>`) +
          `<h3>Tárgyak, amelyek maguktól beszélnek</h3>` +
          "<p>Az <strong>IoT (Internet of Things)</strong>, magyarul a <em>dolgok internete</em>, olyan fizikai tárgyak hálózata, amelyekbe érzékelőket, szoftvert és más technológiákat építettek, hogy más eszközökkel és rendszerekkel az interneten adatot cseréljenek. Ezek a „dolgok” emberi közreműködés nélkül küldenek adatot.</p>" +
          `<p>Az üvegházban négy szereplő kell hozzá:</p>` +
          "<ul><li><strong>Érzékelő (szenzor):</strong> a „szem és fül”. A fizikai jelből (például hőmérsékletből) elektromos jelet, adatot készít.</li>" +
          "<li><strong>Beavatkozó (aktuátor):</strong> a „kéz”. Az adatból fizikai hatást hoz létre, például kinyit egy szelepet.</li>" +
          "<li><strong>Hálózat:</strong> ezen jut el az adat a feldolgozó rendszerhez.</li>" +
          "<li><strong>Feldolgozó rendszer:</strong> az „agy”. Összegyűjti és kiértékeli az adatokat, és dönt.</li></ul>" +
          "<p><strong>Egy kis történelem:</strong> az első IoT eszköznek egy 1982-es kólaautomatát tartanak a Carnegie Mellon egyetemen, amely az ARPANET hálózatra volt kötve. Az „IoT” kifejezés keresettsége 2014 után ugrott meg, és azóta is magas.</p>" +
          "<p><strong>Rokon fogalmak:</strong> az <em>M2M</em> (gép–gép kommunikáció) autonóm eszközök közötti, emberi közreműködés nélküli kommunikáció. A <em>SCADA</em> ipari vezérlő eszközökből álló felügyeleti és adatgyűjtő rendszer, tipikusan PLC-alapon. A különbségek a jellemzők fejezetében jönnek.</p>" +
          THINK(`A konyhai digitális hőmérő kiírja a fokot a kijelzőjére. IoT-eszköz?`, `<strong>Nem.</strong> Mér, de nem küld adatot senkinek. Attól lesz „dolog”, hogy hálózaton, emberi segítség nélkül adatot cserél.`) +
          SAY(`Az IoT olyan fizikai tárgyak hálózata, amelyekbe érzékelőket, szoftvert és kommunikációt építettek, hogy emberi közreműködés nélkül adatot cseréljenek az interneten. Az érzékelő mér, a beavatkozó cselekszik, a hálózat továbbít, a feldolgozó rendszer kiértékel és dönt.`),
        keyPoints: [
          "IoT = érzékelőkkel, szoftverrel és hálózati kapcsolattal felszerelt fizikai tárgyak hálózata.",
          "A „dolgok” emberi közreműködés nélkül cserélnek adatot.",
          "Az érzékelő mér, a beavatkozó cselekszik, a háttérrendszer gyűjt, kiértékel és dönt.",
          "Első IoT eszköznek az 1982-es, ARPANET-re kötött kólaautomatát tartják (Carnegie Mellon)."
        ]
      },
      {
        id: "alap-lanc", level: "alap", src: "01: 18; 02a: 2, 8",
        title: "A kör: megmér, eldönt, megtesz",
        html:
          STORY(`Dél van, az üvegházban 34 fok. Kövessük végig, mi történik a következő percekben, úgy, hogy <strong>senki sem ér hozzá semmihez</strong>.`) +
          `<h3>Az alapkör</h3>` +
          LOOP("cycle", `A hőmérséklet és az idő csak szemléltetés. A kör egy valódi rendszerben folyamatosan fut.`) +
          "<p>Az IoT-rendszer legegyszerűbb, „nulladik közelítésű” architektúrája egyetlen kör:</p>" +
          "<ol><li><strong>Mérés:</strong> a <strong>világból</strong> mérés érkezik; a fizikai jelből adat lesz.</li>" +
          "<li><strong>Kiértékelés:</strong> a központi rendszer elvégzi az <em>adat kiértékelését, az adat elemzését, levonja a következtetést, és akciót</em> indít.</li>" +
          "<li><strong>Beavatkozás:</strong> az adatból újra fizikai jel lesz, ami visszahat a világra. Ez szögletes zárójelben, „[beavatkozás]” alakban szerepel a központ feladatai között.</li></ol>" +
          "<p>A központ a <strong>világ egy modelljével</strong> dolgozik. A modell a világ egy nézete, a megoldandó problémához, feladathoz igazodik, és <strong>domain tudás</strong> kell hozzá. A központ tárolja a beállításokat (<em>Config</em>) és a korábbi adatokat (<em>History</em>), és kétirányú kapcsolatban áll a felhasználóval és más rendszerekkel.</p>" +
          "<p><strong>Okosotthon-példa:</strong> a nappali hőmérője megméri a hőmérsékletet (mérés). A rendszer kiértékeli, hogy hideg van-e (kiértékelés). Ha igen, kinyitja a radiátorszelepet (beavatkozás). Próbáld ki lent!</p>" +
          `<div data-widget></div>` +
          THINK(`A „világ modellje” az üvegháznál mi lehet?`, `Például ez a mondat: „paradicsomnak 18–28 fok a jó, és nyitott ablaknál percenként kb. egy fokot hűl”. Ezt nem az informatikus tudja, hanem <strong>nagypapa</strong>. Ez a domain tudás.`) +
          SAY(`Az IoT-rendszer alapköre: a világból mérés érkezik, a központ kiértékeli, elemzi, következtetést von le és akciót indít, majd a beavatkozás visszahat a világra. A központ a világ egy modelljével dolgozik, ehhez domain tudás kell, és tárolja a beállításokat meg a korábbi adatokat.`),
        widget: loopWidget,
        keyPoints: [
          "Nulladik közelítés: Világ → Mérés → kiértékelés, elemzés, következtetés, akció → [Beavatkozás] → Világ.",
          "Mérés: fizikai jel → adat. Beavatkozás: adat → fizikai jel.",
          "A központ a világ egy modelljével dolgozik; ehhez domain tudás kell.",
          "A központ tárolja a beállításokat (Config) és a korábbi adatokat (History)."
        ]
      },
      {
        id: "alap-teruletek", level: "alap", src: "01: 7–15",
        title: "Ha már tud üvegházat, mit tud még?",
        html:
          STORY(`Cseréld ki az üvegházat bármi másra: lakásra, gyárra, kórházra, városra. <strong>Ugyanaz a kör</strong> marad: megmér, eldönt, beavatkozik. Csak a szenzor más.`) +
          `<h3>Ugyanaz az ötlet, hét helyen</h3>` +
          "<p>Az IoT sokféle területen jelenik meg. Néhány hétköznapi példa:</p>" +
          "<ul><li><strong>Otthon:</strong> okosotthon (biztonság, fűtés-szellőzés-légkondicionálás, okos világítás, öntözés), okosóra.</li>" +
          "<li><strong>Gyár:</strong> megelőző karbantartás a gép használata és elhasználódása alapján.</li>" +
          "<li><strong>Egészség:</strong> demens és idős emberek felügyelete, elesés vagy rosszullét érzékelése.</li>" +
          "<li><strong>Város:</strong> okos parkolók, igény alapú közvilágítás, légszennyezettség-mérés.</li>" +
          "<li><strong>Mezőgazdaság:</strong> okos öntözés és trágyázás, élőállatok egészségének monitorozása.</li>" +
          "<li><strong>Energia:</strong> okos mérők (elektromosság, gáz, víz).</li>" +
          "<li><strong>Szállítás:</strong> flottakövetés, hűtött szállítmányok követése.</li></ul>" +
          "<p>A következő fejezet mind a kilenc területet sorra veszi.</p>" +
          THINK(`Mit mér, mit dönt el és mit tesz egy okos parkoló?`, `Méri, <strong>áll-e autó</strong> a helyen. Eldönti, mi szabad. Kiírja a táblára vagy az appba. Ha egy példát erre a három kérdésre felbontasz, bármelyik területről tudsz beszélni.`) +
          SAY(`Az IoT az otthontól az iparig terjed. Tipikus példák: okosotthon, megelőző karbantartás a gyárban, idősek felügyelete, okos parkoló, okos öntözés, okos mérők és flottakövetés.`),
        keyPoints: [
          "Tipikus példák: okosotthon, megelőző karbantartás, okos mérő, flottakövetés, okos öntözés.",
          "Az IoT a fogyasztói eszközöktől az ipari, egészségügyi és városi rendszerekig terjed."
        ]
      },
      // ===================================================== HALADÓ
      {
        id: "definiciok", level: "halado", src: "01: 3–4",
        title: "Három ember, három definíció",
        html:
          STORY(`Három embert kérdezel meg az üvegházról. A kereskedő: „okos tárgyak hálózata”. A villanyszerelő: „doboz, benne elektronika, és magától küld adatot”. Az informatikus: „infrastruktúra, amely összeköti és kezeli őket”. <strong>Mindhármuknak igaza van.</strong>`) +
          `<h3>Három nézőpont</h3>` +
          "<p>Az IoT-nak nincs egyetlen definíciója. Három gyakori megfogalmazás, mindegyik más szempontból:</p>" +
          "<table><thead><tr><th>Szempont</th><th>Definíció</th></tr></thead><tbody>" +
          "<tr><td>Az Oracle meghatározása: tárgyak hálózata</td><td>Az IoT olyan fizikai tárgyak („dolgok”) hálózata, amelyekbe érzékelőket, szoftvert és más technológiákat építettek, azzal a céllal, hogy más eszközökkel és rendszerekkel az interneten kapcsolódjanak és adatot cseréljenek. Az eszközök köre a hétköznapi háztartási tárgyaktól a kifinomult ipari eszközökig terjed.</td></tr>" +
          "<tr><td>Az IBM meghatározása: a „dolog” (thing)</td><td>„Dolog” bármely tárgy, amely beágyazott elektronikával rendelkezik, és hálózaton adatot tud továbbítani, emberi közreműködés nélkül.</td></tr>" +
          "<tr><td>Egy IEEE-publikáció meghatározása: infrastruktúrák együttese</td><td>Az IoT infrastruktúrák együttese, amely összeköti az összekapcsolt objektumokat (connected objects), és lehetővé teszi azok menedzsmentjét, az adatbányászatot és a keletkező adatokhoz való hozzáférést.</td></tr>" +
          "</tbody></table>" +
          "<p><strong>Összekapcsolt objektum (connected object):</strong> egy vagy több érzékelő és/vagy beavatkozó, amely egy konkrét funkciót lát el, és más berendezésekkel kommunikálni tud. Egy olyan infrastruktúra része, amely a keletkező adatok szállítását, tárolását, feldolgozását és a felhasználók vagy más rendszerek általi elérését biztosítja.</p>" +
          "<p><strong>Nagyságrend:</strong> az első definícióhoz tartozó becslés szerint a megfogalmazás idején több mint 7 milliárd csatlakoztatott IoT eszköz működött, és 2020-ra 10, 2025-re 22 milliárdot vártak.</p>" +
          THINK(`Melyik definíció beszél arról is, hogy az eszközöket kezelni és az adatokat elérni is kell?`, `A harmadik, amelyik <strong>infrastruktúrák együtteseként</strong> írja le az IoT-t. Az első kettő magára a tárgyra figyel.`) +
          SAY(`Az IoT-nak nincs egyetlen definíciója. Az egyik szerint érzékelőkkel és szoftverrel felszerelt tárgyak hálózata. A másik szerint a dolog bármely tárgy, amely beágyazott elektronikával, emberi közreműködés nélkül küld adatot. A harmadik szerint infrastruktúrák együttese, amely összeköti és kezeli az összekapcsolt objektumokat.`),
        keyPoints: [
          "Tárgyak hálózata: beépített érzékelők és szoftver, adatcsere más eszközökkel és rendszerekkel az interneten.",
          "„Dolog”: beágyazott elektronikájú tárgy, amely emberi közreműködés nélkül továbbít adatot hálózaton.",
          "Infrastruktúra: összeköti az összekapcsolt objektumokat; menedzsment, adatbányászat, adathozzáférés.",
          "Összekapcsolt objektum: érzékelő(k) és/vagy beavatkozó(k), konkrét funkció, kommunikál, egy adat-infrastruktúra része."
        ]
      },
      {
        id: "jellemzok", level: "halado", src: "01: 3, 6, 20–21, 25, 27–30",
        title: "Miről ismered fel? Jellemzők és rokonok",
        html:
          STORY(`Nagypapa szomszédja azt mondja: „Nekem ilyen már húsz éve van a gyárban, SCADA a neve.” Igaza van? Részben. <strong>Rokonok</strong>, de nem ugyanazok.`) +
          "<h4>Alapvető jellemzők</h4>" +
          "<ul><li><strong>Kapcsolat a fizikai világgal:</strong> a végberendezések érzékelőkkel és beavatkozókkal fizikai jelet alakítanak adattá, és viszont.</li>" +
          "<li><strong>Emberi közreműködés nélküli adatcsere:</strong> a „dolgok” maguktól küldenek adatot.</li>" +
          "<li><strong>Központi aggregálás:</strong> az eszközök adatait egy központi rendszerbe gyűjtjük.</li>" +
          "<li><strong>Heterogén eszközök:</strong> rendkívül széles a megoldások köre, a háztartási tárgytól az ipari eszközig. Igénybevétel (fogyasztói, ipari, katonai), pontosság, megbízhatóság, méret és fogyasztás szerint más-más megoldás kell.</li>" +
          "<li><strong>Korlátos erőforrású eszközök (constrained devices):</strong> sok eszközön nincs elegendő hardvererőforrás (CPU, memória, energia) a szabványos IP-kommunikációhoz, ezért átjáró kell.</li>" +
          "<li><strong>Nagy darabszám:</strong> milliárdos nagyságrendű eszközszám.</li>" +
          "<li><strong>Biztonság és megbízhatóság:</strong> akár szó szerint élet-halál kérdése lehet. A biztonság három pillére a bizalmasság, az integritás és a rendelkezésre állás.</li></ul>" +
          "<h4>IoT és „társai”</h4>" +
          "<table><thead><tr><th></th><th>Lényege</th><th>Hálózat, protokoll</th></tr></thead><tbody>" +
          "<tr><td><strong>M2M</strong> (gép–gép kommunikáció)</td><td>Autonóm eszközök közötti kommunikáció, humán közreműködés nélkül.</td><td>Az eszközök közötti kommunikáció rendszerfüggő, és könnyen lehet, hogy valamilyen IP-től eltérő megoldást használ.</td></tr>" +
          "<tr><td><strong>IoT</strong></td><td>Az eszközök adatait egy központi rendszerbe aggregáljuk.</td><td>A végponti eszközök használhatnak nem-IP protokollt, de ekkor átjárókon keresztül mégis kapcsolódnak az internethez.</td></tr>" +
          "<tr><td><strong>SCADA</strong> (felügyeleti vezérlés és adatgyűjtés)</td><td>Ipari vezérlő eszközök, tipikusan PLC-alapon.</td><td>Egészen a közelmúltig nem volt jellemző rájuk a hálózati kapcsolat; a kommunikáció egyedi megoldásokon alapult (pl. ModBus).</td></tr>" +
          "</tbody></table>" +
          THINK(`Két gép kábelen egyeztet egymással, senki más nem látja. M2M vagy IoT?`, `<strong>M2M.</strong> IoT-vé akkor válik, ha az adataikat egy központi rendszerbe gyűjtjük, az interneten át.`) +
          SAY(`Az IoT jellemzői: kapcsolat a fizikai világgal, ember nélküli adatcsere, központi adatgyűjtés, sokféle és korlátos erőforrású eszköz, nagy darabszám, és fontos a biztonság. Az M2M gépek közvetlen kommunikációja, a SCADA pedig PLC-alapú ipari felügyelet, amely sokáig nem volt hálózatra kötve.`),
        keyPoints: [
          "Jellemzők: kapcsolat a fizikai világgal, ember nélküli adatcsere, központi aggregálás, heterogén és korlátos erőforrású eszközök, nagy darabszám.",
          "M2M: autonóm eszközök közti, rendszerfüggő, akár nem-IP kommunikáció.",
          "IoT: központi aggregálás; a nem-IP végpontok átjárón át kapcsolódnak az internethez.",
          "SCADA: PLC-alapú ipari vezérlés; a közelmúltig nem hálózatos, egyedi kommunikáció (pl. ModBus).",
          "Biztonság: bizalmasság, integritás, rendelkezésre állás."
        ]
      },
      {
        id: "alkalmazasi-teruletek", level: "halado", src: "01: 7–17",
        title: "A kilenc terület",
        html:
          STORY(`Kilenc területet fejben tartani sok. De ha megfigyeled, <strong>ugyanaz a négy ötlet</strong> tér vissza mindenhol. Azt jegyezd meg, a példák maguktól jönnek.`) +
          `<h3>Kilenc terület, négy minta</h3><p>A négy minta: <strong>javítsd meg, mielőtt elromlik</strong> (megelőző karbantartás), <strong>tudd, hol van</strong> (követés), <strong>nézd messziről</strong> (távoli monitorozás), <strong>csak akkor, ha kell</strong> (igény alapú működés). Keresd meg őket a táblázatban!</p>` +
          "<p>Az IoT legfontosabb alkalmazási területei kilenc csoportba sorolhatók.</p>" +
          "<table><thead><tr><th>Terület</th><th>Példák</th></tr></thead><tbody>" +
          "<tr><td>Ipari</td><td>megelőző karbantartás (használat, elhasználódás); igények valós idejű kezelése; energiafelhasználás hatékonyságának növelése; biztonsági rendszerek (problémák detektálása); szakértői rendszerek</td></tr>" +
          "<tr><td>Fogyasztói</td><td>okosotthonok (biztonság, fűtés-szellőzés-légkondicionálás, okos világítás, energiaellátás, öntözés); viselhető eszközök (okosórák… okos öltözet); háziállat (követés, okos ajtó)</td></tr>" +
          "<tr><td>Kereskedelem, marketing</td><td>célzott reklámok (pl. kirakatban); vevői viselkedés figyelése az eladótérben; árukövetés (raktárkészlet, lopás); vezetői felelősségbiztosítás objektív kockázatok alapján; végponttól végpontig tartó integritás; viselkedésfigyelés szórakoztató központokban, múzeumokban</td></tr>" +
          "<tr><td>Egészségügy</td><td>otthonápolás; prediktív és preventív egészségügy; demens és idős emberek felügyelete; kórházi eszközök, felszerelések nyilvántartása, követése; gyógyszerek követése; távoli (tele)medicina; elesés, rosszullét érzékelése</td></tr>" +
          "<tr><td>Szállítás és logisztika</td><td>flottakövetés; városgondnoksági járművek útvonaltervezése és monitorozása; hűtött szállítmányok követése; jármű- és szállítmánykövetés; járművek megelőző karbantartása</td></tr>" +
          "<tr><td>Mezőgazdaság</td><td>okos öntözés és trágyázás; okos világítás (pl. szárnyasoknál); élőállat-monitorozás; munkagépek megelőző karbantartása; drón alapú földterület-vizsgálat; termelő–fogyasztó lánc követése; robot alapú mezőgazdaság; időjárás-monitorozás</td></tr>" +
          "<tr><td>Energia</td><td>fúrótornyok ellenőrzése; napelemfarmok és szélturbinák távoli monitorozása, karbantartása; veszélyes üzemek (pl. atomerőmű) monitorozása; okos mérők (elektromosság, gáz, víz); használattól függő tarifák</td></tr>" +
          "<tr><td>Okos városok</td><td>légszennyezettség mérése; mikroklíma alapú előrejelzés; igény alapú szemétszállítás és közvilágítás; okos közlekedési lámpák; okos úttisztítás; okos parkolók; okos kamerák; infrastruktúra (utak, hidak) állapotkövetése</td></tr>" +
          "<tr><td>Fegyveres erők és kormányzat</td><td>terrorfenyegetés azonosítása mozgási minták alapján; tömegmonitorozás drónokkal; robbanóanyag-érzékelők; katonák valós idejű követése; veszélyes területek megfigyelése; vízszint- és áramlásszenzorok (árvíz)</td></tr>" +
          "</tbody></table>" +
          "<p><strong>Példa: városi hősziget-hatás.</strong> Budapest 2010-es nyári hőtérképein a belváros melegebb a környezeténél: nappal erősen (a −6…6 eltérés-skálán kb. +4…+6), éjjel kevésbé (kb. +2…+4).</p>" +
          THINK(`Az „igény alapú szemétszállítás” melyik két mintát egyesíti?`, `A <strong>távoli monitorozást</strong> (a kuka jelzi, mennyire van tele) és az <strong>igény alapú működést</strong> (csak oda megy az autó, ahol kell).`) +
          SAY(`Kilenc alkalmazási terület van: ipari, fogyasztói, kereskedelem, egészségügy, szállítás és logisztika, mezőgazdaság, energia, okos városok, valamint fegyveres erők és kormányzat. Visszatérő minták a megelőző karbantartás, a követés, a távoli monitorozás és az igény alapú működés.`),
        keyPoints: [
          "Kilenc terület: ipari, fogyasztói, kereskedelem, egészségügy, szállítás/logisztika, mezőgazdaság, energia, okos városok, fegyveres erők és kormányzat.",
          "Visszatérő minták: megelőző karbantartás, követés, távoli monitorozás, igény alapú működés.",
          "Energia: okos mérők (villany, gáz, víz) és használattól függő tarifák."
        ]
      },
      {
        id: "referencia-architektura", level: "halado", src: "01: 19–23",
        title: "Négy szereplő: az üvegháztól a telefonig",
        html:
          STORY(`Az üvegházban nincs wifi. A kis hőmérő gombelemről megy, internetre csatlakozni nem tud. Nagypapa telefonja mégis kiírja a fokot, húsz kilométerről. <strong>Kiken megy át közben az adat?</strong>`) +
          `<h3>A négy elem</h3><p>Kövesd végig a mérést odafelé, a parancsot visszafelé:</p>` +
          LOOP("path", `Zöld: mért adat. Lila: parancs. A LoRa kis fogyasztású, nagy hatótávú rádiós átvitel.`) +
          "<p>Egy IoT-rendszert „távolról” nézve négy egymás melletti elemre bonthatunk:</p>" +
          "<ol><li><strong>Végberendezések (devices, things):</strong> az IoT megoldások kulcsfontosságú elemei, ezek adják a kapcsolatot a fizikai világgal. Fizikai érzékelők és beavatkozók, amelyek fizikai jeleket alakítanak elektromos jellé, adattá, és viszont.</li>" +
          "<li><strong>Átjárók (gateways):</strong> a végberendezések és az IoT-platform közötti kapcsolatot biztosítják, ha erre az eszköz maga nem képes. Átjárnak az IP világ és az eszköz-kommunikáció (BT, BLE, ZigBee, LoRa stb.) között. Opcionálisan peremszámítási (edge computing) képességeik is vannak.</li>" +
          "<li><strong>IoT-platform (platform):</strong> a teljes IoT megoldás irányítása; kommunikáció a végpontokkal; az adatáramlás biztosítása; a „nyers” adatok összegyűjtése, tárolása; a végponti eszközök menedzsmentje.</li>" +
          "<li><strong>Alkalmazások (applications):</strong> az üzleti logika megvalósítása, sok esetben nagyvállalati alkalmazásokhoz (ERP, HIS) kapcsolódva; felhasználói felület, az adatok érthető megjelenítése.</li></ol>" +
          "<p><strong>Mikor kell átjáró?</strong> Egyes eszközök önmagukban képesek szabványos és biztonságos IP-alapú kommunikációra (WiFi, GSM stb.). Átjáró akkor kell, ha az eszközön nincs elegendő hardvererőforrás (CPU, memória, energia), vagy nincs megfelelő kommunikációs infrastruktúra (például vidéki területeken).</p>" +
          "<p><strong>Klasszikus vagy okos szenzor?</strong> A „klasszikus” szenzort egy mikrovezérlőhöz (MCU) kell illeszteni, az „okos” szenzor önmagában képes kapcsolódni a rendszerhez.</p>" +
          TRY(`Koppints az elemekre: kiemelődik az elem, a feladatai és a szomszédai.`) +
          THINK(`Az okostévé közvetlenül csatlakozik a wifihez. Kell neki átjáró?`, `<strong>Nem.</strong> Van elég erőforrása a szabványos IP-kommunikációhoz. Átjáró akkor kell, ha az eszköz ehhez gyenge, vagy nincs a helyszínen megfelelő hálózat.`) +
          SAY(`A referenciaarchitektúra négy eleme: a végberendezések mérnek és beavatkoznak; az átjárók összekötik az IP-re nem képes eszközöket a platformmal; az IoT-platform irányít, gyűjt, tárol és eszközöket menedzsel; az alkalmazások megvalósítják az üzleti logikát, és érthetően megjelenítik az adatokat.`),
        widget: layerWidget,
        keyPoints: [
          "Négy elem: végberendezések (devices) → átjárók (gateways) → IoT-platform → alkalmazások (applications).",
          "Végberendezések: kapcsolat a fizikai világgal; érzékelők és beavatkozók: fizikai jel ↔ elektromos jel, adat.",
          "Átjáró: végberendezés ↔ platform kapcsolat, ha az eszköz nem képes IP-re (kevés erőforrás vagy nincs infrastruktúra); opcionálisan edge computing.",
          "Platform: irányítás, kommunikáció a végpontokkal, adatáramlás, nyers adatok gyűjtése és tárolása, eszközmenedzsment.",
          "Alkalmazások: üzleti logika, ERP/HIS kapcsolat, felhasználói felület, érthető megjelenítés."
        ]
      },
      // ===================================================== INTENZÍV
      {
        id: "retegek-kapcsolatai", level: "intenziv", src: "01: 19–24, 26; 02a: 2, 8–9",
        title: "Elmegy a net. Ki nyitja ki az ablakot?",
        html:
          STORY(`Július, dél, 38 fok. És <strong>elmegy az internet</strong>. Ha a döntés a felhőben születik, az ablak zárva marad, és oda a termés. Kié legyen hát a döntés?`) +
          `<h3>A négy réteg feladatai</h3>` +
          "<table><thead><tr><th>Réteg</th><th>Feladatai</th><th>Kapcsolatai</th></tr></thead><tbody>" +
          "<tr><td><strong>Végberendezések</strong></td><td>mérés (fizikai jel → adat) és beavatkozás (adat → fizikai jel); választásukat befolyásolja az igénybevétel (fogyasztói, ipari, katonai), a pontosság, a megbízhatóság, a méret és a fogyasztás</td><td>a fizikai világ; az átjáró eszköz-kommunikációval (BT, BLE, ZigBee, LoRa); ha az eszköz képes szabványos IP-kommunikációra (WiFi, GSM), átjáró nélkül a platform</td></tr>" +
          "<tr><td><strong>Átjárók</strong></td><td>a végberendezések és a platform összekötése; átjárás az IP világ és az eszköz-kommunikáció között; opcionálisan edge computing</td><td>az eszközök felé az eszköz-kommunikáció, a platform felé az IP világ</td></tr>" +
          "<tr><td><strong>IoT-platform</strong></td><td>a teljes megoldás irányítása; kommunikáció a végpontokkal; adatáramlás; nyers adatok gyűjtése, tárolása; végponti eszközök menedzsmentje</td><td>kétirányú kapcsolat a végberendezésekkel, az alkalmazásokkal és más rendszerekkel</td></tr>" +
          "<tr><td><strong>Alkalmazások</strong></td><td>üzleti logika; felhasználói felület, érthető megjelenítés</td><td>a platform; a felhasználó; nagyvállalati rendszerek (ERP, HIS)</td></tr>" +
          "</tbody></table>" +
          `<h4>Hol szülessen a döntés?</h4>` +
          LOOP("local", `Balra a felhő dönt, jobbra az átjáró. Mindkettő ugyanazt a meleget méri.`) +
          "<p>A beavatkozásról dönthet a <strong>központ</strong>, dönthetnek a <strong>végek</strong>, esetleg a kettő között egy köztes elem. Szempontok: <em>idő (késleltetés)</em>, <em>rendelkezésre álló adatok</em>, <em>rendelkezésre álló erőforrások</em> és <em>függés</em>. Kérdés az <em>autonóm működés</em> is, akár csökkentett módban, és az, hogy mi történik hiba esetén.</p>" +
          "<p>Nagy rendszerekben a szolgáltatás és/vagy az adat központosított lehet. A rendszer összes adata alapján születő központi döntés lenne a legoptimálisabb, de a gyűjtés túl sok kommunikációt igényel. A decentralizált algoritmusokkal szembeni elvárások:</p>" +
          "<ul><li>nincs teljes információ a rendszer állapotáról;</li><li>a döntéseket helyi információk alapján hozzuk;</li><li>egyetlen gép meghibásodása miatt sem állhat meg az algoritmus;</li><li>nincs globális óra.</li></ul>" +
          "<h4>Felelősségek szétosztása és együttműködés</h4>" +
          "<p>A rendszert alkotóelemekre bontva a feladatokat és felelősségeket szét kell osztani (egységen belül a hardver és a szoftver között, és az egységek között is), úgy, hogy semmi ne maradjon ki. Az együttműködésben egyértelműnek kell lennie az adatok és parancsok értelmezésének. Intő példa a Mars Climate Orbiter (1999): a vizsgálat szerint a navigációs hibát az okozta, hogy a Földről angolszász mértékegységben (fontszekundum) küldött parancsokat nem váltották át metrikus egységre (newtonszekundum).</p>" +
          THINK(`Akkor miért nem dönt mindig az átjáró?`, `Mert ő csak a <strong>saját üvegházát</strong> látja. A platform ismeri az időjárás-előrejelzést és a másik húsz üvegházat is. A jó megoldás sokszor kettős: okos döntés fent, egyszerű vészterv lent.`) +
          SAY(`A végberendezés mér és beavatkozik, az átjáró az eszköz-kommunikáció és az IP világ között közvetít, a platform irányít és tárol, az alkalmazás az üzleti logikát adja. A döntés helye a késleltetéstől, az elérhető adatoktól, az erőforrásoktól és a függéstől függ. A helyi döntés akkor is működik, ha a kapcsolat megszakad.`),
        keyPoints: [
          "Végberendezés ↔ átjáró: eszköz-kommunikáció (BT, BLE, ZigBee, LoRa); IP-képes eszköz (WiFi, GSM) átjáró nélkül kapcsolódik.",
          "Átjáró ↔ platform: IP; az átjáró az IP világ és az eszköz-kommunikáció között biztosít átjárást, és edge computingot végezhet.",
          "Platform ↔ végberendezések, alkalmazások, más rendszerek: kétirányú kapcsolat.",
          "A döntés helye (központ, végek, köztes) a késleltetéstől, az elérhető adatoktól és erőforrásoktól, valamint a függéstől függ.",
          "Decentralizált döntés: helyi információ, nincs globális óra, egy gép hibája nem állíthatja meg."
        ]
      },
      {
        id: "platform-pelda", level: "intenziv", src: "01: 24",
        title: "Mi van a platform dobozában?",
        html:
          STORY(`Eddig a „platform” egy doboz volt. Nyissuk ki! Képzeld el, mint egy <strong>postahivatalt</strong>: beérkezik a levél, valaki szétosztja, valaki iktatja, és valaki megnézi, kell-e riasztani.`) +
          `<h3>A nyolc blokk</h3><p>A postahivatalban a <strong>Message Router</strong> a szétosztó, a <strong>Time-series Storage</strong> az irattár időrendben, a <strong>Rule Engine</strong> a szabálykönyv („ha 30 fok felett van, nyiss ablakot”), a <strong>Device Manager</strong> pedig az eszközök nyilvántartója.</p>` +
          "<p>Egy IoT-platform belső felépítésére példa az alábbi ábra. Egy nagy keret a platform; alatta külön sáv: <strong>végberendezések (Devices / Things), alkalmazások (Applications), más rendszerek (Other Systems)</strong>. A platform és a sáv között három kétirányú nyíl fut.</p>" +
          "<p><strong>A platform 8 blokkja:</strong></p>" +
          "<ul><li>bal oldalon <em>Microservices</em>;</li>" +
          "<li>felső sorban <em>Time-series Storage and Data Management</em>, <em>Rule Engine</em>, <em>Device Manager</em>;</li>" +
          "<li>középen <em>Message Router &amp; Communication Management</em>;</li>" +
          "<li>alsó sorban <em>ReST API Interface</em> és <em>Edge Interface, Message Broker, Message Bus</em>;</li>" +
          "<li>jobb oldalon nagy blokként <em>Application and User Management</em>.</li></ul>" +
          "<p><strong>Kapcsolatok</strong> (↔ kétirányú, → egyirányú nyíl):</p>" +
          "<ul><li>Microservices ↔ Time-series Storage, ↔ Message Router, ↔ ReST API;</li>" +
          "<li>Message Router ↔ Time-series Storage (és egy külön Message Router → Time-series Storage nyíl);</li>" +
          "<li>Rule Engine ↔ Time-series Storage (és egy Rule Engine → Time-series Storage nyíl);</li>" +
          "<li>Message Router ↔ Rule Engine (és Message Router → Rule Engine);</li>" +
          "<li>Rule Engine → Device Manager;</li>" +
          "<li>Device Manager ↔ Application and User Management;</li>" +
          "<li>Rule Engine ↔ Application and User Management;</li>" +
          "<li>Message Router → Application and User Management (vastag, egyirányú);</li>" +
          "<li>Message Router ↔ Edge Interface;</li>" +
          "<li>ReST API és Edge Interface: két ellentétes irányú nyíl;</li>" +
          "<li>Edge Interface → Application and User Management.</li></ul>" +
          "<p>A lenti ábra telefonra 3×3-as rácsba rendezi a blokkokat: felül Time-series Storage, Rule Engine, Device Manager; középen Microservices, Message Router és a két sort átfogó Application and User Management; alul ReST API és Edge Interface. A párhuzamos külön nyilakat (pl. Message Router → Time-series Storage) egy vonal jelöli. Koppints egy blokkra, és lásd a kapcsolatait!</p>" +
          `<div data-widget></div>` +
          THINK(`Megjön a „34 fok” üzenet. Melyik három blokkon megy át, mire parancs lesz belőle?`, `Message Router (szétosztja) → <strong>Rule Engine</strong> (szabály: túl meleg) → Device Manager (tudja, melyik eszköz az ablaknyitó). Közben az adat a Time-series Storage-ba is bekerül.`) +
          SAY(`Egy IoT-platform központi eleme az üzenetirányító, a Message Router, neki van a legtöbb kapcsolata. Mellette idősoros tároló, szabálymotor, eszközkezelő, mikroszolgáltatások, ReST API, edge-interfész, valamint alkalmazás- és felhasználókezelés van. Kétirányú kapcsolatban áll az eszközökkel, az alkalmazásokkal és más rendszerekkel.`),
        widget: platformWidget,
        keyPoints: [
          "8 blokk: Microservices, Time-series Storage, Rule Engine, Device Manager, Message Router, ReST API, Edge Interface/Message Broker/Bus, Application and User Management.",
          "A Message Routernek van a legtöbb kapcsolata: Time-series Storage, Rule Engine, Edge Interface, Microservices, Application and User Management.",
          "Rule Engine → Device Manager: egyirányú nyíl.",
          "Alatta külön sáv: végberendezések, alkalmazások, más rendszerek, kétirányú nyilakkal."
        ]
      },
      {
        id: "adatfolyam", level: "intenziv", src: "01: 18, 21–23; 02a: 2–8",
        title: "A 34 fok útja: adatgyűjtés, feldolgozás, vezérlés",
        html:
          STORY(`A szenzor azt mondja: 34 fok. A következő percben: 34,1. Aztán: <strong>−127</strong>. Az üvegház nem fagyott meg, csak kilazult egy vezeték. Ha a rendszer vakon hisz, télen kinyitja az ablakot.`) +
          `<h3>Három szakasz</h3>` +
          "<p>Az alapkör (mérés → kiértékelés → beavatkozás) most részletesen.</p>" +
          "<h4>1. Adatgyűjtés (mérés)</h4>" +
          "<ul><li><strong>Fizikai jel → adat.</strong> Közvetlen mérés analóg szenzorral: analóg jel (ellenállás, feszültség) vagy impulzus (impulzusszám, impulzusszélesség). Digitális kimenetű szenzornál már adatot (digitális jelet) kapunk: RS-232, RS-485, I2C, SPI, CAN busz, 1Wire.</li>" +
          "<li><strong>Alapellenőrzés:</strong> a jel önmagában hihető? Logikai és fizikai határértékek, ehhez domain tudás kell. Sokszor több jellemzőt együtt kell vizsgálni (mikor forr a víz?).</li>" +
          "<li><strong>Ismételhetőség:</strong> a mért adat kicsit mozog. Ötlet lehet az alsó n bit eldobása; két egymás utáni mérés például 199 = 11000111 és 200 = 11001000. Más ötlet: átlag, módusz.</li>" +
          "<li><strong>Szenzorkérdések:</strong> adatlap, méréshatár, pontosság, reagálási idő és késleltetés (egy fotoellenállás például fény hatására kb. 10 ms késéssel reagál, sötétbe váltáskor akár 1 s-ig), hőmérsékletfüggés. A kalibráció és a konfiguráció időben változhat, ezért tárolni kell (NVRAM). A valós bekötés is bonyolultabb lehet: 2, 3 vagy 4 vezetékes hőmérő.</li>" +
          "<li><strong>A jelek időállandója</strong> eltér: lassan változó (környezeti hőmérséklet) vagy nagyon gyors (vakufény); számíthat a jelalak, az átlag vagy az integrál is.</li>" +
          "<li><strong>Idő:</strong> a mért adatnak érvényességi ideje van (vezérlés, riasztás, gyűjtés), és számít a késleltetés (felhő). A gyűjtés kimaradásakor a pótlás nem triviális (származtatott adatok, újrafeldolgozás). Sávszélesség miatt adat-„tömörítés”: származtatott adatok használata.</li></ul>" +
          "<h4>2. Adatfeldolgozás (kiértékelés)</h4>" +
          "<ul><li>A központ feladata az adat kiértékelése, elemzése, a következtetés és az akció, a világ egy modellje és domain tudás alapján, a beállítások (Config) és a korábbi adatok (History) birtokában.</li>" +
          "<li>A négy elemes architektúrában: az átjáró opcionálisan edge computingot végez; a platform biztosítja az adatáramlást, összegyűjti és tárolja a „nyers” adatokat; az alkalmazás megvalósítja az üzleti logikát és érthető formában megjeleníti az adatokat.</li></ul>" +
          "<h4>3. Vezérlés (beavatkozás)</h4>" +
          "<ul><li><strong>Adatból fizikai jel:</strong> két állapotú, diszkrét vagy folytonos(nak tekinthető) kimenet. Megvalósítás: bináris kimenet, PWM, DAC, illetve digitális parancsok.</li>" +
          "<li>A döntés alapja a mért adat, opcionálisan egyéb információ.</li>" +
          "<li>Helye: központban vagy a végeken, esetleg a kettő között (késleltetés, adatok, erőforrások, függés).</li>" +
          "<li>Autonóm működés, akár csökkentett módban; működés hiba esetén.</li></ul>" +
          `<div data-widget></div>` +
          THINK(`Miért kell minden mérés mellé az időpont is?`, `Mert az adat <strong>megöregszik</strong>. A tegnapi 34 fok gyűjtésnek jó, de vezérelni már nem szabad belőle.`) +
          SAY(`Adatgyűjtéskor fizikai jelből adat lesz, ellenőrizzük, hogy hihető-e, és meddig érvényes. Feldolgozáskor a rendszer a modell és a domain tudás alapján kiértékel és következtet. Vezérléskor az adatból fizikai jel lesz, például bináris kimenettel, PWM-mel vagy D/A-átalakítóval. A döntés lehet központi vagy helyi.`),
        widget: measureWidget,
        keyPoints: [
          "Adatgyűjtés: fizikai jel → adat (analóg: ellenállás, feszültség, impulzus; digitális: RS-232/485, I2C, SPI, CAN, 1Wire), hihetőségvizsgálat, érvényességi idő.",
          "Feldolgozás: kiértékelés, elemzés, következtetés, akció a modell és a domain tudás alapján; platform: adatáramlás, nyers adatok tárolása; alkalmazás: üzleti logika, megjelenítés.",
          "Vezérlés: adat → fizikai jel (bináris kimenet, PWM, DAC, digitális parancs).",
          "A döntés helye a késleltetéstől, az adatoktól, az erőforrásoktól és a függéstől függ; kérdés az autonóm, csökkentett mód."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "01: 3–30; 02a: 2–9",
        title: "Felelet-vázlat a szóbeli vizsgára",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj nagypapa üvegházára: <strong>mi ez?</strong> (fogalom, jellemzők) → <strong>hol van még ilyen?</strong> (kilenc terület) → <strong>kiken megy át az adat?</strong> (a négy elem) → <strong>megmér, eldönt, megtesz</strong> (a folyamat).`) +
          "<p>A tétel minden kérdése, és hogy mit mondj hozzá.</p>" +
          "<table><thead><tr><th>A tétel kérdése</th><th>Mit mondj (sorrendben)</th></tr></thead><tbody>" +
          "<tr><td>1. Az IoT fogalma</td><td>Fizikai tárgyak hálózata beépített érzékelőkkel és szoftverrel, adatcsere az interneten. A „dolog” emberi közreműködés nélkül küld adatot. Infrastruktúra-szemlélet: összekapcsolt objektumok (érzékelő/beavatkozó, funkció, kommunikáció, adat-infrastruktúra része). Első eszköz: kólaautomata, 1982.</td></tr>" +
          "<tr><td>2. Alapvető jellemzők</td><td>Kapcsolat a fizikai világgal; ember nélküli adatcsere; központi aggregálás; heterogén, sokszor korlátos erőforrású eszközök; nagy darabszám; biztonság (bizalmasság, integritás, rendelkezésre állás). Elhatárolás: M2M, IoT, SCADA.</td></tr>" +
          "<tr><td>3. Alkalmazási területek</td><td>A kilenc terület felsorolása, és néhány kifejtve egy-két példával: ipari megelőző karbantartás; okosotthon; okos mérők; okos város (parkolás, közvilágítás); egészségügy (idősek felügyelete).</td></tr>" +
          "<tr><td>4. Referenciaarchitektúra</td><td>Először a nulladik közelítés: Világ → Mérés → kiértékelés, elemzés, következtetés, akció → [Beavatkozás]. Majd a négy elem balról jobbra: végberendezések → átjárók → IoT-platform → alkalmazások.</td></tr>" +
          "<tr><td>5. Végberendezések (devices)</td><td>Kapcsolat a fizikai világgal; érzékelő és beavatkozó (fizikai jel ↔ adat); klasszikus vagy okos szenzor; igénybevétel, pontosság, megbízhatóság, méret, fogyasztás szerinti választás.</td></tr>" +
          "<tr><td>6. Átjárók (gateways)</td><td>Végberendezés ↔ platform kapcsolat, ha az eszköz nem tud IP-t: kevés CPU, memória, energia, vagy nincs infrastruktúra. IP ↔ BT/BLE/ZigBee/LoRa átjárás; opcionálisan edge computing.</td></tr>" +
          "<tr><td>7. IoT-platformok (platforms)</td><td>Az öt feladat: irányítás, kommunikáció a végpontokkal, adatáramlás, nyers adatok gyűjtése és tárolása, eszközmenedzsment. Egy példa blokkjai: Edge Interface/Message Broker, Message Router, Time-series Storage, Rule Engine, Device Manager, ReST API, Microservices, Application and User Management.</td></tr>" +
          "<tr><td>8. Alkalmazások (applications)</td><td>Üzleti logika; nagyvállalati rendszerek (ERP, HIS); felhasználói felület, érthető megjelenítés.</td></tr>" +
          "<tr><td>9. Rétegek feladatai, kapcsolatai</td><td>Eszköz–átjáró: eszköz-kommunikáció; átjáró–platform: IP; IP-képes eszköz átjáró nélkül is kapcsolódhat. A platform kétirányú kapcsolatban áll a végberendezésekkel, az alkalmazásokkal és más rendszerekkel. A döntés helye: központ, végek vagy köztes, a késleltetés, az adatok, az erőforrások és a függés alapján.</td></tr>" +
          "<tr><td>10. Adatgyűjtés</td><td>Fizikai jel → adat: analóg mérés vagy digitális kimenetű szenzor. Hihetőségvizsgálat, méréshatár, pontosság, időállandó, érvényességi idő, származtatott adatok.</td></tr>" +
          "<tr><td>11. Adatfeldolgozás</td><td>Kiértékelés, elemzés, következtetés, akció a modell és a domain tudás alapján (Config, History). Átjáró: edge computing; platform: adatáramlás, tárolás; alkalmazás: üzleti logika, megjelenítés.</td></tr>" +
          "<tr><td>12. Vezérlés</td><td>Döntés a mért adat és egyéb információ alapján → beavatkozás: adat → fizikai jel (bináris kimenet, PWM, DAC, digitális parancs). Autonóm, csökkentett mód hiba esetén.</td></tr>" +
          "</tbody></table>" +
          "<p><strong>Rajz a felelethez:</strong> a nulladik közelítés köre (Világ, Mérés, központ, Beavatkozás), alatta a négy elem egy sorban. Az eszköz és az átjáró közé írd: BT/BLE/ZigBee/LoRa; az átjáró és a platform közé: IP.</p>" +
          "<p><strong>Ha van idő:</strong> tervezési szempontok (végponttól végpontig gondolkodás, felelősségek szétosztása, Mars Climate Orbiter) és a biztonság három pillére.</p>",
        keyPoints: [
          "Sorrend: fogalom → jellemzők (M2M/IoT/SCADA) → területek → architektúra → a négy elem szerepe → kapcsolatok → adatgyűjtés, feldolgozás, vezérlés.",
          "Mindig rajzolj: a mérés–kiértékelés–beavatkozás kör és a négy elem.",
          "A platformnál mondd el az öt feladatot és egy példa belső blokkjait."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mit jelent az IoT rövidítés, és mi a lényege egy mondatban?", a: "Internet of Things, a dolgok internete. Érzékelőkkel, szoftverrel és hálózati kapcsolattal ellátott fizikai tárgyak hálózata, amelyek ember nélkül cserélnek adatot." },
      { level: "alap", q: "Mi a különbség az érzékelő (szenzor) és a beavatkozó (aktuátor) között?", a: "Az érzékelő a fizikai jelből adatot készít (mér). A beavatkozó az adatból fizikai jelet, hatást hoz létre (pl. szelepet nyit)." },
      { level: "alap", q: "Mi a nulladik közelítésű IoT-architektúra köre?", a: "Világ → Mérés → központ (adat kiértékelése, elemzése, következtetés, akció) → [Beavatkozás] → Világ." },
      { level: "alap", q: "Mivel dolgozik a nulladik közelítés központja?", a: "A világ egy modelljével (a világ egy nézete, a problémához igazodik, domain tudás kell hozzá), a beállításokkal (Config) és a korábbi adatokkal (History). Kétirányú kapcsolatban áll a felhasználóval és más rendszerekkel." },
      { level: "alap", q: "Mit tartanak az első IoT eszköznek?", a: "Az 1982-es, ARPANET hálózatra kötött kólaautomatát a Carnegie Mellon egyetemen." },
      { level: "alap", q: "Mondj három hétköznapi IoT példát!", a: "Pl. okosotthon (fűtés, világítás), okos villanyóra (okos mérő), okosóra, okos parkoló, idős ember elesésének érzékelése." },
      { level: "halado", q: "Hogyan definiálja az IoT-t a „tárgyak hálózata” megfogalmazás?", a: "Fizikai tárgyak hálózata, amelyekbe érzékelőket, szoftvert és más technológiákat építettek, hogy más eszközökkel és rendszerekkel az interneten kapcsolódjanak és adatot cseréljenek." },
      { level: "halado", q: "Mi a „dolog” (thing)?", a: "Bármely tárgy beágyazott elektronikával, amely hálózaton adatot tud továbbítani, emberi közreműködés nélkül." },
      { level: "halado", q: "Mi az IoT az infrastruktúra-szemléletű definíció szerint?", a: "Infrastruktúrák együttese, amely összeköti az összekapcsolt objektumokat, és lehetővé teszi menedzsmentjüket, az adatbányászatot és a keletkező adatokhoz való hozzáférést." },
      { level: "halado", q: "Mi az összekapcsolt objektum (connected object)?", a: "Egy vagy több érzékelő és/vagy beavatkozó, amely konkrét funkciót lát el, és más berendezésekkel kommunikál. Egy olyan infrastruktúra része, amely az adatok szállítását, tárolását, feldolgozását és elérését biztosítja." },
      { level: "halado", q: "Mi az M2M?", a: "Gép–gép kommunikáció: autonóm eszközök közötti kommunikáció humán közreműködés nélkül. Rendszerfüggő, és könnyen lehet, hogy IP-től eltérő megoldást használ." },
      { level: "halado", q: "Miben más az IoT, mint az M2M?", a: "Az IoT-ban az eszközök adatait egy központi rendszerbe aggregáljuk. A nem-IP végpontok átjárókon keresztül mégis kapcsolódnak az internethez." },
      { level: "halado", q: "Mi a SCADA, és mi jellemző a kommunikációjára?", a: "Felügyeleti vezérlés és adatgyűjtés: ipari vezérlő eszközök, tipikusan PLC-alapon. A közelmúltig nem volt jellemző a hálózati kapcsolat; egyedi kommunikációs megoldásokat használtak (pl. ModBus)." },
      { level: "halado", q: "Sorold fel az IoT kilenc alkalmazási területét!", a: "Ipari, fogyasztói, kereskedelem/marketing, egészségügy, szállítás és logisztika, mezőgazdaság, energia, okos városok, fegyveres erők és kormányzat." },
      { level: "halado", q: "Melyik a referenciaarchitektúra négy eleme?", a: "Végberendezések (devices, things), átjárók (gateways), IoT-platform, alkalmazások (applications)." },
      { level: "halado", q: "Mi a végberendezések (things) szerepe?", a: "Kapcsolat a fizikai világgal. Fizikai érzékelők és beavatkozók, amelyek fizikai jeleket alakítanak elektromos jellé, adattá, és viszont." },
      { level: "halado", q: "Mi a különbség a „klasszikus” és az „okos” szenzor között?", a: "A klasszikus szenzort egy mikrovezérlőhöz (MCU) kell illeszteni. Az okos szenzor önmagában képes kapcsolódni a rendszerhez." },
      { level: "halado", q: "Mikor kell átjáró (gateway), és mi a feladata?", a: "Ha az eszköz nem képes szabványos, biztonságos IP-kommunikációra, mert kevés a hardvererőforrása (CPU, memória, energia), vagy nincs kommunikációs infrastruktúra. Ilyenkor átjárást biztosít az IP világ és az eszköz-kommunikáció (BT, BLE, ZigBee, LoRa) között; opcionálisan edge computingot is végez." },
      { level: "halado", q: "Sorold fel az IoT-platform öt feladatát!", a: "A teljes IoT megoldás irányítása; kommunikáció a végpontokkal; adatáramlás biztosítása; „nyers” adatok összegyűjtése, tárolása; végponti eszközök menedzsmentje." },
      { level: "halado", q: "Mi az alkalmazások szerepe?", a: "Üzleti logika megvalósítása; sok esetben nagyvállalati alkalmazásokhoz (ERP, HIS) kapcsolódik; felhasználói felület, az adatok érthető megjelenítése." },
      { level: "intenziv", q: "Melyik egy IoT-platform példájának nyolc blokkja?", a: "Microservices; Time-series Storage and Data Management; Rule Engine; Device Manager; Message Router & Communication Management; ReST API Interface; Edge Interface, Message Broker, Message Bus; Application and User Management." },
      { level: "intenziv", q: "Mi kapcsolódik a platformpéldán a Message Routerhez?", a: "Kétirányúan a Time-series Storage, a Rule Engine, az Edge Interface és a Microservices; egyirányú, vastag nyíllal (Message Router →) az Application and User Management." },
      { level: "intenziv", q: "Milyen irányú a platformpéldán a Rule Engine és a Device Manager kapcsolata?", a: "Egyirányú: Rule Engine → Device Manager." },
      { level: "intenziv", q: "Hogyan lesz a fizikai jelből adat?", a: "Analóg szenzornál közvetlen méréssel: analóg jel (ellenállás, feszültség) vagy impulzus (szám, szélesség). Digitális kimenetű szenzornál már adatot kapunk: RS-232, RS-485, I2C, SPI, CAN busz, 1Wire." },
      { level: "intenziv", q: "Hogyan ellenőrizzük, hogy egy mérés hihető-e?", a: "Logikai és fizikai határértékekkel, amihez domain tudás kell; sokszor több jellemzőt együtt kell vizsgálni (mikor forr a víz?)." },
      { level: "intenziv", q: "Milyen formában lesz az adatból fizikai jel a beavatkozásnál?", a: "Két állapotú, diszkrét vagy folytonos(nak tekinthető) kimenet: bináris kimenet, PWM, DAC, digitális parancsok." },
      { level: "intenziv", q: "Milyen szempontok döntik el, hogy a beavatkozásról a központ vagy a végek döntenek?", a: "Idő (késleltetés), rendelkezésre álló adatok, rendelkezésre álló erőforrások, függés. Kérdés az autonóm működés is, akár csökkentett módban, hiba esetén." },
      { level: "intenziv", q: "Mik az elvárások a decentralizált algoritmusokkal szemben?", a: "Nincs teljes információ a rendszer állapotáról; a döntések helyi információk alapján születnek; egyetlen gép meghibásodása sem állíthatja meg; nincs globális óra." }
    ],

    quiz: [
      { level: "alap", q: "Melyik írja le legjobban az IoT-t?", options: ["Érzékelőkkel, szoftverrel és hálózati kapcsolattal ellátott fizikai tárgyak, amelyek ember nélkül cserélnek adatot", "Okostelefonok és személyi számítógépek közötti csevegőalkalmazás, amely a felhasználók üzeneteit továbbítja", "Egyetlen központi szerveren futó adatbázis, amelyhez a felhasználók böngészőn át férnek hozzá", "Kizárólag vezetékes ipari terepbuszokra épülő zárt hálózat, külső internetkapcsolat nélkül"], answer: 0, explain: "Az IoT fizikai tárgyak hálózata, amelyek beépített érzékelőkkel és szoftverrel, emberi közreműködés nélkül küldenek adatot." },
      { level: "alap", q: "Mit csinál a beavatkozó (aktuátor)?", options: ["Fizikai jelből digitális adatot állít elő", "Adatból fizikai jelet, hatást hoz létre", "Az adatokat tartósan eltárolja és archiválja", "Az eltérő protokollokat egymásra fordítja"], answer: 1, explain: "Beavatkozás: adatból fizikai jel. A mérés az érzékelő feladata." },
      { level: "alap", q: "Mi a helyes sorrend a nulladik közelítésű architektúrában?", options: ["Beavatkozás → kiértékelés, elemzés, következtetés, akció → [mérés]", "Kiértékelés, elemzés, következtetés, akció → mérés → [beavatkozás]", "Mérés → kiértékelés, elemzés, következtetés, akció → [beavatkozás]", "Mérés → beavatkozás → kiértékelés, elemzés, következtetés, akció"], answer: 2, explain: "A világból mérés érkezik a központba; az kiértékel, elemez, következtet, akciót indít; a beavatkozás visszahat a világra." },
      { level: "alap", q: "Mit tartanak az első IoT eszköznek?", options: ["Egy 1982-es, ARPANET-re kötött kólaautomatát a Carnegie Mellon egyetemen", "Egy 1999-ben internetre kötött okoshűtőt a Stanford egyetemen", "Az első okostelefont, amelyet 1992-ben mobilhálózatra kötöttek", "Egy SCADA-vezérlőt, amelyet az 1970-es években ModBus-szal kötöttek hálózatra"], answer: 0, explain: "Az 1982-es, ARPANET hálózatra kötött kólaautomata a Carnegie Mellon egyetemen." },
      { level: "alap", q: "Melyik NEM tartozik az IoT kilenc alkalmazási területe közé?", options: ["Mezőgazdaság és élelmiszertermelés", "Energia és közműhálózatok", "Okos városok és közlekedés", "Számítógépes játék- és szoftverfejlesztés"], answer: 3, explain: "A kilenc terület: ipari, fogyasztói, kereskedelem, egészségügy, szállítás, mezőgazdaság, energia, okos városok, fegyveres erők és kormányzat." },
      { level: "halado", q: "Mi jellemző az IoT-ra az M2M-mel szemben?", options: ["Autonóm eszközök közötti kommunikáció humán közreműködés nélkül, rendszerfüggő, akár IP-től eltérő megoldással", "Az eszközök adatait központi rendszerbe aggregáljuk; a nem-IP végpontok átjárókon át kapcsolódnak az internethez", "Ipari vezérlő eszközök, tipikusan PLC alapon, egyedi kommunikációval (pl. ModBus), zárt, elkülönített hálózaton", "Az eszközök az adataikat helyben dolgozzák fel, és a végpontok egymással közvetlenül, átjáró nélkül kommunikálnak"], answer: 1, explain: "IoT: központi aggregálás; nem-IP protokoll esetén a végpontok átjárókon keresztül kapcsolódnak az internethez." },
      { level: "halado", q: "Melyik állítás igaz a SCADA rendszerekre?", options: ["Mindig felhőalapú szolgáltatásként futnak, a vezérlést külső szolgáltató végzi távolról", "Csak fogyasztói okoseszközökben használják őket, ipari vezérlésre nem alkalmasak", "Tipikusan PLC-alapú ipari vezérlő eszközök, a közelmúltig egyedi kommunikációval (pl. ModBus)", "Kizárólag BLE-n kommunikálnak, egyedi protokoll nélkül, kis hatótávolságú személyi hálózaton"], answer: 2, explain: "SCADA: ipari vezérlő eszközök, tipikusan PLC-alapon; a kommunikáció egyedi megoldásokon alapult (pl. ModBus)." },
      { level: "halado", q: "Az infrastruktúra-szemléletű definíció szerint mit tesz lehetővé az IoT az összekapcsolt objektumok számára?", options: ["Az eszközök vezeték nélküli energiaellátását és pontos helymeghatározását", "Valós idejű vezérlést garantált, determinisztikus késleltetéssel", "A felhasználók közötti közvetlen üzenetküldést és hanghívásokat", "Menedzsmentet, adatbányászatot és a keletkező adatokhoz való hozzáférést"], answer: 3, explain: "Az IoT infrastruktúrák együttese, amely összeköti az objektumokat, és lehetővé teszi menedzsmentjüket, az adatbányászatot és az adatokhoz való hozzáférést." },
      { level: "halado", q: "Mikor van szükség átjáróra (gateway)?", options: ["Ha az eszköz WiFi-n vagy GSM-en szabványos, biztonságos IP-kommunikációra képes", "Ha az alkalmazás és az ERP rendszer között kell adatot továbbítani a hálózaton", "Ha az eszköz több szenzort és beavatkozót tartalmaz egyetlen házban, közös táppal", "Ha az eszköznek kevés az erőforrása, vagy nincs megfelelő kommunikációs infrastruktúra"], answer: 3, explain: "Egyes eszközök önmagukban is képesek IP-kommunikációra (WiFi, GSM). Átjáró akkor kell, ha erre nem képesek." },
      { level: "halado", q: "Melyik NEM az IoT-platform feladata?", options: ["Adatáramlás biztosítása", "Végponti eszközök menedzsmentje", "Fizikai jel elektromos jellé alakítása", "„Nyers” adatok összegyűjtése, tárolása"], answer: 2, explain: "A fizikai jel ↔ elektromos jel átalakítás a végberendezések (érzékelők, beavatkozók) feladata." },
      { level: "halado", q: "Melyik elem feladata az üzleti logika és a nagyvállalati rendszerekhez (ERP, HIS) kapcsolódás?", options: ["Végberendezések", "Átjárók", "IoT-platform", "Alkalmazások"], answer: 3, explain: "Az alkalmazások: üzleti logika, ERP/HIS kapcsolat, felhasználói felület." },
      { level: "halado", q: "Mi az „okos” szenzor?", options: ["Olyan szenzor, amely önmagában képes kapcsolódni a rendszerhez", "Olyan szenzor, amelyet mikrovezérlőhöz kell illeszteni", "Mesterséges intelligenciát futtató szerver", "Egy átjárótípus"], answer: 0, explain: "A „klasszikus” szenzort mikrovezérlőhöz kell illeszteni; az „okos” önmagában kapcsolódik." },
      { level: "intenziv", q: "Milyen irányú a platformpéldán a Rule Engine és a Device Manager kapcsolata?", options: ["Device Manager → Rule Engine", "Kétirányú", "Rule Engine → Device Manager", "Nincs közöttük kapcsolat"], answer: 2, explain: "Egyirányú nyíl: Rule Engine → Device Manager." },
      { level: "intenziv", q: "Melyik blokknak van a legtöbb kapcsolata a platformpéldán?", options: ["Message Router & Communication Management", "Time-series Storage and Data Management", "Edge Interface, Message Broker, Message Bus", "Application and User Management"], answer: 0, explain: "A Message Router öt blokkhoz kapcsolódik: Time-series Storage, Rule Engine, Edge Interface, Microservices, Application and User Management." },
      { level: "intenziv", q: "Melyik NEM digitális szenzorkimenet?", options: ["I2C", "SPI", "CAN busz", "PWM"], answer: 3, explain: "Digitális szenzorkimenetek: RS-232, RS-485, I2C, SPI, CAN busz, 1Wire. A PWM a beavatkozás kimenetei között szerepel." },
      { level: "intenziv", q: "Mi NEM elvárás a decentralizált algoritmusokkal szemben?", options: ["A döntések helyi információk alapján születnek", "Egyetlen gép hibája sem állíthatja meg", "Globális óra szükséges", "Nincs teljes információ a rendszer állapotáról"], answer: 2, explain: "Épp az az elvárás, hogy nincs globális óra." },
      { level: "intenziv", q: "Melyik NEM szempont annak eldöntésében, hogy a beavatkozásról a központban vagy a végeken szülessen döntés?", options: ["Idő (késleltetés)", "Rendelkezésre álló adatok", "Rendelkezésre álló erőforrások", "A burkolat színe"], answer: 3, explain: "A szempontok: idő (késleltetés), rendelkezésre álló adatok, rendelkezésre álló erőforrások, függés." },
      { level: "intenziv", q: "Melyik NEM a beavatkozás megvalósítási módja?", options: ["Bináris kimenet", "PWM", "DAC", "1Wire"], answer: 3, explain: "A beavatkozás megvalósítása: bináris kimenet, PWM, DAC, digitális parancsok. Az 1Wire digitális szenzorkimenet." }
    ],

    sources: [
      "Szenzorhálózatok, IoT rendszerek – Első előadás (IoT-ea-01-v2), 3–30. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Szenzorhálózatok, IoT rendszerek – Második előadás (IoT-ea-02a), 2–9. dia; kivonat: docs/forras/NIXSI1IBNE.md"
    ]
  };
})();

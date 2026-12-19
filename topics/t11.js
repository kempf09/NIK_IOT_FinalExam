/* Topic 11 – IoT fogalma és referenciaarchitektúra. Module contract: docs/topic-module-spec.md.
   Single source of truth: docs/forras/NIXSI1IBNE.md (decks 01 = IoT-ea-01-v2, 02a = IoT-ea-02a).
   Gap fillers (marked .nem-dian): ITU-T Y.2060 (06/2012); A. Tamboli: Build Your Own IoT Platform (Apress, 2019). */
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
    ".t11w .t11-box ul{margin:4px 0;padding-left:20px}" +
    ".t11w .t11-cap{min-height:6.2em}" +
    ".t11w .t11-tag{display:inline-block;font-size:12px;font-weight:700;padding:1px 8px;border-radius:999px;border:1px solid currentColor;margin:0 6px 4px 0}" +
    ".t11w .t11-tag.t11-tu{color:var(--sig1)}" +
    ".t11w .t11-tag.t11-td{color:var(--sig2)}" +
    ".t11w .t11-tag.t11-ts{color:var(--muted)}" +
    ".t11w .t11-nd{color:var(--warn);font-weight:700;font-size:13px}" +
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
     cfg: { svg, nodes:{id:g}, steps:[{a:[x,y], b:[x,y], hi:[ids], dir:'up'|'down'|'', title, text, src}], dur } */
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
      if (s.dir === "up") tags.appendChild(h("span", { class: "t11-tag t11-tu", text: "↑ felfelé: adat (uplink)" }));
      if (s.dir === "down") tags.appendChild(h("span", { class: "t11-tag t11-td", text: "↓ lefelé: parancs (downlink)" }));
      if (s.src) tags.appendChild(s.src === "nd" ? h("span", { class: "t11-nd", text: "Nem szerepel a diákon" }) : h("span", { class: "t11-tag t11-ts", text: "dia " + s.src }));
      cap.appendChild(tags);
      cap.appendChild(h("h4", { text: s.title }));
      cap.appendChild(h("p", { style: "margin:0", text: s.text }));
      if (s.nd) cap.appendChild(h("p", { style: "margin:4px 0 0" }, [h("span", { class: "t11-nd", text: "Nem szerepel a diákon: " }), s.nd]));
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

  // ---------------------------------------------------------------- widget 1 (alap): okosotthon-lánc
  function smartHomeWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 200", class: "t11-big", role: "img", "aria-label": "Okosotthon: hőmérő, átjáró, felhő, telefon és radiátorszelep" });
    var P = { hom: [42, 50], atj: [127, 50], fel: [212, 50], tel: [298, 50], sz: [42, 160] };
    // the travelling dot runs just above the boxes, so it never hides a label
    var Q = {}; Object.keys(P).forEach(function (k) { Q[k] = [P[k][0], P[k][1] - 34]; });
    var nodes = {};
    svg.appendChild(sv("rect", { x: 4, y: 4, width: 82, height: 192, rx: 10, style: "fill:none;stroke:var(--border);stroke-dasharray:5 4" }));
    svg.appendChild(sv("text", { x: 45, y: 106, "text-anchor": "middle", class: "t11-sm", text: "nappali" }));
    // links
    [["hom", "atj"], ["atj", "fel"], ["fel", "tel"]].forEach(function (p) {
      svg.appendChild(sv("line", { x1: P[p[0]][0] + 36, y1: P[p[0]][1], x2: P[p[1]][0] - 36, y2: P[p[1]][1], class: "t11-edge" }));
    });
    svg.appendChild(sv("line", { x1: 110, y1: 74, x2: 60, y2: 136, class: "t11-edge" }));
    function node(id, lines, sub) {
      var g = sv("g", { class: "t11-node" });
      g.appendChild(sv("rect", { x: P[id][0] - 36, y: P[id][1] - 24, width: 72, height: 48, rx: 9 }));
      g.appendChild(label(P[id][0], P[id][1] - (sub ? 7 : 0), lines));
      if (sub) g.appendChild(sv("text", { x: P[id][0], y: P[id][1] + 12, "text-anchor": "middle", class: "t11-sm", text: sub }));
      svg.appendChild(g); nodes[id] = g;
    }
    node("hom", ["Hőmérő"], "szenzor");
    node("atj", ["Átjáró"], "router");
    node("fel", ["Felhő"], "szerver");
    node("tel", ["Telefon"], "app");
    node("sz", ["Szelep"], "aktuátor");
    r.appendChild(svg);
    var steps = [
      { a: Q.hom, b: Q.hom, hi: ["hom"], dir: "up", title: "1. Érzékel", text: "A nappaliban a hőmérő 18,5 °C-ot mér. A fizikai jelből (hőmérséklet) adat lesz.", src: "02a: 2" },
      { a: Q.hom, b: Q.atj, hi: ["hom", "atj"], dir: "up", title: "2. Továbbít (helyben)", text: "A hőmérő kis energiájú rádióval (pl. BLE vagy ZigBee) elküldi az értéket az otthoni átjárónak.", src: "01: 21" },
      { a: Q.atj, b: Q.fel, hi: ["atj", "fel"], dir: "up", title: "3. Továbbít (interneten)", text: "Az átjáró az interneten (IP) továbbítja az adatot a felhőben futó IoT platformra.", src: "01: 21–22" },
      { a: Q.fel, b: Q.fel, hi: ["fel"], dir: "up", title: "4. Feldolgoz", text: "A platform eltárolja az értéket, és egy szabály összeveti a beállított 21 °C-kal: hideg van.", src: "01: 22, 24" },
      { a: Q.fel, b: Q.tel, hi: ["fel", "tel"], dir: "up", title: "5. Megjelenít", text: "A telefonos alkalmazás érthető formában mutatja: „Nappali: 18,5 °C”.", src: "01: 23" },
      { a: Q.tel, b: Q.fel, hi: ["tel", "fel"], dir: "down", title: "6. Dönt", text: "Te (vagy egy automatikus szabály) úgy döntesz: fűtés be! A parancs a felhőbe megy.", src: "01: 18, 23" },
      { a: Q.fel, b: Q.atj, hi: ["fel", "atj"], dir: "down", title: "7. Visszaküld", text: "A felhő a parancsot az otthoni átjárónak küldi.", src: "01: 22" },
      { a: Q.atj, b: Q.sz, hi: ["atj", "sz"], dir: "down", title: "8. Beavatkozik", text: "Az átjáró továbbítja a parancsot a radiátorszelepnek, és a szelep kinyit. Az adatból újra fizikai hatás lesz.", src: "02a: 8" }
    ];
    var stop = flowPlayer(r, ctx, { svg: svg, nodes: nodes, steps: steps, dur: 900,
      intro: "Nyomd meg a Lejátszás vagy a Lépés gombot! Kék pötty: mért adat megy felfelé. Narancs pötty: parancs jön vissza." });
    r.appendChild(h("p", { class: "t11-note", text: "Egyszerűsített példa. Kék = felfelé haladó adat (uplink), narancs = lefelé haladó parancs (downlink)." }));
    return stop;
  }

  // ---------------------------------------------------------------- widget 2 (haladó): rétegböngésző
  var LAYERS = [
    { id: "dev", name: "Devices (things)", hu: "Eszközök",
      tasks: ["Kapcsolat a „fizikai világgal” (01: 20)", "Fizikai érzékelők és beavatkozók: fizikai jelet alakítanak elektromos jellé/adattá és viszont (01: 20)", "„Klasszikus” szenzor (MCU-hoz illesztve) vagy „okos” szenzor (önmagában kapcsolódik) (01: 20)"],
      ex: "lámpaoszlop, teherautó, közlekedési lámpa, kamera, hőmérő, szélmalom (01: 19 ikonjai)",
      talks: "Átjáróval (BT, BLE, ZigBee, LoRa…), vagy ha képes rá, közvetlenül IP-n (WiFi, GSM…) a platformmal (01: 21).",
      y2060: "Device layer: device capabilities" },
    { id: "gw", name: "Gateways", hu: "Átjárók",
      tasks: ["Kapcsolat a things réteg és az IoT platform között, ha az eszköz erre nem képes (01: 21)", "Ok: kevés hardvererőforrás (CPU, memória, energia) vagy nincs kommunikációs infrastruktúra (01: 21)", "Átjáró az IP világ és az eszköz-kommunikáció (BT, BLE, ZigBee, LoRa) között (01: 21)", "Opcionálisan edge computing (01: 21)"],
      ex: "router, adótorony, parabolaantenna (01: 19 ikonjai)",
      talks: "Lefelé az eszközökkel (nem-IP rádió/busz), felfelé az IoT platformmal (IP).",
      y2060: "Device layer: gateway capabilities (protokollkonverzió); network layer" },
    { id: "pl", name: "IoT Platform", hu: "IoT platform",
      tasks: ["A teljes IoT megoldás irányítása (01: 22)", "Kommunikáció a végpontokkal (01: 22)", "Adatáramlás biztosítása (01: 22)", "„Nyers” adatok összegyűjtése, tárolása (01: 22)", "Végponti eszközök menedzsmentje (01: 22)"],
      ex: "blokkjai a példán: Message Router, Time-series Storage, Rule Engine, Device Manager, ReST API… (01: 24)",
      talks: "Lefelé átjárókkal/eszközökkel, felfelé alkalmazásokkal és más rendszerekkel (01: 24 alsó sávja).",
      y2060: "Service support and application support layer" },
    { id: "app", name: "Applications", hu: "Alkalmazások",
      tasks: ["Üzleti logika megvalósítása (01: 23)", "Sok esetben nagyvállalati (enterprise) alkalmazásokhoz kapcsolódik: ERP, HIS stb. (01: 23)", "Felhasználói felület, adatok megjelenítése érthető formában (01: 23)"],
      ex: "naptár/táblázat, levél, trenddiagram, ellenőrzőlista (01: 19 ikonjai)",
      talks: "A platformmal (01: 19, 24; hogy a ReST API-n át, az nem a dián van), a felhasználóval és vállalati rendszerekkel (ERP, HIS, 01: 23).",
      y2060: "Application layer" }
  ];
  function layerWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 122", class: "t11-big", role: "img", "aria-label": "A négy réteg: Devices, Gateways, IoT Platform, Applications" });
    var id = "t11m" + (++uid); markers(svg, id);
    var nodes = {}, edges = [];
    var X = [4, 90, 176, 262], W = 74;
    LAYERS.forEach(function (L, i) {
      var g = sv("g", { class: "t11-node t11-tap", tabindex: 0, role: "button", "aria-label": L.name });
      g.appendChild(sv("rect", { x: X[i], y: 10, width: W, height: 64, rx: 9 }));
      g.appendChild(label(X[i] + W / 2, 42, L.id === "pl" ? ["IoT", "Platform"] : L.id === "app" ? ["Appli-", "cations"] : [L.name.split(" ")[0]]));
      g.addEventListener("click", function () { touch(ctx); select(i); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touch(ctx); select(i); } });
      svg.appendChild(g); nodes[L.id] = g;
      if (i < 3) {
        var ln = sv("line", { x1: X[i] + W + 2, y1: 42, x2: X[i + 1] - 2, y2: 42, class: "t11-edge", "marker-start": "url(#" + id + "n)", "marker-end": "url(#" + id + "n)" });
        svg.appendChild(ln); edges.push(ln);
      }
    });
    // direct IP link device -> platform (bypassing gateway)
    var dir = sv("path", { d: "M44,76 C44,104 212,104 212,76", class: "t11-edge", style: "stroke-dasharray:5 4", "marker-start": "url(#" + id + "n)", "marker-end": "url(#" + id + "n)" });
    svg.appendChild(dir);
    svg.appendChild(sv("text", { x: 128, y: 114, "text-anchor": "middle", class: "t11-sm", text: "közvetlen IP (WiFi, GSM)" }));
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
      info.appendChild(h("h4", { text: (L.id === "dev" ? "Végberendezések" : L.hu) + " – " + L.name }));
      info.appendChild(h("strong", { text: "Feladatai (diák):" }));
      info.appendChild(h("ul", null, L.tasks.map(function (t) { return h("li", { text: t }); })));
      info.appendChild(h("p", { style: "margin:4px 0" }, [h("strong", { text: "Példák: " }), L.ex]));
      info.appendChild(h("p", { style: "margin:4px 0" }, [h("strong", { text: "Kivel kommunikál: " }), L.talks]));
      info.appendChild(h("p", { style: "margin:4px 0" }, [h("span", { class: "t11-nd", text: "Nem a dián – ITU-T Y.2060 megfelelője: " }), L.y2060]));
    }
    select(0);
    return function () {};
  }

  // ---------------------------------------------------------------- widget 3 (intenzív): végponttól végpontig
  function e2eWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 176", class: "t11-big", role: "img", "aria-label": "Adatfolyam a négy rétegen át, felfelé és lefelé" });
    var id = "t11m" + (++uid); markers(svg, id);
    var C = [45, 130, 215, 300], names = [["Eszköz"], ["Átjáró"], ["Platform"], ["Alkal-", "mazás"]], keys = ["dev", "gw", "pl", "app"];
    var nodes = {};
    C.forEach(function (x, i) {
      var g = sv("g", { class: "t11-node" });
      g.appendChild(sv("rect", { x: x - 38, y: 6, width: 76, height: 164, rx: 10 }));
      g.appendChild(label(x, 28, names[i]));
      svg.appendChild(g); nodes[keys[i]] = g;
    });
    svg.appendChild(sv("line", { x1: 30, y1: 78, x2: 314, y2: 78, class: "t11-edge t11-up", "marker-end": "url(#" + id + "u)" }));
    svg.appendChild(sv("text", { x: 172, y: 68, "text-anchor": "middle", class: "t11-sm", text: "adat ↑ (uplink)" }));
    svg.appendChild(sv("line", { x1: 314, y1: 136, x2: 30, y2: 136, class: "t11-edge t11-down", "marker-end": "url(#" + id + "d)" }));
    svg.appendChild(sv("text", { x: 172, y: 156, "text-anchor": "middle", class: "t11-sm", text: "parancs ↓ (downlink)" }));
    r.appendChild(svg);
    var U = 78, D = 136;
    function pt(i, lane) { return [C[i], lane]; }
    var steps = [
      { a: pt(0, U), b: pt(0, U), hi: ["dev"], dir: "up", title: "Mérés az eszközön", src: "02a: 2",
        text: "Fizikai jel → adat. Analóg szenzornál feszültséget, ellenállást vagy impulzust mérünk; digitális kimenetű szenzor már adatot ad (RS-232/485, I2C, SPI, CAN, 1Wire)." },
      { a: pt(0, U), b: pt(0, U), hi: ["dev"], dir: "up", title: "Alapellenőrzés", src: "02a: 3–4, 7",
        text: "Hihető-e a jel? Logikai és fizikai határértékek (domain tudás), méréshatár, pontosság. Simítás: átlag, módusz. A mért adatnak érvényességi ideje is van." },
      { a: pt(0, U), b: pt(1, U), hi: ["dev", "gw"], dir: "up", title: "Küldés az átjárónak", src: "01: 21",
        text: "Ha az eszköz nem képes szabványos, biztonságos IP-kommunikációra, BT, BLE, ZigBee vagy LoRa kapcsolaton küldi az adatot az átjárónak." },
      { a: pt(1, U), b: pt(1, U), hi: ["gw"], dir: "up", title: "Előfeldolgozás az átjárón", src: "01: 21; 02a: 7",
        text: "Az átjáró az eszköz-kommunikáció és az IP világ között fordít; opcionálisan edge computingot végez (01: 21). A sávszélesség miatt az adat „tömöríthető”, és származtatott adat képezhető (02a: 7).",
        nd: "a két dia összekapcsolása értelmezés: a 02a: 7 nem az átjáróhoz köti a tömörítést és a származtatott adatokat, a szűrés pedig egyik dián sem szerepel." },
      { a: pt(1, U), b: pt(2, U), hi: ["gw", "pl"], dir: "up", title: "Beérkezés a platformra", src: "nd",
        text: "Az adat IP-n érkezik az Edge Interface / Message Brokerhez. A Message Router & Communication Management továbbítja a többi blokknak." },
      { a: pt(2, U), b: pt(2, U), hi: ["pl"], dir: "up", title: "Tárolás és kiértékelés", src: "01: 22",
        text: "A platform feladata a „nyers” adatok összegyűjtése, tárolása (01: 22).",
        nd: "a példán ezt a Time-series Storage végzi; a Rule Engine szabályokat értékel ki (pl. túl hideg van-e), és eseményt válthat ki (Tamboli könyve alapján)." },
      { a: pt(2, U), b: pt(3, U), hi: ["pl", "app"], dir: "up", title: "Megjelenítés, üzleti logika", src: "01: 23",
        text: "Az alkalmazás érthető formában mutatja az adatokat, megvalósítja az üzleti logikát, és kapcsolódhat vállalati rendszerekhez (ERP, HIS)." },
      { a: pt(3, D), b: pt(3, D), hi: ["app", "pl"], dir: "down", title: "Döntés", src: "01: 18, 23–24; 02a: 8",
        text: "A döntést hozhatja a felhasználó a felületen, vagy automatikusan a platform szabálymotorja. Alapja a mért adat és opcionálisan egyéb információ." },
      { a: pt(3, D), b: pt(2, D), hi: ["app", "pl"], dir: "down", title: "Parancs a platformnak", src: "nd",
        text: "Az alkalmazás például a ReST API-n adja át a parancsot. A platform (Device Manager, Message Router) a megfelelő eszközhöz címzi." },
      { a: pt(2, D), b: pt(1, D), hi: ["pl", "gw"], dir: "down", title: "Parancs az átjárónak", src: "01: 21; 02a: 8",
        text: "Az átjáró a parancsot az eszköz protokolljára fordítja. Ha késleltetés vagy kapcsolat miatt kell, a döntés helyben, a „végeken” is születhet." },
      { a: pt(1, D), b: pt(0, D), hi: ["gw", "dev"], dir: "down", title: "Beavatkozás", src: "02a: 8",
        text: "Adatból fizikai jel: kétállapotú, diszkrét vagy folytonos(nak tekinthető) kimenet. Bináris output, PWM, DAC vagy digitális parancs, pl. a szelep kinyit." },
      { a: pt(0, D), b: pt(0, U), hi: ["dev"], dir: "up", title: "Visszacsatolás", src: "nd",
        text: "Az eszköz nyugtázhatja a parancsot, és a következő mérés megmutatja a beavatkozás hatását. Ezzel a kör bezárul: mérés → döntés → beavatkozás → mérés." }
    ];
    return flowPlayer(r, ctx, { svg: svg, nodes: nodes, steps: steps, dur: 1000,
      intro: "12 lépés: 7 felfelé (adatgyűjtés, feldolgozás), 4 lefelé (vezérlés), 1 visszacsatolás. Minden lépésnél látod, melyik diára épül." });
  }

  // ---------------------------------------------------------------- widget 4 (intenzív): a 24. dia platformja
  var PB = {
    ms: { x: 8, y: 116, w: 86, h: 64, l: ["Micro-", "services"], n: "Microservices",
      role: "Kisegítő szolgáltatások kis, önálló egységekben, pl. értesítés küldése (e-mail, SMS) vagy segédfunkciók, amelyeket a többi blokk és az API is használhat." },
    ts: { x: 8, y: 14, w: 86, h: 64, l: ["Time-series", "Storage &", "Data Mgmt"], n: "Time-series Storage and Data Management",
      role: "Az időbélyeges mérési adatok tárolása és kezelése. Ez valósítja meg a „nyers” adatok összegyűjtését, tárolását (01: 22)." },
    re: { x: 116, y: 14, w: 92, h: 64, l: ["Rule", "Engine"], n: "Rule Engine",
      role: "Szabályokat értékel ki a beérkező és a tárolt adatokon (feltétel → akció), és eseményt, riasztást vagy eszközparancsot indít." },
    api: { x: 8, y: 218, w: 86, h: 64, l: ["ReST API", "Interface"], n: "ReST API Interface",
      role: "Szabványos HTTP (ReST) interfész, amelyen alkalmazások és más rendszerek adatot kérnek le vagy parancsot adnak." },
    mr: { x: 116, y: 116, w: 92, h: 64, l: ["Message", "Router &", "Comm. Mgmt"], n: "Message Router & Communication Management",
      role: "A platform belső „postása”: a beérkező üzeneteket a megfelelő blokkhoz (tárolás, szabálymotor, alkalmazások) irányítja, és kezeli a kommunikációt." },
    dm: { x: 232, y: 14, w: 96, h: 64, l: ["Device", "Manager"], n: "Device Manager",
      role: "A végponti eszközök menedzsmentje (01: 22): nyilvántartás, állapot, konfiguráció, parancsok az eszközöknek." },
    ei: { x: 116, y: 218, w: 92, h: 64, l: ["Edge", "Interface,", "Msg Broker,", "Msg Bus"], n: "Edge Interface, Message Broker, Message Bus",
      role: "A végpontok felé néző kapu: itt csatlakoznak az eszközök és átjárók, pl. egy MQTT-brokeren át (lásd 14. tétel). Az üzenetek a buszon haladnak tovább." },
    aum: { x: 232, y: 116, w: 96, h: 166, l: ["Application", "and User", "Manage-", "ment"], n: "Application and User Management",
      role: "Felhasználók, alkalmazások és jogosultságaik kezelése: ki melyik eszközt és adatot érheti el." }
  };
  // [a, b, kind]: "b" = kétirányú, "f" = csak a → b (a 24. dia leírása szerint); API–EI: két külön, ellentétes nyíl, mint a dián
  var PE = [
    ["ms", "ts", "b"], ["ms", "mr", "b"], ["ms", "api", "b"], ["mr", "ts", "b"], ["re", "ts", "b"], ["mr", "re", "b"],
    ["re", "dm", "f"], ["dm", "aum", "b"], ["re", "aum", "b"], ["mr", "aum", "f"], ["mr", "ei", "b"], ["api", "ei", "f"], ["ei", "api", "f"], ["ei", "aum", "f"]
  ];
  function platformWidget(el, ctx) {
    var r = root(el);
    var svg = sv("svg", { viewBox: "0 0 340 388", role: "img", "aria-label": "A 24. dia IoT platform példája, koppintható blokkokkal" });
    var id = "t11m" + (++uid); markers(svg, id);
    svg.appendChild(sv("rect", { x: 4, y: 4, width: 332, height: 286, rx: 14, style: "fill:none;stroke:var(--muted);stroke-width:1.5" }));
    function c(k) { var b = PB[k]; return [b.x + b.w / 2, b.y + b.h / 2]; }
    function edgePath(a, b) {
      if (a === "api" && b === "ei") return "M94,240 L116,240";
      if (a === "ei" && b === "api") return "M116,262 L94,262";
      var A = PB[a], B = PB[b], ca = c(a), cb = c(b);
      // clip the centre-to-centre line to the box borders
      function clip(box, from, to) {
        var dx = to[0] - from[0], dy = to[1] - from[1];
        var tx = dx ? (box.w / 2) / Math.abs(dx) : Infinity, ty = dy ? (box.h / 2) / Math.abs(dy) : Infinity;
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
      g.appendChild(label(b.x + b.w / 2, b.y + b.h / 2, b.l, null, b.l.length > 3 ? 14 : 15));
      g.addEventListener("click", function () { touch(ctx); select(k); });
      g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touch(ctx); select(k); } });
      svg.appendChild(g); nodes[k] = g;
    });
    // external band
    [60, 170, 280].forEach(function (x) {
      svg.appendChild(sv("line", { x1: x, y1: 294, x2: x, y2: 330, class: "t11-edge", "marker-start": "url(#" + id + "n)", "marker-end": "url(#" + id + "n)" }));
    });
    var band = sv("g", { class: "t11-node t11-tap", tabindex: 0, role: "button", "aria-label": "Devices / Things, Applications, Other Systems" });
    band.appendChild(sv("rect", { x: 4, y: 334, width: 332, height: 50, rx: 10 }));
    band.appendChild(label(60, 359, ["Devices /", "Things"]));
    band.appendChild(label(170, 359, ["Applications"]));
    band.appendChild(label(280, 359, ["Other", "Systems"]));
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
        info.appendChild(h("p", { style: "margin:0", text: "Koppints egy blokkra: kiemelődnek a kapcsolatai, és lent látod a szerepét. 8 blokk, 13 belső kapcsolat és 14 nyíl (a ReST API és az Edge Interface közötti kapcsolatot két ellentétes nyíl jelöli, mint a dián); a nyilak iránya a dia szerinti." }));
        return;
      }
      if (k === "ext") {
        nodes.ext.classList.add("t11-sel");
        Object.keys(PB).forEach(function (n) { nodes[n].classList.add("t11-dim"); });
        info.appendChild(h("h4", { text: "Devices / Things – Applications – Other Systems" }));
        info.appendChild(h("p", { style: "margin:4px 0", text: "A dián a platform alatti külön sáv; a platform és a sáv között három kétirányú nyíl van. A dia nem jelöli, hogy ezek melyik belső blokkhoz futnak." }));
        info.appendChild(h("p", { style: "margin:4px 0" }, [h("span", { class: "t11-nd", text: "Nem a dián: " }), "az eszközök jellemzően az Edge Interface / Message Broker felől, az alkalmazások és más rendszerek a ReST API felől csatlakoznak."]));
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
      info.appendChild(h("strong", { text: "Kapcsolatai a dián (" + links.length + "):" }));
      info.appendChild(h("ul", null, links.map(function (t) { return h("li", { text: t }); })));
      info.appendChild(h("p", { style: "margin:4px 0" }, [h("span", { class: "t11-nd", text: "Szerep (nem a dián, Tamboli könyve alapján): " }), b.role]));
    }
    select(null);
    return function () {};
  }

  // ---------------------------------------------------------------- content
  var ND = function (inner) { return '<div class="nem-dian">' + inner + "</div>"; };

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["11"] = {
    id: "11",
    sections: [
      // ===================================================== ALAP
      {
        id: "alap-mi-az-iot", level: "alap", src: "01: 3, 5–6",
        title: "Mi az IoT? Egyszerűen",
        html:
          "<p>Az <strong>Internet of Things (IoT)</strong>, magyarul a <em>dolgok internete</em>, olyan hétköznapi és ipari tárgyakból áll, amelyekbe érzékelőt, egy kis számítógépet és hálózati kapcsolatot építettek. Ezek a „dolgok” (things) maguktól, ember nélkül küldenek adatot más eszközöknek és rendszereknek.</p>" +
          "<p><strong>Hasonlat:</strong> képzeld el, hogy a lakásod tárgyai „beszélni” tanulnak. A hőmérő szól, hogy hideg van. A villanyóra jelenti, mennyit fogyasztottál. A kapu szól, ha valaki becsönget. Mindegyik ugyanazon a közös hálózaton, az interneten „beszél”.</p>" +
          "<ul><li><strong>Szenzor (érzékelő):</strong> a „szem és fül”. Valamit mér a világból, például hőmérsékletet, fényt vagy mozgást.</li>" +
          "<li><strong>Beavatkozó (aktuátor, actuator):</strong> a „kéz”. Csinál valamit a világban, például kinyit egy szelepet vagy felkapcsol egy lámpát.</li>" +
          "<li><strong>Hálózat:</strong> a „hang”, amin a tárgyak üzennek.</li>" +
          "<li><strong>Feldolgozó rendszer:</strong> az „agy”, általában egy távoli szerver vagy felhő. Összegyűjti az adatokat, és dönt.</li></ul>" +
          "<p><strong>Egy kis történelem:</strong> az előadás szerint az első IoT eszköznek egy 1982-es kólaautomatát tartják a Carnegie Mellon egyetemen, amely az ARPANET hálózatra volt kötve. Az „IoT” kifejezés keresettsége a Google Trends szerint 2014 után ugrott meg.</p>" +
          "<p><strong>Rokon fogalmak:</strong> az <em>M2M</em> (gép–gép kommunikáció) és az ipari <em>SCADA</em> rendszerek. Az M2M gépek közti, ember nélküli kommunikáció. A SCADA (Supervisory Control and Data Acquisition) ipari folyamatok felügyeleti vezérlése és adatgyűjtése.</p><div class='nem-dian'><p>Tipikusan PLC-kkel, és egy emberi operátor felügyeli a folyamatot.</p></div><p>A különbségeket a haladó szinten nézzük meg.</p>",
        keyPoints: [
          "IoT = érzékelőkkel, szoftverrel és hálózati kapcsolattal felszerelt fizikai tárgyak hálózata.",
          "A „dolgok” emberi közreműködés nélkül cserélnek adatot.",
          "Szenzor mér, beavatkozó cselekszik, a háttérrendszer gyűjt és dönt.",
          "Első IoT eszköznek az 1982-es, ARPANET-re kötött CMU kólaautomatát tartják."
        ]
      },
      {
        id: "alap-lanc", level: "alap", src: "01: 18; 02a: 2, 8",
        title: "Az alaplánc: érzékel → továbbít → feldolgoz → beavatkozik",
        html:
          "<p>A legtöbb IoT rendszer ezt a kört járja be; a beavatkozás nem mindig része (sok rendszer csak figyel, pl. flottakövetés, szállítmánykövetés – 01: 12; a 18. dián a központi doboz szövegében a „[beavatkozás]” szögletes zárójelben áll). Az előadás „nulladik közelítésű” architektúrája (18. dia) így rajzolja: a <strong>Világból</strong> egy <strong>Mérés</strong> nyíl vezet a központi feldolgozáshoz, onnan egy <strong>Beavatkozás</strong> nyíl vissza a Világba.</p>" +
          "<ol><li><strong>Érzékel:</strong> a szenzor a fizikai jelből adatot csinál („Fizikai jel → adat”, 02a: 2).</li>" +
          "<li><strong>Továbbít:</strong> az adat hálózaton eljut a központba.</li>" +
          "<li><strong>Feldolgoz:</strong> a központ kiértékeli, elemzi és következtetést von le („Adat kiértékelés, adat elemzés, következtetés, akció”, 01: 18).</li>" +
          "<li><strong>Beavatkozik:</strong> a döntés parancsként visszamegy, és a beavatkozó az adatból újra fizikai hatást csinál („Adatból fizikai jel”, 02a: 8).</li></ol>" +
          "<p><strong>Okosotthon-példa:</strong> a nappali hőmérője 18,5 °C-ot mér. Az érték az otthoni átjárón át a felhőbe megy. A telefonod mutatja, hogy hideg van. Te (vagy egy szabály) bekapcsolod a fűtést, és a parancs visszafelé jut el a radiátorszelepig. Próbáld ki lent!</p>" +
          "<p>A 18. dia azt is kiemeli, hogy a feldolgozó rendszer a világ egy <em>modelljével</em> dolgozik („Egy nézete a világnak – Probléma/feladat – Domain tudás !!!”), és tárolja a beállításokat (Config) és a múltbeli adatokat (History).</p>",
        widget: smartHomeWidget,
        keyPoints: [
          "Alaplánc: érzékelés → továbbítás → feldolgozás → beavatkozás, majd újra mérés.",
          "18. dia: Világ → Mérés → (kiértékelés, elemzés, következtetés, akció) → Beavatkozás → Világ.",
          "A felfelé menő út a mért adat, a lefelé menő út a parancs.",
          "A döntéshez modell és domain tudás kell."
        ]
      },
      {
        id: "alap-teruletek", level: "alap", src: "01: 7–17",
        title: "Hol találkozol vele? Néhány alkalmazási terület",
        html:
          "<p>Az IoT ott hasznos, ahol sok helyen kell folyamatosan mérni, és az adatok alapján jobban (gyorsabban, olcsóbban, biztonságosabban) lehet dönteni. Néhány hétköznapi példa az előadás listájából:</p>" +
          "<ul><li><strong>Otthon:</strong> okos fűtés és világítás, riasztó, öntözés, okosóra (fogyasztói terület).</li>" +
          "<li><strong>Gyár:</strong> a gép jelzi, mielőtt elromlana (megelőző karbantartás).</li>" +
          "<li><strong>Egészség:</strong> idős emberek felügyelete otthon, elesés érzékelése.</li>" +
          "<li><strong>Város:</strong> okos parkolók, igény szerint kapcsolt közvilágítás, légszennyezettség-mérés.</li>" +
          "<li><strong>Mezőgazdaság:</strong> okos öntözés, állatok egészségének figyelése.</li>" +
          "<li><strong>Energia:</strong> okos villany-, gáz- és vízmérők.</li>" +
          "<li><strong>Szállítás:</strong> járművek és hűtött szállítmányok követése.</li></ul>" +
          "<p>A haladó szinten mind a 9 terület szerepel, a diák pontos példáival.</p>",
        keyPoints: [
          "Az IoT ott hasznos, ahol sok helyen, folyamatosan kell mérni és dönteni.",
          "Tipikus példák: okosotthon, megelőző karbantartás, okosmérő, flottakövetés, okos öntözés."
        ]
      },
      // ===================================================== HALADÓ
      {
        id: "definiciok", level: "halado", src: "01: 3–4",
        title: "Az IoT hivatalos definíciói",
        html:
          "<p>A 3–4. dia három forrásból idéz definíciót. Vizsgán érdemes legalább egyet szó szerint tudni, és a lényegüket magyarul összefoglalni.</p>" +
          "<table><thead><tr><th>Forrás</th><th>Definíció (eredeti szöveg)</th><th>Lényege</th></tr></thead><tbody>" +
          "<tr><td>Oracle</td><td>„The Internet of Things (IoT) describes the network of physical objects—“things”—that are embedded with sensors, software, and other technologies for the purpose of connecting and exchanging data with other devices and systems over the internet.”</td><td>Fizikai tárgyak hálózata; beágyazott szenzor + szoftver; adatcsere az interneten.</td></tr>" +
          "<tr><td>IBM</td><td>„A “thing” is any object with embedded electronics that can transfer data over a network — without any human interaction.”</td><td>A „dolog” bármi, ami beágyazott elektronikával, ember nélkül küld adatot.</td></tr>" +
          "<tr><td>IEEE publ. („Internet of Things: a definition &amp; taxonomy”)</td><td>„Group of infrastructures interconnecting connected objects and allowing their management, data mining and the access to the data they generate.”</td><td>Infrastruktúrák együttese: összeköti az objektumokat, és lehetővé teszi menedzsmentjüket, az adatbányászatot és az adatokhoz való hozzáférést.</td></tr>" +
          "</tbody></table>" +
          "<p><strong>Connected object</strong> (4. dia): „Sensor(s) and/or actuator(s) carrying out a specific function and that are able to communicate with other equipment. It is part of an infrastructure allowing the transport, storage, processing and access to the generated data by users or other systems.”</p>" +
          "<p>Magyarul: egy vagy több szenzor és/vagy beavatkozó, amely egy konkrét funkciót lát el, és más berendezésekkel kommunikálni tud. Egy olyan infrastruktúra része, amely a keletkező adatok szállítását, tárolását, feldolgozását és a felhasználók vagy más rendszerek általi elérését biztosítja.</p>" +
          "<p>Az Oracle-idézet szerint az eszközök köre a hétköznapi háztartási tárgyaktól a kifinomult ipari eszközökig terjed. Az idézet számai: „more than 7 billion connected IoT devices today”, várhatóan „10 billion by 2020 and 22 billion by 2025”. Ezek az idézett forrás becslései.</p>" +
          "<p><strong>Értelmezés (nem a dián):</strong> az IEEE-definíció <em>négy feladata</em> (összekapcsolás, menedzsment, adatbányászat, adathozzáférés) és a connected object <em>négy adatművelete</em> (szállítás, tárolás, feldolgozás, hozzáférés) előre vetíti a referenciaarchitektúra rétegeit.</p>" +
          ND("<p><strong>Kiegészítés, ITU-T Y.2060 (2012):</strong> „A global infrastructure for the information society, enabling advanced services by interconnecting (physical and virtual) things based on existing and evolving interoperable information and communication technologies.” Ez a szabványos definíció fizikai és <em>virtuális</em> dolgokról beszél, és az együttműködő (interoperable) IKT-technológiákat hangsúlyozza.</p>"),
        keyPoints: [
          "Oracle: fizikai tárgyak hálózata, beágyazott szenzorokkal és szoftverrel, adatcsere az interneten.",
          "IBM: a „thing” beágyazott elektronikájú tárgy, amely emberi közreműködés nélkül továbbít adatot.",
          "IEEE: infrastruktúrák, amelyek összekötik a connected objecteket, és lehetővé teszik menedzsmentjüket, az adatbányászatot és az adathozzáférést.",
          "Connected object: szenzor(ok) és/vagy aktuátor(ok), konkrét funkció, kommunikál, egy adat-infrastruktúra része."
        ]
      },
      {
        id: "jellemzok", level: "halado", src: "01: 3–6, 20–21, 25–31",
        title: "Alapvető jellemzők; M2M, IoT és SCADA",
        html:
          "<h4>Jellemzők a diák alapján</h4>" +
          "<ul><li><strong>Fizikai világhoz kötött:</strong> a things réteg érzékelőkkel és beavatkozókkal kapcsolódik a „fizikai világhoz” (01: 20).</li>" +
          "<li><strong>Ember nélküli adatcsere:</strong> „without any human interaction” (01: 3, IBM).</li>" +
          "<li><strong>Központi aggregálás:</strong> az eszközök adatait egy központi rendszerbe aggregáljuk (01: 6).</li>" +
          "<li><strong>Heterogén eszközök:</strong> „Rendkívül széles a megoldások köre”, a háztartási tárgytól az ipari eszközig. Igénybevétel, pontosság, megbízhatóság, méret és fogyasztás szerint más-más megoldás kell (01: 3, 20).</li>" +
          "<li><strong>Erőforrás-korlátos eszközök:</strong> sok eszközön nincs elegendő hardvererőforrás (CPU, memória, energia) az IP-kommunikációhoz, ezért átjáró kell (01: 21). A „Constrained devices” a tárgy témái között is szerepel (01: 32).</li>" +
          "<li><strong>Nagy darabszám:</strong> milliárdos nagyságrendű eszközszám (01: 3).</li>" +
          "<li><strong>Biztonság és megbízhatóság:</strong> „akár szó szerint élet-halál kérdése lehet” (01: 25). A biztonság három pillére a bizalmasság, az integritás és a rendelkezésre állás (CIA, 01: 27–30).</li></ul>" +
          "<h4>IoT és „társai” (6. dia)</h4>" +
          "<table><thead><tr><th></th><th>A dia szövege</th><th>Hálózat / protokoll</th></tr></thead><tbody>" +
          "<tr><td><strong>M2M</strong> (machine to machine)</td><td>„Autonóm eszközök közötti kommunikáció (humán közreműködés nélkül).”</td><td>„rendszer függő és könnyen lehet, hogy valamilyen IP-től eltérő megoldást használ.”</td></tr>" +
          "<tr><td><strong>IoT</strong> (Internet of Things)</td><td>„Az eszközök adatait egy központi rendszerbe aggregáljuk.”</td><td>„A végponti eszközök használhatnak nem-IP protokollt, de ebben az esetben átjárókon keresztül mégis kapcsolódnak az internet hálózathoz.”</td></tr>" +
          "<tr><td><strong>SCADA</strong> (supervisory control and data acquisition)</td><td>„Ipari vezérlő eszközök, tipikusan PLC alapon.”</td><td>„Egészen a közelmúltig a hálózati kapcsolat nem volt jellemző rájuk, a kommunikáció egyedi kommunikációs megoldásokon alapult (pl. ModBus).”</td></tr>" +
          "</tbody></table>" +
          "<p><strong>A különbség egy mondatban:</strong> az M2M autonóm eszközök közötti, humán közreműködés nélküli, rendszerfüggő kommunikáció. Az IoT ezzel szemben az internethez kapcsolódó, központilag aggregált adatokra épül; a nem-IP végpontokat átjárók kötik be. A SCADA hagyományosan zárt, PLC-alapú ipari felügyeleti rendszer.</p>" +
          ND("<p><strong>Az ITU-T Y.2060 alapvető jellemzői</strong> (fundamental characteristics):</p><ul>" +
            "<li><em>Interconnectivity:</em> bármi összekapcsolható a globális kommunikációs infrastruktúrával.</li>" +
            "<li><em>Things-related services:</em> a dolgokhoz kötött szolgáltatások, a dolgok korlátai között (pl. adatvédelem).</li>" +
            "<li><em>Heterogeneity:</em> eltérő hardverplatformok és hálózatok.</li>" +
            "<li><em>Dynamic changes:</em> az eszközök állapota változik (alvás/ébrenlét, csatlakozás/lecsatlakozás, hely, sebesség).</li>" +
            "<li><em>Enormous scale:</em> a kezelendő eszközök és adatok óriási mennyisége.</li></ul>" +
            "<p>Ezek jól illeszkednek a diák jellemzőihez: heterogén eszközök, milliárdos darabszám, átjárókon át megvalósuló összekapcsolás.</p>"),
        keyPoints: [
          "Jellemzők: fizikai világhoz kötött, ember nélküli adatcsere, központi aggregálás, heterogén és erőforrás-korlátos eszközök, nagy darabszám.",
          "M2M: autonóm eszközök közti, rendszerfüggő, akár nem-IP kommunikáció.",
          "IoT: központi aggregálás; a nem-IP végpontok átjárón át kapcsolódnak az internethez.",
          "SCADA: PLC-alapú ipari vezérlés, régen nem hálózatos, egyedi protokollok (pl. ModBus).",
          "Biztonság: CIA, azaz bizalmasság, integritás, rendelkezésre állás."
        ]
      },
      {
        id: "alkalmazasi-teruletek", level: "halado", src: "01: 7–17",
        title: "Alkalmazási területek a diák szerint",
        html:
          "<p>A 7. dia kilenc területet sorol fel. A 8–17. dia mindegyikhez példákat ad. Vizsgán elég 4–5 területet 2–3 példával, de a felsorolást érdemes tudni.</p>" +
          "<table><thead><tr><th>Terület</th><th>Példák a diákról</th></tr></thead><tbody>" +
          "<tr><td>Ipari (industrial and manufacturing)</td><td>megelőző karbantartás (használat, elhasználódás); igények valós idejű kezelése; energiahatékonyság; biztonsági rendszerek (problémák detektálása); szakértői rendszerek</td></tr>" +
          "<tr><td>Fogyasztói (consumer)</td><td>okos otthonok (biztonság, HVAC, okos világítás, energiaellátás, öntözés); viselhető eszközök (okosórák… okos öltözet); háziállat (követés, okos ajtó)</td></tr>" +
          "<tr><td>Kereskedelem, marketing</td><td>célzott reklámok (pl. kirakatban); vevői viselkedés figyelése; árukövetés (raktárkészlet, lopás); vezetői felelősségbiztosítás objektív kockázatok alapján; end-to-end integritás</td></tr>" +
          "<tr><td>Egészségügy</td><td>otthonápolás; prediktív és preventív egészségügy; demens és idős emberek felügyelete; eszközök nyilvántartása, követése; gyógyszerkövetés; távoli (tele)medicina; elesés/rosszullét érzékelése</td></tr>" +
          "<tr><td>Szállítás és logisztika</td><td>flottakövetés; városgondnoksági járművek útvonaltervezése; hűtött szállítmányok követése; jármű- és szállítmánykövetés; megelőző karbantartás</td></tr>" +
          "<tr><td>Mezőgazdaság</td><td>okos öntözés és trágyázás; okos világítás (pl. szárnyasoknál); élőállat-monitorozás; drón alapú földterület-vizsgálat; termelő–fogyasztó lánc követése; robot alapú mezőgazdaság; időjárás-monitorozás</td></tr>" +
          "<tr><td>Energia</td><td>fúrótorony-ellenőrzés; napelemfarmok és szélturbinák távoli monitorozása, karbantartása; veszélyes üzemek (pl. atomerőmű) monitorozása; okos mérők (elektromosság, gáz, víz); használattól függő tarifák</td></tr>" +
          "<tr><td>Okos városok</td><td>légszennyezettség mérése; mikroklíma alapú előrejelzés; igény alapú szemétszállítás és közvilágítás; okos közlekedési lámpák; okos parkolók; okos kamerák; infrastruktúra (utak, hidak) állapotkövetése</td></tr>" +
          "<tr><td>Katonaság és kormányzat</td><td>terrorfenyegetés azonosítása mozgási minták alapján; tömegmonitorozás drónokkal; robbanóanyag-érzékelők; katonák valós idejű követése; vízszint- és áramlásszenzorok (árvíz)</td></tr>" +
          "</tbody></table>" +
          "<p><strong>Példa a diáról (16. dia):</strong> a városi hősziget-hatás Budapesten. 2010 nyarán a belváros a térképek −6…6 skáláján nappal kb. +4…+6, éjjel kb. +2…+4 (a dián nincs mértékegység).</p>" +
          ND("<p>Értelmezés: az ilyen eltérés-térképek a „mikroklíma alapú előrejelzés” (okos városok) bemenetei lehetnek; a dia nem írja le, milyen mérésből készültek (valószínűleg műholdas adat).</p>"),
        keyPoints: [
          "Kilenc terület: ipar, fogyasztói, kereskedelem, egészségügy, szállítás/logisztika, mezőgazdaság, energia, okos város, katonaság/kormányzat.",
          "Visszatérő minta: megelőző karbantartás, követés (tracking), távoli monitorozás, igény alapú működés.",
          "Okos mérők (villany, gáz, víz) és használattól függő tarifák: energiaipar."
        ]
      },
      {
        id: "referencia-architektura", level: "halado", src: "01: 19–23",
        title: "A referenciaarchitektúra: Devices – Gateways – Platform – Applications",
        html:
          "<p>A 19. dia „IoT távolról” címmel négy egymás melletti elemre bontja az IoT megoldást (forrás: Build Your Own IoT Platform, Apress):</p>" +
          "<ol><li><strong>Devices (things), végberendezések:</strong> „Az IoT megoldások kulcsfontosságú elemei – kapcsolat a fizikai világgal”. Fizikai érzékelők és beavatkozók, amelyek „fizikai jeleket alakítanak elektromos jellé/adattá és viszont”.</li>" +
          "<li><strong>Gateways, átjárók:</strong> „a things réteg és az IoT platform közötti kapcsolat kialakítását biztosítja ha erre az eszköz nem képes”. Átjáró „az IP világ és az eszköz kommunikáció (BT, BLE, ZigBee, LoRa, stb.) között”. „Opcionálisan Edge computing képességek is.”</li>" +
          "<li><strong>IoT Platform:</strong> „A teljes IoT megoldás irányítása; Kommunikáció a végpontokkal; Adatáramlás biztosítása; „Nyers” adatok összegyűjtése, tárolása; Végponti eszközök menedzsmentje”.</li>" +
          "<li><strong>Applications, alkalmazások:</strong> „Üzleti logika megvalósítása”, sok esetben vállalati (enterprise) rendszerekhez kapcsolódva (ERP, HIS); „Felhasználói felület, adatok megjelenítése (érthető formában)”.</li></ol>" +
          "<p><strong>Mikor kell átjáró?</strong> Egyes eszközök önmagukban képesek szabványos és biztonságos IP-kommunikációra (WiFi, GSM stb.). Ha viszont az eszközön nincs elegendő hardvererőforrás (CPU, memória, energia), vagy nincs megfelelő kommunikációs infrastruktúra (pl. vidéki területek, rural areas), akkor átjáró kell.</p>" +
          "<p><strong>Klasszikus vagy okos szenzor?</strong> A „klasszikus” szenzort egy MCU-hoz kell illeszteni, az „okos” szenzor önmagában képes kapcsolódni a rendszerhez (01: 20).</p>" +
          "<p>Tapintsd meg a rétegeket lent: kiemelődik a réteg, a feladatai és a szomszédai.</p>" +
          ND("<p><strong>Általános rétegmodell: az ITU-T Y.2060 IoT referenciamodellje.</strong> Négy réteg, és két, mindegyik réteget átfogó képességcsoport:</p>" +
            "<table><thead><tr><th>Y.2060 réteg</th><th>Tartalma</th><th>A diák elemei közül</th></tr></thead><tbody>" +
            "<tr><td>Application layer</td><td>IoT-alkalmazások</td><td>Applications</td></tr>" +
            "<tr><td>Service support and application support layer</td><td>általános (adatfeldolgozás, -tárolás) és specifikus támogató képességek</td><td>IoT Platform</td></tr>" +
            "<tr><td>Network layer</td><td>hálózati képességek (hozzáférés, mobilitás, AAA) és szállítási (transport) képességek</td><td>az átjáró–platform IP-kapcsolat, az internet</td></tr>" +
            "<tr><td>Device layer</td><td>eszközképességek (közvetlen vagy átjárón át történő kommunikáció, ad-hoc hálózat, alvás/ébredés) és átjáróképességek (több interfész, protokollkonverzió)</td><td>Devices + Gateways</td></tr>" +
            "</tbody></table>" +
            "<p>A rétegeket átfogó két csoport: <em>Management capabilities</em> (eszközkezelés, hibakezelés, konfiguráció, forgalomkezelés) és <em>Security capabilities</em> (hitelesítés, jogosultság, titkosság, integritás). Az Y.2060 az átjárót az eszközréteghez sorolja, a diák külön elemként kezelik. A lényeg azonos: az átjáró protokollt alakít át.</p>"),
        widget: layerWidget,
        keyPoints: [
          "Négy elem: Devices (things) → Gateways → IoT Platform → Applications.",
          "Things: kapcsolat a fizikai világgal; érzékelők/beavatkozók: fizikai jel ↔ elektromos jel/adat.",
          "Gateway: things ↔ platform kapcsolat, ha az eszköz nem képes IP-re (kevés erőforrás vagy nincs infrastruktúra); opcionálisan edge computing.",
          "Platform: irányítás, kommunikáció a végpontokkal, adatáramlás, nyers adatok gyűjtése/tárolása, eszközmenedzsment.",
          "Applications: üzleti logika, ERP/HIS kapcsolat, felhasználói felület, megjelenítés."
        ]
      },
      // ===================================================== INTENZÍV
      {
        id: "retegek-kapcsolatai", level: "intenziv", src: "01: 19–24; 02a: 2–9",
        title: "A rétegek feladatai és kapcsolatai részletesen",
        html:
          "<table><thead><tr><th>Réteg</th><th>Feladatai</th><th>Kapcsolatai</th></tr></thead><tbody>" +
          "<tr><td><strong>Devices (things)</strong></td><td>mérés (fizikai jel → adat), beavatkozás (adat → fizikai jel); jellemzőik: igénybevétel (fogyasztói, ipari, katonai), pontosság, megbízhatóság, méret, fogyasztás (01: 20)</td><td>lefelé a fizikai világ; felfelé az átjáró nem-IP kapcsolaton (BT, BLE, ZigBee, LoRa), vagy közvetlenül a platform IP-n (WiFi, GSM) (01: 21)</td></tr>" +
          "<tr><td><strong>Gateways</strong></td><td>összeköttetés things ↔ platform; átjárás az IP világ és az eszköz-kommunikáció között; opcionálisan edge computing (01: 21)</td><td>lefelé sok eszköz; felfelé az IoT platform IP-n</td></tr>" +
          "<tr><td><strong>IoT Platform</strong></td><td>a teljes megoldás irányítása; kommunikáció a végpontokkal; adatáramlás; nyers adatok gyűjtése, tárolása; végponti eszközök menedzsmentje (01: 22)</td><td>lefelé eszközök/átjárók, felfelé alkalmazások és más rendszerek; a platform alatti sávval kétirányú kapcsolat (01: 24)</td></tr>" +
          "<tr><td><strong>Applications</strong></td><td>üzleti logika; felhasználói felület, érthető megjelenítés (01: 23)</td><td>a platform; a felhasználó; vállalati rendszerek (ERP, HIS) (01: 23)</td></tr>" +
          "</tbody></table>" +
          "<h4>Hol szülessen a döntés? (02a: 8–9)</h4>" +
          "<p>A beavatkozásról dönthet a <strong>központ</strong>, a <strong>végek</strong> (eszköz, edge), „esetleg a kettő között” (átjáró). Szempontok a dia szerint: <em>idő (késleltetés)</em>, <em>rendelkezésre álló adatok</em>, <em>rendelkezésre álló erőforrások</em>, <em>függés</em>. Kérdés az <em>autonóm működés</em> is, „akár csökkentett módban”, és a működés hiba esetén.</p>" +
          "<p>Nagy rendszereknél (02a: 9): „a rendszer összes adata alapján születő döntés lenne a legoptimálisabb, de a gyűjtés túl sok kommunikáció”. A decentralizált algoritmusoktól elvárt, hogy:</p>" +
          "<ul><li>teljes információ nélkül is működjenek;</li><li>helyi információk alapján döntsenek;</li><li>egyetlen gép meghibásodása miatt se álljanak meg;</li><li>ne legyen globális óra.</li></ul>" +
          "<h4>Kapcsolat a felelősségek szétosztásával (01: 26)</h4>" +
          "<p>A rendszert alkotóelemekre bontva a feladatokat és felelősségeket szét kell osztani (ne maradjon ki semmi), és az együttműködésben egyértelmű kell legyen az adatok és parancsok értelmezése. A dia példája a Mars Climate Orbiter (1999): a Földről angolszász egységekben (pound-seconds) küldött parancsokat nem váltották át metrikusra (newton-seconds).</p>" +
          ND("<p><strong>A rétegközi kapcsolatok tipikus megvalósítása:</strong> eszköz–átjáró között rövid hatótávú vagy LPWAN rádió (BLE, ZigBee, LoRa); átjáró–platform között IP fölött üzenetprotokoll, gyakran MQTT publish/subscribe (14. tétel); platform–alkalmazás között ReST/HTTP API. Az Y.2060 szerint a menedzsment- és biztonsági képességek minden rétegen átnyúlnak.</p>"),
        keyPoints: [
          "Things ↔ Gateway: nem-IP rádió (BT, BLE, ZigBee, LoRa); okos eszköz közvetlenül IP-n (WiFi, GSM) a platformmal.",
          "Gateway ↔ Platform: IP; az átjáró protokollt fordít, és edge-feldolgozást végezhet.",
          "Platform ↔ Applications és más rendszerek: kétirányú kapcsolat (01: 24; hogy ez tipikusan ReST API-n át megy, az nem a dián van).",
          "A döntés helye (központ, edge, köztes) a késleltetéstől, az elérhető adatoktól és erőforrásoktól, valamint a függéstől függ.",
          "Decentralizált döntés: helyi információ, nincs globális óra, egy gép hibája nem állíthatja meg."
        ]
      },
      {
        id: "platform-pelda", level: "intenziv", src: "01: 22, 24",
        title: "Az IoT platform belseje: a 24. dia példája",
        html:
          "<p>A 24. dia egy IoT platform belső felépítését mutatja. Egy nagy keret a platform; alatta külön sáv: <strong>Devices / Things – Applications – Other Systems</strong>, a platform és a sáv között három kétirányú nyíllal.</p>" +
          "<p><strong>A platform 8 blokkja:</strong></p>" +
          "<ul><li>bal oldalon <em>Microservices</em>;</li>" +
          "<li>felső sorban <em>Time-series Storage and Data Management</em>, <em>Rule Engine</em>, <em>Device Manager</em>;</li>" +
          "<li>középen <em>Message Router &amp; Communication Management</em>;</li>" +
          "<li>alsó sorban <em>ReST API Interface</em> és <em>Edge Interface, Message Broker, Message Bus</em>;</li>" +
          "<li>jobb oldalon nagy blokként <em>Application and User Management</em>.</li></ul>" +
          "<p><strong>Kapcsolatok a dia szerint:</strong></p>" +
          "<ul><li>Microservices ↔ Time-series Storage, ↔ Message Router, ↔ ReST API;</li>" +
          "<li>Message Router ↔ Time-series Storage (és egy külön Message Router → Time-series Storage nyíl);</li>" +
          "<li>Rule Engine ↔ Time-series Storage (és egy Rule Engine → Time-series Storage nyíl);</li>" +
          "<li>Message Router ↔ Rule Engine (és Message Router → Rule Engine);</li>" +
          "<li>Rule Engine → Device Manager;</li>" +
          "<li>Device Manager ↔ Application and User Management;</li>" +
          "<li>Rule Engine ↔ Application and User Management;</li>" +
          "<li>Message Router → Application and User Management (vastag, egyirányú);</li>" +
          "<li>Message Router ↔ Edge Interface;</li>" +
          "<li>ReST API ↔ Edge Interface (két ellentétes nyíl);</li>" +
          "<li>Edge Interface → Application and User Management.</li></ul>" +
          ND("<p><strong>Értelmezés: hogyan függ össze a 22. dia feladataival?</strong> (a diák nem párosítják a feladatokat a blokkokkal; ez a szerző olvasata a blokknevek alapján)</p>" +
          "<ul><li>„Kommunikáció a végpontokkal”: Edge Interface / Message Broker.</li>" +
          "<li>„Adatáramlás biztosítása”: Message Router &amp; Communication Management.</li>" +
          "<li>„Nyers adatok összegyűjtése, tárolása”: Time-series Storage.</li>" +
          "<li>„Végponti eszközök menedzsmentje”: Device Manager.</li>" +
          "<li>„A teljes IoT megoldás irányítása”: Rule Engine, valamint Application and User Management.</li></ul>") +
          "<p>A lenti widget a telefonos kijelzőhöz egy 3×3-as rácsba rendezi a blokkokat, a dia elrendezéséhez a lehető legközelebb: felül Time-series Storage, Rule Engine, Device Manager; középen Microservices, Message Router és a két sort átfogó Application and User Management; alul ReST API és Edge Interface. Eltérés a diától: ott a Microservices a bal szélen, az Application and User Management a jobb szélen álló nagy blokk. A kapcsolatok és a nyílirányok a diáéi; a ReST API és az Edge Interface közötti két ellentétes nyíl itt is két külön nyíl. A párhuzamos „extra” nyilakat (pl. Message Router → Time-series Storage) egy vonal jelöli.</p>" +
          ND("<p><strong>A blokkok szerepe</strong> (a dia csak a neveket adja; a szerepek A. Tamboli: <em>Build Your Own IoT Platform</em>, Apress, 2019 könyvén alapulnak, ebből a forrásból való a 19. dia is):</p><ul>" +
            "<li><em>Edge Interface, Message Broker, Message Bus:</em> itt csatlakoznak az eszközök és átjárók, jellemzően egy üzenetbrokeren át (pl. MQTT).</li>" +
            "<li><em>Message Router &amp; Communication Management:</em> az üzeneteket a megfelelő belső blokkhoz irányítja.</li>" +
            "<li><em>Time-series Storage:</em> az időbélyeges mérési adatok tárolása.</li>" +
            "<li><em>Rule Engine:</em> feltétel → akció szabályok kiértékelése; riasztást vagy eszközparancsot indít.</li>" +
            "<li><em>Device Manager:</em> eszköznyilvántartás, állapot, parancsok.</li>" +
            "<li><em>ReST API:</em> HTTP-interfész alkalmazásoknak és más rendszereknek.</li>" +
            "<li><em>Microservices:</em> kisegítő szolgáltatások, pl. értesítések.</li>" +
            "<li><em>Application and User Management:</em> felhasználók, alkalmazások, jogosultságok.</li></ul>"),
        widget: platformWidget,
        keyPoints: [
          "8 blokk: Microservices, Time-series Storage, Rule Engine, Device Manager, Message Router, ReST API, Edge Interface/Message Broker/Bus, Application and User Management.",
          "A Message Router a központi csomópont: Time-series Storage, Rule Engine, Edge Interface, Microservices, Application and User Management.",
          "Rule Engine → Device Manager (a dián); jelentése: a szabály eredménye eszközparancs lehet (értelmezés, nem a dián).",
          "Alatta külön sáv: Devices/Things – Applications – Other Systems, kétirányú nyilakkal."
        ]
      },
      {
        id: "adatfolyam", level: "intenziv", src: "01: 18, 21–24; 02a: 2–9",
        title: "Adatgyűjtés → adatfeldolgozás → vezérlés lépésről lépésre",
        html:
          "<h4>1. Adatgyűjtés (mérés): 02a: 2–7</h4>" +
          "<ul><li><strong>Fizikai jel → adat.</strong> Közvetlen mérés analóg szenzorral: analóg jel (ellenállás, feszültség) vagy impulzus (impulzusszám, impulzusszélesség). Digitális kimenetű szenzornál „mi már adatot (digitális jelet) kapunk”: RS-232, RS-485, I2C, SPI, CAN bus, 1Wire.</li>" +
          "<li><strong>Alapellenőrzés:</strong> „a jel önmagában hihető?” Logikai és fizikai határértékek, domain tudás. Sokszor több jellemzőt együtt kell vizsgálni („mikor forr a víz?”). Az ismételhetőséghez az alsó bitek eldobása nem megbízható megoldás: 199 = 11000111 és 200 = 11001000 az alsó 4 bitben különbözik, így 3 bit eldobása után is eltérnek (24 és 25), 4 bit eldobása után viszont egyeznek. Az egymáshoz közeli értékek mindig átléphetnek egy ilyen határt, ezért a dia más ötletet kér: átlag, módusz.</li>" +
          "<li><strong>Szenzorkérdések:</strong> adatlap, méréshatár, pontosság, reagálási idő/késleltetés, hőmérsékletfüggés, kalibráció (időben változhat → NVRAM). A jelek időállandója eltérő: lassan változó (környezeti hőmérséklet) vagy nagyon gyors (vaku).</li>" +
          "<li><strong>Idő:</strong> a mért adatnak érvényességi ideje van (vezérlés, riasztás, gyűjtés); latency (felhő). Hiányzó adatoknál a pótlás nem triviális. Sávszélesség miatt adat-„tömörítés”: származtatott adatok használata.</li></ul>" +
          "<h4>2. Adatfeldolgozás: 01: 18, 22, 24</h4>" +
          "<ul><li>A 18. dia központi doboza: „Adat kiértékelés, adat elemzés, következtetés, akció, [beavatkozás]”, Config és History tárral, a világ modellje (domain tudás) alapján.</li>" +
          "<li>Az átjáró edge computinggal már helyben előfeldolgozhat (01: 21).</li>" +
          "<li>A platformon: nyers adatok gyűjtése és tárolása (Time-series Storage), szabálykiértékelés (Rule Engine), továbbítás az alkalmazásoknak (01: 22, 24).</li>" +
          "<li>Az alkalmazásban: üzleti logika és megjelenítés (01: 23).</li></ul>" +
          "<h4>3. Vezérlés (beavatkozás): 02a: 8</h4>" +
          "<ul><li><strong>„Adatból fizikai jel”:</strong> két állapotú, diszkrét, folytonos(nak tekinthető) kimenet. Megvalósítás: bináris output, PWM, DAC, [digitális parancsok].</li>" +
          "<li>A döntés alapja a mért adat, opcionálisan egyéb információ.</li>" +
          "<li>Helye: központban vagy a végeken, esetleg a kettő között (késleltetés, adatok, erőforrások, függés).</li>" +
          "<li>Autonóm működés, akár csökkentett módban, ha a kapcsolat vagy a központ kiesik.</li></ul>" +
          ND("<h4>A teljes kör lépésenként, a rétegeken át</h4>" +
            "<p><strong>Uplink (telemetria, felfelé):</strong></p>" +
            "<ol><li>Az eszköz mér és digitalizál.</li><li>Helyi ellenőrzést végez, időbélyeget tesz az adatra.</li><li>Elküldi az átjárónak (nem-IP rádió).</li><li>Az átjáró protokollt fordít, és előfeldolgoz: szűr, aggregál, tömörít.</li><li>IP-n továbbítja a platform eszközinterfészének (brokernek).</li><li>A platform irányítja, tárolja, és szabályokkal kiértékeli az adatot.</li><li>Az alkalmazás megjeleníti, üzleti logikát futtat, vállalati rendszerekbe továbbít.</li></ol>" +
            "<p><strong>Downlink (vezérlés, lefelé):</strong></p>" +
            "<ol start=\"8\"><li>Döntés: automatikus szabály vagy felhasználói művelet.</li><li>A platform a parancsot a célzott eszközhöz címzi (eszközmenedzsment).</li><li>Az átjáró az eszköz protokolljára fordítja.</li><li>Az eszköz végrehajtja: a beavatkozó fizikai hatást hoz létre.</li><li>Nyugta és új mérés: a hatás visszamérhető, a kör zárt (visszacsatolás).</li></ol>" +
            "<p>Ez az ITU-T Y.2060 rétegmodelljére és a 24. dia platformblokkjaira épülő általános leírás. A diák csak az elemeit adják (18. dia, 02a: 2–9), a lépéssort nem.</p>"),
        widget: e2eWidget,
        keyPoints: [
          "Adatgyűjtés: fizikai jel → adat (analóg: feszültség, ellenállás, impulzus; digitális: RS-232/485, I2C, SPI, CAN, 1Wire), hihetőségvizsgálat, érvényességi idő.",
          "Feldolgozás: edge előfeldolgozás az átjárón, majd tárolás, szabálykiértékelés és üzleti logika a platformon és az alkalmazásban.",
          "Vezérlés: adat → fizikai jel (bináris output, PWM, DAC, digitális parancs).",
          "Uplink = mért adat felfelé; downlink = parancs lefelé; a következő mérés zárja a kört.",
          "A döntés helye a késleltetéstől, az adatoktól és az erőforrásoktól függ; kell autonóm, csökkentett mód is."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "01: 3–24; 02a: 2–9",
        title: "Felelet-vázlat a szóbeli vizsgára",
        html:
          "<p>A tételcím minden tagmondata, és hogy mit mondj hozzá. Kb. 8–10 perces felelet.</p>" +
          "<table><thead><tr><th>A tétel kérdése</th><th>Mit mondj (sorrendben)</th></tr></thead><tbody>" +
          "<tr><td>1. Az IoT fogalma</td><td>Oracle-definíció (fizikai tárgyak + szenzor + szoftver + adatcsere az interneten). IBM: „thing” ember nélkül küld adatot. IEEE: infrastruktúrák, connected object (szenzor/aktuátor, funkció, kommunikáció, adat-infrastruktúra része). Első eszköz: CMU kólaautomata, 1982.</td></tr>" +
          "<tr><td>2. Alapvető jellemzők</td><td>Fizikai világ ↔ adat; ember nélküli adatcsere; központi aggregálás; heterogén, sokszor erőforrás-korlátos eszközök; nagy darabszám; átjárók a nem-IP eszközökhöz; biztonság (CIA). Elhatárolás: M2M, IoT, SCADA (6. dia).</td></tr>" +
          "<tr><td>3. Alkalmazási területek</td><td>A 9 terület felsorolása, és 3–4 kifejtve egy-két példával: ipari megelőző karbantartás; okosotthon; okos mérők; okos város (parkolás, közvilágítás); egészségügy (idősek felügyelete).</td></tr>" +
          "<tr><td>4. Referenciaarchitektúra</td><td>Rajzold fel a négy elemet balról jobbra: Devices → Gateways → IoT Platform → Applications. Előtte röviden a nulladik közelítés: Világ – Mérés – feldolgozás – Beavatkozás (18. dia). Megemlíthető az általános ITU-T Y.2060 modell is.</td></tr>" +
          "<tr><td>5. Devices szerepe</td><td>Kapcsolat a fizikai világgal; szenzor és beavatkozó (fizikai jel ↔ adat); klasszikus vagy okos szenzor; igénybevétel, pontosság, méret, fogyasztás szerinti választás.</td></tr>" +
          "<tr><td>6. Gateways szerepe</td><td>Things ↔ platform kapcsolat, ha az eszköz nem tud IP-t: kevés CPU, memória, energia, vagy nincs infrastruktúra. IP ↔ BT/BLE/ZigBee/LoRa átjárás; opcionálisan edge computing.</td></tr>" +
          "<tr><td>7. Platform szerepe</td><td>Az 5 feladat (22. dia). A 24. dia blokkjai: Edge Interface/Broker, Message Router, Time-series Storage, Rule Engine, Device Manager, ReST API, Microservices, App &amp; User Mgmt.</td></tr>" +
          "<tr><td>8. Applications szerepe</td><td>Üzleti logika; vállalati rendszerek (ERP, HIS); felhasználói felület, érthető megjelenítés.</td></tr>" +
          "<tr><td>9. Rétegek feladatai, kapcsolatai</td><td>Kétirányú lánc. Eszköz–átjáró nem-IP, átjáró–platform IP, platform–alkalmazás API. Okos eszköz közvetlenül is mehet a platformra. A döntés helye: központ, edge vagy köztes, a késleltetés, az adatok, az erőforrások és a függés alapján.</td></tr>" +
          "<tr><td>10. Adatgyűjtés</td><td>Fizikai jel → adat: analóg vagy digitális interfész. Hihetőségvizsgálat, méréshatár, pontosság, időállandó, érvényességi idő.</td></tr>" +
          "<tr><td>11. Adatfeldolgozás</td><td>Edge előfeldolgozás (szűrés, származtatott adat), tárolás (time-series), szabálymotor, elemzés, üzleti logika, megjelenítés.</td></tr>" +
          "<tr><td>12. Vezérlés</td><td>Döntés (szabály vagy felhasználó) → parancs lefelé → beavatkozó: bináris output, PWM, DAC, digitális parancs. Autonóm, csökkentett mód hiba esetén. A visszamérés zárja a kört.</td></tr>" +
          "</tbody></table>" +
          "<p><strong>Rajz a felelethez:</strong> négy doboz egy sorban, fölöttük a felfelé mutató „adat” nyíl, alattuk a lefelé mutató „parancs” nyíl. Az átjáró és a platform közé írd: IP. Az eszköz és az átjáró közé: BT/BLE/ZigBee/LoRa.</p>" +
          "<p><strong>Ha van idő:</strong> biztonság (CIA, 01: 27–30) és tervezési szempontok (end-to-end gondolkodás, felelősségek szétosztása, Mars Climate Orbiter, 01: 25–26).</p>",
        keyPoints: [
          "Sorrend: fogalom → jellemzők (M2M/IoT/SCADA) → területek → architektúra → 4 réteg szerepe → kapcsolatok → adat és vezérlés körforgása.",
          "Mindig rajzolj: 4 doboz, felfelé adat, lefelé parancs.",
          "A platformnál említsd a 22. dia 5 feladatát és a 24. dia blokkjait."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mit jelent az IoT rövidítés, és mi a lényege egy mondatban?", a: "Internet of Things, a dolgok internete. Érzékelőkkel, szoftverrel és hálózati kapcsolattal ellátott fizikai tárgyak hálózata, amelyek ember nélkül cserélnek adatot." },
      { level: "alap", q: "Mi a különbség a szenzor és a beavatkozó (aktuátor) között?", a: "A szenzor a fizikai jelből adatot csinál (mér). A beavatkozó az adatból fizikai hatást hoz létre (pl. szelepet nyit)." },
      { level: "alap", q: "Mi az IoT alaplánca?", a: "Érzékel → továbbít → feldolgoz → (beavatkozik), és a következő mérés újra indítja a kört. A beavatkozás nem mindig része: sok rendszer csak figyel (pl. flottakövetés, szállítmánykövetés – 01: 12); a 18. dián a központi doboz szövegében áll „[beavatkozás]” szögletes zárójelben." },
      { level: "alap", q: "Mit ábrázol a 18. dia „nulladik közelítésű” architektúrája?", a: "Világ → Mérés → központi feldolgozás (adatkiértékelés, elemzés, következtetés, akció; Config, History; a világ modellje) → Beavatkozás → Világ." },
      { level: "alap", q: "Mit tartanak az első IoT eszköznek?", a: "Az 1982-es, ARPANET hálózatra kötött kólaautomatát a Carnegie Mellon egyetemen." },
      { level: "alap", q: "Mondj három hétköznapi IoT példát!", a: "Pl. okos termosztát vagy fűtés, okos villanyóra (okos mérő), okosóra, okos parkoló, idős ember elesésének érzékelése." },
      { level: "alap", q: "Mit jelent az uplink és a downlink egy IoT rendszerben?", a: "Uplink: a mért adat felfelé halad (eszköz → platform → alkalmazás). Downlink: a parancs lefelé halad (döntés → platform → átjáró → beavatkozó)." },
      { level: "halado", q: "Mi az IBM IoT-definíciója a „thing”-re?", a: "„A “thing” is any object with embedded electronics that can transfer data over a network — without any human interaction.”" },
      { level: "halado", q: "Mi az IEEE-forrás IoT-definíciója?", a: "„Group of infrastructures interconnecting connected objects and allowing their management, data mining and the access to the data they generate.”" },
      { level: "halado", q: "Mi a connected object a 4. dia szerint?", a: "Szenzor(ok) és/vagy aktuátor(ok), amelyek egy konkrét funkciót látnak el, és más berendezésekkel kommunikálnak. Egy olyan infrastruktúra részei, amely az adatok szállítását, tárolását, feldolgozását és elérését biztosítja." },
      { level: "halado", q: "Mi az M2M a 6. dia szerint?", a: "Autonóm eszközök közötti kommunikáció humán közreműködés nélkül. Rendszerfüggő, és könnyen lehet, hogy IP-től eltérő megoldást használ." },
      { level: "halado", q: "Miben más az IoT, mint az M2M (6. dia)?", a: "Az IoT-ban az eszközök adatait egy központi rendszerbe aggregáljuk. A nem-IP végpontok átjárókon keresztül mégis kapcsolódnak az internethez." },
      { level: "halado", q: "Mi a SCADA, és mi jellemző a kommunikációjára?", a: "Supervisory control and data acquisition: ipari vezérlő eszközök, tipikusan PLC alapon. A közelmúltig nem volt jellemző a hálózati kapcsolat; egyedi kommunikációs megoldásokat használtak (pl. ModBus)." },
      { level: "halado", q: "Sorold fel a 7. dia kilenc alkalmazási területét!", a: "Ipari, fogyasztói, kereskedelem/marketing, egészségügy, szállítás és logisztika, mezőgazdaság, energia, okos városok, katonaság és kormányzat." },
      { level: "halado", q: "Melyik a referenciaarchitektúra négy eleme (19. dia)?", a: "Devices (things), Gateways, IoT Platform, Applications." },
      { level: "halado", q: "Mi a things réteg szerepe (20. dia)?", a: "Kapcsolat a fizikai világgal. Fizikai érzékelők és beavatkozók, amelyek fizikai jeleket alakítanak elektromos jellé/adattá és viszont." },
      { level: "halado", q: "Mi a különbség a „klasszikus” és az „okos” szenzor között?", a: "A klasszikus szenzort egy MCU-hoz kell illeszteni. Az okos szenzor önmagában képes kapcsolódni a rendszerhez." },
      { level: "halado", q: "Mikor kell átjáró (gateway), és mi a feladata?", a: "Ha az eszköz nem képes szabványos, biztonságos IP-kommunikációra, mert kevés a hardvererőforrása (CPU, memória, energia), vagy nincs kommunikációs infrastruktúra. Ilyenkor átjár az IP világ és az eszköz-kommunikáció (BT, BLE, ZigBee, LoRa) között; opcionálisan edge computingot is végez." },
      { level: "halado", q: "Sorold fel az IoT platform öt feladatát (22. dia)!", a: "A teljes IoT megoldás irányítása; kommunikáció a végpontokkal; adatáramlás biztosítása; „nyers” adatok összegyűjtése, tárolása; végponti eszközök menedzsmentje." },
      { level: "halado", q: "Mi az alkalmazási réteg szerepe (23. dia)?", a: "Üzleti logika megvalósítása; sok esetben vállalati alkalmazásokhoz (ERP, HIS) kapcsolódik; felhasználói felület, az adatok érthető megjelenítése." },
      { level: "intenziv", q: "Melyik a 24. dia IoT platformjának nyolc blokkja?", a: "Microservices; Time-series Storage and Data Management; Rule Engine; Device Manager; Message Router & Communication Management; ReST API Interface; Edge Interface, Message Broker, Message Bus; Application and User Management." },
      { level: "intenziv", q: "Mi kapcsolódik a 24. dián a Message Routerhez?", a: "Time-series Storage, Rule Engine, Edge Interface, Microservices (kétirányúan), és egyirányú, vastag nyíllal az Application and User Management." },
      { level: "intenziv", q: "Milyen kapcsolat van a 24. dián a Rule Engine és a Device Manager között, és mit jelent?", a: "Egyirányú: Rule Engine → Device Manager (a dián). Jelentése (értelmezés, nem a dián): egy szabály eredménye eszközparancs lehet, amit a Device Manager juttat el az eszközhöz." },
      { level: "intenziv", q: "Hogyan lesz a fizikai jelből adat (02a: 2)?", a: "Analóg szenzornál közvetlen méréssel: analóg jel (ellenállás, feszültség) vagy impulzus (szám, szélesség). Digitális kimenetű szenzornál már adatot kapunk: RS-232, RS-485, I2C, SPI, CAN bus, 1Wire." },
      { level: "intenziv", q: "Milyen formában lesz az adatból fizikai jel a beavatkozásnál (02a: 8)?", a: "Két állapotú, diszkrét vagy folytonos(nak tekinthető) kimenet: bináris output, PWM, DAC, digitális parancsok." },
      { level: "intenziv", q: "Milyen szempontok döntik el, hogy a beavatkozásról a központ vagy a végek döntenek (02a: 8)?", a: "Idő (késleltetés), rendelkezésre álló adatok, rendelkezésre álló erőforrások, függés. Kérdés az autonóm működés is, akár csökkentett módban, hiba esetén." },
      { level: "intenziv", q: "Mik az elvárások a decentralizált algoritmusokkal szemben (02a: 9)?", a: "Nincs teljes információ a rendszer állapotáról; a döntések helyi információk alapján születnek; egyetlen gép meghibásodása sem állíthatja meg; nincs globális óra." },
      { level: "intenziv", q: "Melyik az ITU-T Y.2060 referenciamodell négy rétege? (nem a diákon)", a: "Application layer; service support and application support layer; network layer; device layer. Ezeken átnyúlnak a management és a security képességek." },
      { level: "intenziv", q: "Mondd el az uplink lépéseit eszköztől alkalmazásig! (nem a diákon)", a: "Mérés, digitalizálás → helyi ellenőrzés → küldés az átjárónak → protokollfordítás és edge előfeldolgozás → IP-n a platform broker/edge interfészére → router, tárolás (time-series), szabálymotor → megjelenítés és üzleti logika az alkalmazásban." },
      { level: "intenziv", q: "Mondd el a downlink lépéseit döntéstől beavatkozásig! (nem a diákon)", a: "Döntés (szabálymotor vagy felhasználó) → parancs a platformnak (pl. ReST API) → Device Manager / Router a célzott eszközhöz címzi → az átjáró az eszköz protokolljára fordítja → a beavatkozó végrehajtja (bináris kimenet, PWM, DAC) → nyugta, új mérés." }
    ],

    quiz: [
      { level: "alap", q: "Melyik írja le legjobban az IoT-t?", options: ["Érzékelőkkel, szoftverrel és hálózati kapcsolattal ellátott fizikai tárgyak, amelyek ember nélkül cserélnek adatot", "Okostelefonok közötti csevegőalkalmazás", "Egyetlen szerveren futó adatbázis", "Kizárólag vezetékes ipari terepbusz"], answer: 0, explain: "Az Oracle- és az IBM-definíció szerint fizikai tárgyak hálózatáról van szó, amelyek ember nélkül küldenek adatot (01: 3)." },
      { level: "alap", q: "Mit csinál a beavatkozó (aktuátor)?", options: ["Fizikai jelből adatot készít", "Adatból fizikai hatást hoz létre", "Adatot tárol a felhőben", "Protokollt fordít"], answer: 1, explain: "Beavatkozás: „Adatból fizikai jel” (02a: 8). A mérés a szenzor feladata." },
      { level: "alap", q: "Mi a helyes sorrend az IoT alapláncában, ha a rendszer be is avatkozik?", options: ["Beavatkozik → érzékel → feldolgoz → továbbít", "Feldolgoz → érzékel → beavatkozik → továbbít", "Érzékel → továbbít → feldolgoz → beavatkozik", "Továbbít → beavatkozik → érzékel → feldolgoz"], answer: 2, explain: "18. dia: Világ → „Mérés” nyíl → központi doboz („Adat kiértékelés, adat elemzés, következtetés, akció, [beavatkozás]”) → „Beavatkozás” nyíl → Világ. A doboz szövegében a beavatkozás szögletes zárójelben áll: nem minden rendszer avatkozik be, sok csak figyel (pl. flottakövetés)." },
      { level: "alap", q: "Mit tartanak az első IoT eszköznek az előadás szerint?", options: ["Egy 1982-es, ARPANET-re kötött kólaautomatát a Carnegie Mellon egyetemen", "Egy 1999-es okoshűtőt", "Az első okostelefont", "Egy SCADA-vezérlőt az 1970-es évekből"], answer: 0, explain: "5. dia: „1982 - Carnegie Mellon univ. - network (ARPANET) connected coke machine”." },
      { level: "alap", q: "Melyik NEM szerepel a 7. dia alkalmazási területei között?", options: ["Mezőgazdaság", "Energia", "Okos városok", "Számítógépes játékfejlesztés"], answer: 3, explain: "A kilenc terület: ipari, fogyasztói, kereskedelem, egészségügy, szállítás, mezőgazdaság, energia, okos város, katonaság/kormányzat." },
      { level: "halado", q: "A 6. dia szerint mi jellemző az IoT-ra az M2M-mel szemben?", options: ["Kizárólag IP-alapú végpontok lehetnek", "Az eszközök adatait egy központi rendszerbe aggregáljuk; a nem-IP végpontok átjárókon át kapcsolódnak az internethez", "Csak PLC-alapú ipari eszközök", "Az eszközök soha nem kommunikálnak egymással"], answer: 1, explain: "6. dia, IoT: központi aggregálás; nem-IP protokoll esetén átjárókon keresztül kapcsolódnak az internethez." },
      { level: "halado", q: "Melyik állítás igaz a SCADA rendszerekre a 6. dia szerint?", options: ["Mindig felhőalapúak", "Csak fogyasztói eszközökben használják", "Tipikusan PLC alapú ipari vezérlő eszközök, a közelmúltig egyedi kommunikációval (pl. ModBus)", "Kizárólag BLE-n kommunikálnak"], answer: 2, explain: "6. dia: „Ipari vezérlő eszközök, tipikusan PLC alapon… egyedi kommunikációs megoldásokon alapult (pl. ModBus).”" },
      { level: "halado", q: "Az IEEE-definíció szerint mit tesz lehetővé az IoT infrastruktúra a connected objectek számára?", options: ["Csak az áramellátást", "Csak a firmware-frissítést", "Kizárólag a kijelzést", "Menedzsmentet, adatbányászatot és a keletkező adatokhoz való hozzáférést"], answer: 3, explain: "„…allowing their management, data mining and the access to the data they generate.” (01: 3–4)" },
      { level: "halado", q: "Mikor van szükség átjáróra (gateway) a 21. dia szerint?", options: ["Mindig, minden eszközhöz", "Csak az alkalmazási réteg és az ERP között", "Csak ha az eszköz WiFi-t használ", "Ha az eszközön nincs elegendő hardvererőforrás (CPU, memória, energia), vagy nincs megfelelő kommunikációs infrastruktúra"], answer: 3, explain: "Egyes eszközök önmagukban is képesek IP-re (WiFi, GSM). Átjáró akkor kell, ha erre nem képesek." },
      { level: "halado", q: "Melyik NEM az IoT platform feladata a 22. dia szerint?", options: ["Adatáramlás biztosítása", "Végponti eszközök menedzsmentje", "Fizikai jel elektromos jellé alakítása", "„Nyers” adatok összegyűjtése, tárolása"], answer: 2, explain: "A fizikai jel ↔ elektromos jel átalakítás a things réteg (érzékelők, beavatkozók) feladata (01: 20)." },
      { level: "halado", q: "Melyik réteg feladata az üzleti logika és a vállalati rendszerekhez (ERP, HIS) kapcsolódás?", options: ["Devices", "Gateways", "IoT Platform", "Applications"], answer: 3, explain: "23. dia: Applications: üzleti logika, ERP/HIS kapcsolat, felhasználói felület." },
      { level: "halado", q: "Mi az „okos” szenzor a 20. dia szerint?", options: ["Olyan szenzor, amely önmagában képes kapcsolódni a rendszerhez", "Olyan szenzor, amelyet MCU-hoz kell illeszteni", "Mesterséges intelligenciát futtató szerver", "Egy átjárótípus"], answer: 0, explain: "A „klasszikus” szenzort MCU-hoz kell illeszteni; az „okos” önmagában kapcsolódik." },
      { level: "intenziv", q: "A 24. dia példáján melyik blokk felel leginkább a „nyers” adatok tárolásáért?", options: ["Rule Engine", "ReST API Interface", "Time-series Storage and Data Management", "Microservices"], answer: 2, explain: "A blokknévből következik (Time-series Storage and Data Management, 01: 24). Hogy ez a 22. dia „nyers adatok összegyűjtése, tárolása” feladatát valósítja meg, az értelmezés: a diák nem párosítják a feladatokat a blokkokkal." },
      { level: "intenziv", q: "Milyen irányú a 24. dián a Rule Engine és a Device Manager kapcsolata?", options: ["Device Manager → Rule Engine", "Kétirányú", "Rule Engine → Device Manager", "Nincs közöttük kapcsolat"], answer: 2, explain: "A dia leírása szerint: Rule Engine → Device Manager (egyirányú)." },
      { level: "intenziv", q: "Melyik blokk áll a 24. dián a legtöbb kapcsolat középpontjában, és irányítja az üzeneteket?", options: ["Message Router & Communication Management", "Device Manager", "Microservices", "ReST API Interface"], answer: 0, explain: "A Message Router a Time-series Storage-hoz, a Rule Engine-hez, az Edge Interface-hez, a Microservices-hez és az Application and User Managementhez kapcsolódik." },
      { level: "intenziv", q: "Melyik NEM digitális szenzorkimenet a 02a: 2. dia listájában?", options: ["I2C", "SPI", "CAN bus", "PWM"], answer: 3, explain: "A digitális szenzorkimenetek: RS-232, RS-485, I2C, SPI, CAN bus, 1Wire (02a: 2). A PWM a beavatkozás kimenetei között szerepel (02a: 8). Vigyázat: a 02a: 2 az analóg, közvetlen mérésnél az „impulzus szélesség”-et is felsorolja mért mennyiségként, de nem digitális kimenetként; ezért itt a PWM a helyes válasz." },
      { level: "intenziv", q: "Mi NEM elvárás a decentralizált algoritmusokkal szemben (02a: 9)?", options: ["A döntések helyi információk alapján születnek", "Egyetlen gép hibája sem állíthatja meg", "Globális óra szükséges", "Nincs teljes információ a rendszer állapotáról"], answer: 2, explain: "A dia szerint épp az elvárás, hogy nincs globális óra." },
      { level: "intenziv", q: "Downlink: mi a helyes sorrend?", options: ["Beavatkozó → átjáró → platform → döntés", "Döntés → platform → átjáró → beavatkozó", "Platform → döntés → beavatkozó → átjáró", "Átjáró → döntés → platform → beavatkozó"], answer: 1, explain: "A parancs a döntéstől (szabálymotor vagy felhasználó) a platformon és az átjárón át jut a beavatkozóig." },
      { level: "intenziv", q: "Melyik NEM szempont a 02a: 8. dián annak eldöntésében, hogy központban vagy a végeken történjen a beavatkozásról való döntés?", options: ["Idő (késleltetés)", "Rendelkezésre álló adatok", "Rendelkezésre álló erőforrások", "A burkolat színe"], answer: 3, explain: "A dia szempontjai: idő (késleltetés), rendelkezésre álló adatok, rendelkezésre álló erőforrások, függés." },
      { level: "intenziv", q: "Az ITU-T Y.2060 modelljében (nem a diákon) melyik réteghez tartoznak az átjáróképességek (gateway capabilities)?", options: ["Application layer", "Service support and application support layer", "Network layer", "Device layer"], answer: 3, explain: "Az Y.2060 a gateway capabilities-t (több interfész, protokollkonverzió) a device layerbe sorolja; a diák külön elemként kezelik." }
    ],

    sources: [
      "Bringye Zsolt: Szenzorhálózatok, IoT rendszerek – Első előadás (IoT-ea-01-v2), 3–26. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Bringye Zsolt: Szenzorhálózatok, IoT rendszerek – Második előadás (IoT-ea-02a), 2–9. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "A diák által idézett definíciók: Oracle, IBM; „Internet of Things: a definition & taxonomy” (IEEE publ.)",
      "Nem a diákon: ITU-T Y.2060 (06/2012) Overview of the Internet of things – IoT-definíció, alapvető jellemzők, referenciamodell (device, network, service/application support, application layer; management és security képességek)",
      "Nem a diákon: A. Tamboli: Build Your Own IoT Platform, Apress, 2019 – a 24. dia platformblokkjainak szerepe (a 19. dia ábrájának forrása is)",
      "Nem a diákon: az uplink/downlink lépéssor általános leírása, a fenti két forrás alapján"
    ]
  };
})();

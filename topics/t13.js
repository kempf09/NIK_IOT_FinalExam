/* Topic 13 – IoT-kommunikáció tervezése, PAN / LAN / WAN. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NIXSI1IBNE.md (deck 01: 3, 21; deck 02a: 26–43) and docs/forras/ZH-jegyzet.md (points 10–11) only.
   Chart positions (ZH: 10 figure) are approximate readings (≈) and are shown as such. */
(function () {
  "use strict";

  // ---------------------------------------------------------------- helpers
  var SVGNS = "http://www.w3.org/2000/svg";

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

  // All SVG text is >= 13 user units on 340-wide viewBoxes (widget is about 272 px wide on a 360 px phone), so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t13w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t13w *{box-sizing:border-box}" +
    ".t13w .t13-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t13w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;touch-action:manipulation;margin:0}" +
    ".t13w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t13w svg{display:block;width:100%;max-width:560px;height:auto;margin:0 auto}" +
    ".t13w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t13w svg text.t13-b{font-weight:700}" +
    ".t13w svg text.t13-sm{font-size:13px;fill:var(--muted)}" +
    ".t13w svg .t13-tap{cursor:pointer}" +
    ".t13w svg .t13-tap:focus{outline:none}" +
    ".t13w svg .t13-tap:focus-visible circle,.t13w svg .t13-tap:focus-visible rect{stroke:var(--accent);stroke-width:3;stroke-dasharray:4 2}" +
    ".t13w .t13-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t13w .t13-box p{margin:0 0 4px}" +
    ".t13w .t13-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t13w .t13-good{color:var(--good);font-weight:700}" +
    ".t13w .t13-bad{color:var(--bad);font-weight:700}" +
    ".t13w .t13-lab{font-weight:700;margin:10px 0 2px}" +
    ".t13w .t13-list{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}" +
    ".t13w .t13-list button{font-weight:500;padding:6px 10px}" +
    ".t13w .t13-tw{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:8px 0;border:1px solid var(--border);border-radius:10px}" +
    ".t13w table{border-collapse:collapse;width:100%;font-size:13px}" +
    ".t13w th,.t13w td{border-bottom:1px solid var(--border);padding:6px 6px;text-align:left;vertical-align:top}" +
    ".t13w th{background:var(--bg);white-space:nowrap}" +
    ".t13w tr.t13-off td{color:var(--muted);opacity:.55}" +
    ".t13w td.t13-name{font-weight:700;white-space:nowrap}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t13w" });
    el.appendChild(r);
    return r;
  }

  // ---------------------------------------------------------------- widget 1: trade-off (alap)
  // Every example and "price" is taken from the range/data-rate chart (ZH: 10), the comparison table (02a: 41),
  // the Wi-Fi slides (02a: 38–40), the 5G design slide (02a: 36) and the power scale (02a: 26).
  var TRADE = {
    "000": { ex: "Válassz legalább egy kívánságot a fenti gombokkal.", cost: "" },
    "100": { ex: "Nagy hatótáv: ez a nagy kiterjedésű hálózatok (WAN) terepe. Mobilhálózattal kb. 10–20 km (LTE, 5G), LPWAN-nal legfeljebb 10 km (LoRaWAN, NB-IoT), ill. legfeljebb 40 km (Sigfox) is elérhető.",
      cost: "Ára: a technológiától függ – a mobilhálózat sok energiát kér, az LPWAN lassú. Kapcsold be mellé a másik két kívánságot is!" },
    "010": { ex: "Nagy sebesség: például a helyi Wi-Fi (802.11ac: kb. 5 Gbps) vagy az 5G mobilhálózat.",
      cost: "Ára: a 802.11ad nagyon gyors (≈2–7 Gbps), de rövid hatótávú; az 5G-modul pedig nagyobb teljesítményt igényel." },
    "001": { ex: "Kis energiaigény: például a Bluetooth Low Energy (kis energiájú Bluetooth) vagy a Wi-Fi HaLow. A Wi-Fi-családban az 1 GHz alatti megoldások (White-Fi, HaLow) a fogyasztás miatt érdekesek.",
      cost: "Ára: a hatótáv vagy a sebesség korlátozott." },
    "110": { ex: "Messzire és gyorsan: mobilhálózat. Az LTE kb. 10 km-en kb. 100 Mbps-ot ad, az 5G kb. 20 km-en kb. 300 Mbps–1 Gbps-ot.",
      cost: "Ára: energia. Egy GSM mobil adó-vevő kb. 1 W-ot igényel, az 5G-modul pedig jobban melegszik és több energiát kér." },
    "101": { ex: "Messzire, kevés energiával: LPWAN, például Sigfox (kb. 40 km-ig), LoRaWAN vagy NB-IoT (kb. 10 km-ig).",
      cost: "Ára: kis adatsebesség (1 Mbps alatt; a Sigfox csak 100 vagy 600 bps), és ezekhez előfizetés kell." },
    "011": { ex: "Gyorsan, kevés energiával: például a Wi-Fi HaLow (150 kbps – 86,7 Mbps), amely kevesebb energiát használ, mint a 2,4/5 GHz-es Wi-Fi.",
      cost: "Ára: a hatótáv kb. 1 km; ez elmarad a LoRaWAN és az NB-IoT legfeljebb 10 km-es, valamint a Sigfox legfeljebb 40 km-es hatótávjától." },
    "111": { ex: "Mindhárom egyszerre: a fenti példák egyike sem adja mindhármat a legjobb szinten.",
      cost: "Ára: valamelyik kívánságból engedni kell. Ezért a tervezés első kérdése: mire van igazán szükség?" }
  };

  function tradeWidget(el, ctx) {
    var r = root(el);
    var on = [false, false, false];
    var NAMES = ["Nagy hatótáv", "Nagy sebesség", "Kis energiaigény"];
    var row = h("div", { class: "t13-row", role: "group", "aria-label": "Kívánságok" });
    var bs = NAMES.map(function (n, i) {
      var b = btn(n, function () { touch(ctx); on[i] = !on[i]; draw(); });
      row.appendChild(b); return b;
    });
    r.appendChild(row);
    var svg = sv("svg", { viewBox: "0 -8 340 208", role: "img", "aria-label": "Hatótáv, sebesség és energia háromszöge" });
    r.appendChild(svg);
    var box = h("div", { class: "t13-box", "aria-live": "polite" });
    r.appendChild(box);
    r.appendChild(btn("Alaphelyzet", function () { touch(ctx); on = [false, false, false]; draw(); }));

    var P = [[170, 28], [52, 168], [288, 168]];
    var LAB = [["Nagy hatótáv", 170, 7, "middle"], ["Nagy sebesség", 8, 195, "start"], ["Kis energiaigény", 332, 195, "end"]];
    function draw() {
      clear(svg);
      var k = on.map(function (x) { return x ? "1" : "0"; }).join("");
      bs.forEach(function (b, i) { b.setAttribute("aria-pressed", on[i] ? "true" : "false"); });
      svg.appendChild(sv("polygon", { points: P.map(function (p) { return p.join(","); }).join(" "), fill: "var(--bg)", stroke: "var(--border)", "stroke-width": 2 }));
      // edges between two chosen corners
      for (var i = 0; i < 3; i++) for (var j = i + 1; j < 3; j++) {
        if (on[i] && on[j]) svg.appendChild(sv("line", { x1: P[i][0], y1: P[i][1], x2: P[j][0], y2: P[j][1], stroke: "var(--accent)", "stroke-width": 5 }));
      }
      P.forEach(function (p, i) {
        svg.appendChild(sv("circle", { cx: p[0], cy: p[1], r: 11, fill: on[i] ? "var(--accent)" : "var(--surface)", stroke: on[i] ? "var(--accent)" : "var(--muted)", "stroke-width": 2 }));
        svg.appendChild(sv("text", { x: LAB[i][1], y: LAB[i][2], "text-anchor": LAB[i][3], class: on[i] ? "t13-b" : null, text: LAB[i][0] }));
      });
      var n = on.filter(Boolean).length;
      svg.appendChild(sv("text", { x: 170, y: 118, "text-anchor": "middle", class: "t13-b", text: n === 3 ? "Mindhárom?" : n === 0 ? "Mit szeretnél?" : n + " kívánság" }));
      if (n === 3) svg.appendChild(sv("text", { x: 170, y: 136, "text-anchor": "middle", class: "t13-sm", text: "valamiből engedni kell" }));
      clear(box);
      box.appendChild(h("p", { text: TRADE[k].ex }));
      if (TRADE[k].cost) box.appendChild(h("p", { class: n === 3 ? "t13-bad" : null, text: TRADE[k].cost }));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget 2: range vs data-rate chart (halado)
  // Positions read from the ZH: 10 figure, all approximate. x = log10(range in m), y = log10(rate in bps).
  // rng / rate: text shown to the learner; null = not readable from the chart.
  var REGIONS = [
    { id: "wwan", name: "WWAN", x0: -1, x1: 5, y0: 1, y1: 11, color: "var(--muted)", lx: 4.85, ly: 10.3, anchor: "end",
      desc: "A legnagyobb, mindent körülvevő tartomány: kb. 100 km-ig és 100 Gbps-ig.",
      pts: [
        { n: "802.11af (White-Fi)", x: 3, y: 10.3, rng: "≈1 km", rate: "≈20 Gbps" },
        { n: "WiMAX", x: 3.2, y: 7.3, rng: "≈1–2 km", rate: "≈20 Mbps" },
        { n: "3GPP LTE", x: 4, y: 8, rng: "≈10 km", rate: "≈100 Mbps" },
        { n: "5G", x: 4.3, y: 8.7, rng: "≈20 km", rate: "≈300 Mbps – 1 Gbps" },
        { n: "LTE Cat 1", x: 4, y: 6.7, rng: "≈10 km", rate: "≈5 Mbps" }
      ] },
    { id: "wlan", name: "WLAN", x0: -0.97, x1: 3.4, y0: 1.1, y1: 10, color: "var(--sig1)", lx: -0.85, ly: 9.55, anchor: "start",
      desc: "Helyi hálózatok (Wi-Fi, 802.11 család): kb. 2–3 km-ig, a legalsó sebességektől kb. 10 Gbps-ig.",
      pts: [
        { n: "802.11", x: 2.65, y: 6.3, rng: null, rate: "≈2 Mbps" },
        { n: "802.11b", x: 2, y: 7.04, rng: null, rate: "≈11 Mbps" },
        { n: "802.11a és 802.11g", x: 2, y: 7.7, rng: null, rate: "≈50 Mbps" },
        { n: "802.11n", x: 2, y: 8.7, rng: null, rate: "≈500 Mbps" },
        { n: "802.11ad", x: 0.8, y: 9.55, rng: "rövid", rate: "≈2–7 Gbps" },
        { n: "802.11ac", x: 2, y: 9.7, rng: null, rate: "≈5 Gbps" },
        { n: "802.11p", x: 2.3, y: 6.7, rng: "≈100–300 m", rate: "≈5 Mbps" }
      ] },
    { id: "wpan", name: "WPAN / WHAN / WFAN", x0: -0.94, x1: 2.5, y0: 1.2, y1: 6.4, color: "var(--sig2)", lx: -0.78, ly: 1.45, anchor: "start",
      desc: "Személyes, közeli tartomány: kb. 10 cm-től néhány száz méterig, kb. 1 Mbps alatt.",
      pts: [
        { n: "NFC", x: -0.86, y: 5, rng: "≈10 cm", rate: "≈100 kbps" },
        { n: "RFID", x: -0.86, y: 2, rng: "≈10 cm", rate: "≈100 bps" },
        { n: "RFID UHF", x: 1, y: 4, rng: "≈10 m", rate: "≈10 kbps" },
        { n: "Zigbee", x: 1.9, y: 5.3, rng: "≈100 m alatt", rate: "≈100–300 kbps" },
        { n: "Z-Wave", x: 1.75, y: 5.05, rng: "≈100 m alatt", rate: "≈100–300 kbps" },
        { n: "Thread", x: 2.05, y: 5.5, rng: "≈100 m", rate: "≈300 kbps" },
        { n: "Bluetooth 5", x: 2.05, y: 6.1, rng: "≈100 m", rate: "≈1–2 Mbps" }
      ] },
    { id: "v2v", name: "V2V", x0: 2.78, x1: 3.22, y0: 5.4, y1: 6.9, color: "var(--sig4)", lx: 3.0, ly: 4.95, anchor: "middle",
      desc: "Kis tartomány a WLAN szélén, kb. 1 km-nél.",
      pts: [
        { n: "802.11ah (Wi-Fi HaLow)", x: 3, y: 6.15, rng: "≈1 km", rate: null }
      ] },
    { id: "lpwan", name: "LPWAN", x0: 3, x1: 4.95, y0: 1.2, y1: 6, color: "var(--good)", lx: 3.06, ly: 1.45, anchor: "start",
      desc: "Kis fogyasztású nagy kiterjedésű hálózatok: kb. 1 km fölött (a Sigfox legfeljebb kb. 40 km-ig), kb. 1 Mbps alatt.",
      pts: [
        { n: "LTE Cat M1", x: 3.7, y: 5.75, rng: null, rate: "≈1 Mbps alatt" },
        { n: "LoRa", x: 3.95, y: 4, rng: null, rate: "≈10 kbps" },
        { n: "LTE Cat-NB1", x: 4.2, y: 4.1, rng: null, rate: "≈10 kbps" },
        { n: "Weightless", x: 4.1, y: 2.15, rng: null, rate: "≈100 bps" },
        { n: "NWave", x: 4.35, y: 1.85, rng: null, rate: "≈100 bps" },
        { n: "Sigfox", x: 4.6, y: 2, rng: "≈40 km", rate: "≈100 bps" }
      ] },
    { id: "wran", name: "WRAN", x0: 4.6, x1: 4.98, y0: 6.6, y1: 7.4, color: "var(--sig3)", lx: 4.88, ly: 6.2, anchor: "end",
      desc: "A jobb szélen, kb. 100 km-nél, kb. 10 Mbps körül.",
      pts: [
        { n: "802.22", x: 4.8, y: 7, rng: "≈100 km", rate: "≈10 Mbps" }
      ] }
  ];
  var X0 = 50, X1 = 332, Y0 = 268, Y1 = 14;
  function px(lx) { return X0 + (lx + 1) / 6 * (X1 - X0); }
  function py(ly) { return Y0 - (ly - 1) / 10 * (Y0 - Y1); }

  function chartWidget(el, ctx) {
    var r = root(el);
    var vis = {}; REGIONS.forEach(function (g) { vis[g.id] = true; });
    var sel = null; // { g, p }
    r.appendChild(h("p", { class: "t13-lab", text: "Rétegek (koppints a ki- és bekapcsoláshoz):" }));
    var row = h("div", { class: "t13-row", role: "group", "aria-label": "Tartományok" });
    var lb = {};
    REGIONS.forEach(function (g) {
      var b = btn(g.name, function () {
        touch(ctx); vis[g.id] = !vis[g.id];
        if (sel && sel.g === g && !vis[g.id]) sel = null;
        draw();
      });
      lb[g.id] = b; row.appendChild(b);
    });
    r.appendChild(row);
    var svg = sv("svg", { viewBox: "0 0 340 318", role: "img", "aria-label": "Vezeték nélküli technológiák hatótáv és adatsebesség szerint, logaritmikus tengelyekkel" });
    r.appendChild(svg);
    var info = h("div", { class: "t13-box", "aria-live": "polite" });
    r.appendChild(info);
    r.appendChild(h("p", { class: "t13-lab", text: "Technológiák (koppints egyre):" }));
    var list = h("div", { class: "t13-list" });
    r.appendChild(list);
    r.appendChild(h("p", { class: "t13-note", text: "Minden érték közelítő (≈) nagyságrend, a térképről leolvasva; nem pontos műszaki adat." }));

    function pick(g, p) { touch(ctx); sel = { g: g, p: p }; draw(); }

    function draw() {
      clear(svg);
      // axes
      svg.appendChild(sv("rect", { x: X0, y: Y1, width: X1 - X0, height: Y0 - Y1, fill: "none", stroke: "var(--border)" }));
      var XT = [[-1, "10cm"], [0, "1m"], [1, "10m"], [2, "100m"], [3, "1km"], [4, "10km"], [5, "100km"]];
      XT.forEach(function (t, i) {
        var x = px(t[0]);
        svg.appendChild(sv("line", { x1: x, y1: Y0, x2: x, y2: Y0 + 4, stroke: "var(--muted)" }));
        svg.appendChild(sv("text", { x: Math.min(Math.max(x, X0 + 10), 315), y: Y0 + (i % 2 ? 31 : 17), "text-anchor": "middle", class: "t13-sm", text: t[1] }));
      });
      svg.appendChild(sv("text", { x: (X0 + X1) / 2, y: 314, "text-anchor": "middle", class: "t13-b", text: "Hatótáv →" }));
      var YT = [[1, "10"], [3, "1k"], [5, "100k"], [7, "10M"], [9, "1G"], [11, "100G"]];
      YT.forEach(function (t) {
        var y = py(t[0]);
        svg.appendChild(sv("line", { x1: X0 - 4, y1: y, x2: X0, y2: y, stroke: "var(--muted)" }));
        svg.appendChild(sv("text", { x: X0 - 6, y: y + 4, "text-anchor": "end", class: "t13-sm", text: t[1] }));
      });
      var yl = sv("text", { x: 12, y: 150, "text-anchor": "middle", class: "t13-b", transform: "rotate(-90 12 150)", text: "Adatsebesség (bps) →" });
      svg.appendChild(yl);
      // regions
      REGIONS.forEach(function (g) {
        if (!vis[g.id]) return;
        var on = sel && sel.g === g;
        svg.appendChild(sv("rect", { x: px(g.x0), y: py(g.y1), width: px(g.x1) - px(g.x0), height: py(g.y0) - py(g.y1), rx: 10,
          fill: g.color, "fill-opacity": g.id === "wwan" ? 0.06 : 0.14, stroke: g.color, "stroke-width": on ? 3 : 1.5, "stroke-dasharray": g.id === "wwan" ? "6 4" : null }));
      });
      REGIONS.forEach(function (g) {
        if (!vis[g.id]) return;
        svg.appendChild(sv("text", { x: px(g.lx), y: py(g.ly), "text-anchor": g.anchor, class: "t13-b", text: g.name }));
      });
      // points
      REGIONS.forEach(function (g) {
        if (!vis[g.id]) return;
        g.pts.forEach(function (p) {
          var on = sel && sel.p === p;
          var gg = sv("g", { class: "t13-tap", tabindex: 0, role: "button", "aria-label": p.n });
          gg.appendChild(sv("circle", { cx: px(p.x), cy: py(p.y), r: 10, fill: "transparent" }));
          gg.appendChild(sv("circle", { cx: px(p.x), cy: py(p.y), r: on ? 6 : 4, fill: on ? "var(--accent)" : g.color, stroke: "var(--surface)", "stroke-width": 1.5 }));
          gg.addEventListener("click", function () { pick(g, p); });
          gg.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(g, p); } });
          svg.appendChild(gg);
        });
      });
      // label of the selected point, kept inside the plot
      if (sel) {
        var p = sel.p, x = px(p.x), y = py(p.y), w = p.n.length * 7 + 10;
        var bx = Math.min(Math.max(x - w / 2, X0 + 2), X1 - w - 2), by = y - 30 < Y1 + 2 ? y + 10 : y - 30;
        svg.appendChild(sv("rect", { x: bx, y: by, width: w, height: 20, rx: 5, fill: "var(--surface)", stroke: "var(--accent)" }));
        svg.appendChild(sv("text", { x: bx + w / 2, y: by + 14, "text-anchor": "middle", class: "t13-b", text: p.n }));
      }
      // buttons, info
      REGIONS.forEach(function (g) { lb[g.id].setAttribute("aria-pressed", vis[g.id] ? "true" : "false"); });
      clear(list);
      REGIONS.forEach(function (g) {
        if (!vis[g.id]) return;
        g.pts.forEach(function (p) {
          var b = btn(p.n, function () { pick(g, p); });
          b.setAttribute("aria-pressed", sel && sel.p === p ? "true" : "false");
          list.appendChild(b);
        });
      });
      clear(info);
      if (!sel) {
        info.appendChild(h("p", { text: "Koppints egy pontra vagy egy technológia nevére: megmutatom a hozzávetőleges hatótávját és adatsebességét." }));
      } else {
        info.appendChild(h("p", {}, [h("strong", { text: sel.p.n }), " – tartomány: " + sel.g.name]));
        info.appendChild(h("p", { text: "Hatótáv: " + (sel.p.rng || "a tartományon belül, pontosan nem olvasható le") + "; adatsebesség: " + (sel.p.rate || "a térképről nem olvasható le (a Wi-Fi HaLow 150 kbps – 86,7 Mbps)") + "." }));
        info.appendChild(h("p", { class: "t13-note", text: sel.g.desc + " Közelítő értékek." }));
      }
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget 3: comparison table filter (intenziv)
  // 02a: 41 table. rMax: range upper bound in m (HaLow "> 1 k" stored as 1000 and shown as "> 1 km");
  // dMax: max data rate in bps; sub1: works below 1 GHz.
  var TECH = [
    { n: "Wi-Fi HaLow", f: "1 GHz alatt", sub1: true, d: "150 k – 86,7 M", dMax: 86.7e6, r: "> 1 km", rMax: 1000, sub: false, ip: true, top: "csillag / relék", star: true, mesh: false },
    { n: "Bluetooth Low Energy", f: "2,4 GHz", sub1: false, d: "125 k – 2 M", dMax: 2e6, r: "< 100 m", rMax: 100, sub: false, ip: false, top: "pont–pont / mesh", star: false, mesh: true },
    { n: "Z-Wave", f: "1 GHz alatt", sub1: true, d: "9,6 k – 100 k", dMax: 1e5, r: "< 30 m", rMax: 30, sub: false, ip: false, top: "mesh", star: false, mesh: true },
    { n: "Zigbee", f: "2,4 GHz / 1 GHz alatt", sub1: true, d: "250 k", dMax: 2.5e5, r: "< 20 m", rMax: 20, sub: false, ip: false, top: "mesh", star: false, mesh: true },
    { n: "Wi-SUN", f: "1 GHz alatt", sub1: true, d: "6,25 k – 800 k (alapért. 50 k)", dMax: 8e5, r: "< 1 km", rMax: 1000, sub: false, ip: false, top: "mesh", star: false, mesh: true },
    { n: "Sigfox", f: "1 GHz alatt", sub1: true, d: "100 vagy 600", dMax: 600, r: "< 40 km", rMax: 40000, sub: true, ip: false, top: "csillag", star: true, mesh: false },
    { n: "LoRaWAN", f: "1 GHz alatt", sub1: true, d: "300 – 27 k", dMax: 27000, r: "< 10 km", rMax: 10000, sub: true, ip: false, top: "csillag", star: true, mesh: false },
    { n: "NB-IoT", f: "engedélyköteles (licenc) sáv", sub1: false, d: "20 k – 127 k", dMax: 127000, r: "< 10 km", rMax: 10000, sub: true, ip: false, top: "csillag", star: true, mesh: false }
  ];
  var PRESETS = [
    { t: "Leghosszabb hatótáv (legfeljebb 10–40 km)", f: { range: 3 } },
    { t: "Internet (TCP/IP) közvetlenül", f: { ip: true } },
    { t: "Előfizetés nélkül, kb. 1 km-ig", f: { range: 2, nosub: true } },
    { t: "Mesh hálózat", f: { mesh: true } }
  ];

  function tableWidget(el, ctx) {
    var r = root(el);
    var F = { range: 0, sub1: false, nosub: false, ip: false, mesh: false, star: false };
    var sortBy = "range";
    var RANGES = [["bármennyi", 0], ["100 m", 100], ["1 km", 1000], ["10 km", 10000]];

    r.appendChild(h("p", { class: "t13-lab", text: "Gyors kérdések:" }));
    var pre = h("div", { class: "t13-row" });
    PRESETS.forEach(function (p) {
      pre.appendChild(btn(p.t, function () {
        touch(ctx); F = { range: 0, sub1: false, nosub: false, ip: false, mesh: false, star: false };
        Object.keys(p.f).forEach(function (k) { F[k] = p.f[k]; });
        draw();
      }));
    });
    r.appendChild(pre);

    r.appendChild(h("p", { class: "t13-lab", text: "A hatótáv felső határa legalább:" }));
    var rr = h("div", { class: "t13-row", role: "group", "aria-label": "Hatótáv" });
    var rb = RANGES.map(function (x, i) { var b = btn(x[0], function () { touch(ctx); F.range = i; draw(); }); rr.appendChild(b); return b; });
    r.appendChild(rr);

    r.appendChild(h("p", { class: "t13-lab", text: "További feltételek:" }));
    var cr = h("div", { class: "t13-row" });
    var CH = [["sub1", "1 GHz alatt"], ["nosub", "Előfizetés nélkül"], ["ip", "TCP/IP támogatás"], ["mesh", "Mesh topológia"], ["star", "Csillag topológia"]];
    var cb = {};
    CH.forEach(function (c) {
      cb[c[0]] = btn(c[1], function () {
        touch(ctx); F[c[0]] = !F[c[0]];
        if (c[0] === "mesh" && F.mesh) F.star = false;
        if (c[0] === "star" && F.star) F.mesh = false;
        draw();
      });
      cr.appendChild(cb[c[0]]);
    });
    r.appendChild(cr);

    var sr = h("div", { class: "t13-row", role: "group", "aria-label": "Rendezés" });
    sr.appendChild(h("span", { class: "t13-lab", text: "Rendezés:" }));
    var sb = {
      range: btn("hatótáv szerint", function () { touch(ctx); sortBy = "range"; draw(); }),
      rate: btn("sebesség szerint", function () { touch(ctx); sortBy = "rate"; draw(); })
    };
    sr.appendChild(sb.range); sr.appendChild(sb.rate);
    sr.appendChild(btn("Szűrők törlése", function () { touch(ctx); F = { range: 0, sub1: false, nosub: false, ip: false, mesh: false, star: false }; draw(); }));
    r.appendChild(sr);

    var res = h("div", { class: "t13-box", "aria-live": "polite" });
    r.appendChild(res);
    var tw = h("div", { class: "t13-tw", tabindex: 0, role: "group", "aria-label": "Összehasonlító táblázat" });
    r.appendChild(tw);
    r.appendChild(h("p", { class: "t13-note", text: "Az adatsebesség bps-ben (k = ezer, M = millió). A táblázatban nincs energiaoszlop, ezért a szűrők nem fogyasztásra szűrnek." }));

    function ok(t) {
      if (t.rMax < RANGES[F.range][1]) return false;
      if (F.sub1 && !t.sub1) return false;
      if (F.nosub && t.sub) return false;
      if (F.ip && !t.ip) return false;
      if (F.mesh && !t.mesh) return false;
      if (F.star && !t.star) return false;
      return true;
    }
    function draw() {
      rb.forEach(function (b, i) { b.setAttribute("aria-pressed", F.range === i ? "true" : "false"); });
      CH.forEach(function (c) { cb[c[0]].setAttribute("aria-pressed", F[c[0]] ? "true" : "false"); });
      sb.range.setAttribute("aria-pressed", sortBy === "range" ? "true" : "false");
      sb.rate.setAttribute("aria-pressed", sortBy === "rate" ? "true" : "false");
      var rows = TECH.slice().sort(function (a, b) {
        var ka = sortBy === "range" ? a.rMax : a.dMax, kb = sortBy === "range" ? b.rMax : b.dMax;
        if (sortBy === "range" && ka === kb) { ka = a.r.charAt(0) === ">" ? 1 : 0; kb = b.r.charAt(0) === ">" ? 1 : 0; }
        return kb - ka;
      });
      var hits = rows.filter(ok);
      clear(res);
      if (hits.length) {
        res.appendChild(h("p", {}, [h("span", { class: "t13-good", text: "Megfelel: " }), hits.map(function (t) { return t.n; }).join(", ")]));
      } else {
        res.appendChild(h("p", { class: "t13-bad", text: "Egyik technológia sem felel meg minden feltételnek." }));
      }
      clear(tw);
      var tb = h("table");
      tb.appendChild(h("tr", {}, ["Technológia", "Frekvencia", "Adatsebesség (bps)", "Hatótáv", "Előfizetés", "TCP/IP", "Topológia"].map(function (s) { return h("th", { text: s }); })));
      rows.forEach(function (t) {
        tb.appendChild(h("tr", { class: ok(t) ? null : "t13-off" }, [
          h("td", { class: "t13-name", text: t.n }), h("td", { text: t.f }), h("td", { text: t.d }), h("td", { text: t.r }),
          h("td", { text: t.sub ? "kell" : "nem kell" }), h("td", { text: t.ip ? "támogatja" : "–" }), h("td", { text: t.top })
        ]));
      });
      tw.appendChild(tb);
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget 4: 2G -> 5G timeline (intenziv)
  var GENS = [
    { id: "2G", year: "1990", lat: "700–400 ms", latHi: 700, tech: [["GSM, GPRS, EDGE, CDMA", "56 kbps"]] },
    { id: "3G", year: "2000", lat: "200–75 ms", latHi: 200, tech: [["UMTS, CDMA, HSPA", "1–5 Mbps"]] },
    { id: "4G", year: "2010", lat: "60–15 ms", latHi: 60, tech: [["LTE", "5–20 Mbps"], ["LTE-A", "50–300 Mbps"], ["LTE-A PRO", "600 Mbps – 2,5 Gbps"]] },
    { id: "5G", year: "2020", lat: "10–0,2 ms (5G NR)", latHi: 10, tech: [["5G NR Sub-6", "akár 70+ Gbps"], ["5G NR mmWave", "akár 200+ Gbps"]] }
  ];
  var LPWA = { id: "LPWA", tech: [["LPWA (LTE-M, NB-IoT)", "50–300 kbps"], ["5G LPWA", "145 kbps – 1 Mbps"]] };

  function timelineWidget(el, ctx) {
    var r = root(el);
    var cur = null;
    var row = h("div", { class: "t13-row", role: "group", "aria-label": "Generációk" });
    var bs = {};
    GENS.concat([LPWA]).forEach(function (g) {
      bs[g.id] = btn(g.id === "LPWA" ? "IoT-ág: LPWA" : g.id, function () { touch(ctx); cur = g; draw(); });
      row.appendChild(bs[g.id]);
    });
    r.appendChild(row);
    var svg = sv("svg", { viewBox: "0 0 340 210", role: "img", "aria-label": "Késleltetés generációnként, 2G-től 5G-ig" });
    r.appendChild(svg);
    var info = h("div", { class: "t13-box", "aria-live": "polite" });
    r.appendChild(info);
    r.appendChild(h("p", { class: "t13-note", text: "Az oszlop magassága a késleltetés felső értékével arányos: generációról generációra csökken." }));

    function draw() {
      clear(svg);
      svg.appendChild(sv("text", { x: 8, y: 16, class: "t13-b", text: "Késleltetés (latency), ms" }));
      var base = 168, maxH = 120;
      GENS.forEach(function (g, i) {
        var x = 30 + i * 78, hgt = Math.max(3, g.latHi / 700 * maxH), on = cur === g;
        var gg = sv("g", { class: "t13-tap", tabindex: 0, role: "button", "aria-label": g.id + " " + g.lat });
        gg.appendChild(sv("rect", { x: x - 6, y: 24, width: 64, height: 172, fill: "transparent" }));
        gg.appendChild(sv("rect", { x: x, y: base - hgt, width: 52, height: hgt, rx: 4, fill: on ? "var(--accent)" : "var(--sig2)", "fill-opacity": on ? 1 : 0.75 }));
        gg.appendChild(sv("text", { x: x + 26, y: base - hgt - 6, "text-anchor": "middle", class: "t13-sm", text: String(g.lat.split(" ")[0]) }));
        gg.appendChild(sv("text", { x: x + 26, y: base + 17, "text-anchor": "middle", class: "t13-b", text: g.id }));
        gg.appendChild(sv("text", { x: x + 26, y: base + 34, "text-anchor": "middle", class: "t13-sm", text: g.year }));
        gg.addEventListener("click", function () { touch(ctx); cur = g; draw(); });
        gg.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touch(ctx); cur = g; draw(); } });
        svg.appendChild(gg);
      });
      svg.appendChild(sv("line", { x1: 20, y1: base, x2: 332, y2: base, stroke: "var(--border)", "stroke-width": 2 }));
      Object.keys(bs).forEach(function (k) { bs[k].setAttribute("aria-pressed", cur && cur.id === k ? "true" : "false"); });
      clear(info);
      if (!cur) { info.appendChild(h("p", { text: "Koppints egy generációra vagy az IoT-ágra: megmutatom a késleltetést és a sebességet." })); return; }
      if (cur === LPWA) {
        info.appendChild(h("p", {}, [h("strong", { text: "IoT-ág (kis sebesség): " }), "külön ág a mobilhálózatok fejlődésében."]));
      } else {
        info.appendChild(h("p", {}, [h("strong", { text: cur.id + " (" + cur.year + " körül): " }), "késleltetés " + cur.lat + "."]));
      }
      var ul = h("ul");
      cur.tech.forEach(function (t) { ul.appendChild(h("li", {}, [h("strong", { text: t[0] }), ": " + t[1]])); });
      info.appendChild(ul);
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var L = D.L, T = D.T, TX = "var(--text)";
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }

    // ---- 1. map: 40 units per decade of range, 20 per decade of data rate; origin (10 cm, 10 bps) at (-90, 95) of the axes
    var OX = -90, OY = 95;
    function axes(id, xs, ys, lx, ly) {
      return { id: id, name: "tengelyek", mag: [0, 1, 2, 3, 4, 5, 6].reduce(function (a, i) { return a.concat([0, 1, 2, 3, 4].map(function (j) { return [OX + 40 * i, OY - 40 * j, "-c"]; })); }, []), icon: ["-64 -44 128 88", L("-50,-36 -50,34 58,34", TX, 3) + T(8, -12, lx, "font-size:20px;font-weight:600") + T(8, 16, ly, "font-size:20px;font-weight:600")], g: "part", w: 320, h: 250, vw: 200, rots: [0], back: true, draw: function () {
        return L(OX + "," + (OY - 210) + " " + OX + "," + OY + " " + (OX + 250) + "," + OY, TX, 2) + xs.map(function (s, i) { var x = OX + 40 * i; return L(x + "," + OY + " " + x + "," + (OY + 5), TX, 2) + T(x, OY + 17, s, "font-size:10.5px"); }).join("") +
          ys.map(function (s, i) { var y = OY - 40 * i; return L(OX - 5 + "," + y + " " + OX + "," + y, TX, 2) + '<text x="' + (OX - 8) + '" y="' + (y + 4) + '" style="text-anchor:end;font-size:10.5px">' + s + "</text>"; }).join(""); } };
    }
    var REG = { wwan: [0, 240, 0, 200, "var(--muted)"], wlan: [0, 180, 0, 180, "var(--sig1)"], wpan: [0, 140, 0, 100, "var(--sig4)"], lpwan: [160, 240, 0, 100, "var(--sig2)"], wran: [220, 260, 110, 130, "var(--sig3)"] }; // x0, x1, y0, y1 above the origin
    function region(id) {
      var r = REG[id], w = r[1] - r[0], h = r[3] - r[2];
      return { id: "r" + id, name: "tartomány", mag: id === "wran" ? [] : [[-w / 2, h / 2, "+c"]], g: "part", w: w, h: h, vw: 100, big: true, rots: [0], back: true, icon: ["-125 -105 250 210", shape()], draw: shape };
      function shape() { return '<rect x="' + (2 - w / 2) + '" y="' + (2 - h / 2) + '" width="' + (w - 4) + '" height="' + (h - 4) + '" rx="9" style="fill:' + r[4] + ";fill-opacity:.1;stroke:" + r[4] + ';stroke-width:2"/>'; }
    }
    var XS = ["10 cm", "1 m", "10 m", "100 m", "1 km", "10 km", "100 km"], YS = ["10 bps", "1 kbps", "100 kbps", "10 Mbps", "1 Gbps", "100 Gbps"];
    var IN = [["nwpan", "WPAN", "wpan"], ["nwlan", "WLAN", "wlan"], ["nwwan", "WWAN", "wwan"], ["nlpwan", "LPWAN", "lpwan"], ["nwran", "WRAN", "wran"], ["zig", "Zigbee, RFID", "wpan"], ["wif", "802.11n, ac", "wlan"], ["lte", "LTE, 5G", "wwan"], ["lor", "LoRa", "lpwan"]];
    var WHY = { wpan: "néhány száz m-ig, kb. 1 Mbps alatt", wlan: "2–3 km-ig, kb. 10 Gbps-ig", wwan: "a legnagyobb: kb. 100 km-ig és 100 Gbps-ig", lpwan: "1 km fölött, de 1 Mbps alatt", wran: "kb. 100 km, kb. 10 Mbps" };
    var map = {
      id: "terkep", title: "Hatótáv–adatsebesség térkép",
      names: {"ax": "tengelyek tízszeres lépésekkel", "ay": "tengelyek egyenletes lépésekkel", "rwwan": "a legnagyobb tartomány", "rwlan": "nagy tartomány", "rwpan": "közepes tartomány", "rlpwan": "keskeny tartomány", "rwran": "a legkisebb tartomány"}, w: 340, h: 340,
      task: "Rajzold fel a vezeték nélküli technológiák térképét! Válaszd ki a jó tengelyeket, tedd a helyére az öt tartományt, írd beléjük a nevüket, és a példákat is abba, ahová tartoznak!",
      parts: [axes("ax", XS, YS, "hatótáv →", "↑ adatseb."), axes("ay", ["0 km", "1 km", "2 km", "3 km", "4 km", "5 km", "6 km"], ["0", "20 Mbps", "40 Mbps", "60 Mbps", "80 Mbps", "100 Mbps"], "egyenletes", "beosztás"), region("wwan"), region("wlan"), region("wpan"), region("lpwan"), region("wran")].concat(IN.map(function (x) { return D.label(x[0], x[1]); }), [D.label("can", "CAN"), D.label("mqtt", "MQTT")]),
      check: function (b) {
        b.foreign({ can: "A CAN vezetékes busz.", mqtt: "Az MQTT üzenetküldő protokoll, nem rádiós technológia." });
        var a = b.choice("ax", { ay: "10 cm és 100 km egyenletes skálán nem fér el együtt: mindkét tengely logaritmikus." }, "Hiányoznak a tengelyek.");
        var R = {}; Object.keys(REG).forEach(function (k) {
          var p = b.one("r" + k, "Hiányzik egy tartomány."), r = REG[k]; if (!p || !a) return;
          if (Math.abs(p.x - (a.x + OX + (r[0] + r[1]) / 2)) > 24 || Math.abs(p.y - (a.y + OY - (r[2] + r[3]) / 2)) > 24) b.issue("place", "Nem jó helyen van ez a tartomány. A helye: " + WHY[k] + ".", p); else R[k] = r;
        });
        IN.forEach(function (x) {
          var l = b.one(x[0], x[0].charAt(0) === "n" ? "Hiányzik egy tartomány neve." : "Hiányzik egy példa."); if (!l || !a || !R[x[2]]) return;
          var px = l.x - a.x - OX, py = a.y + OY - l.y, own = REG[x[2]];
          function out(r) { return Math.hypot(Math.max(0, r[0] - px, px - r[1]), Math.max(0, r[2] - py, py - r[3])); }
          function size(r) { return (r[1] - r[0]) * (r[3] - r[2]); }
          var deeper = Object.keys(REG).some(function (k) { var r = REG[k]; return r !== own && size(r) < size(own) && Math.min(px - r[0], r[1] - px, py - r[2], r[3] - py) > 10; }); // well inside a smaller region
          if (out(own) > (x[2] === "wran" ? 46 : 10) || deeper) b.issue("label", x[1] + ": " + (x[0].charAt(0) === "n" ? "" : x[2].toUpperCase() + ", ") + WHY[x[2]] + ".", l);
        });
      },
      solution: { p: S([["a", 165, 170, "ax"], ["r1", 195, 165, "rwwan"], ["r2", 165, 175, "rwlan"], ["r3", 145, 215, "rwpan"], ["r4", 275, 215, "rlpwan"], ["r5", 315, 145, "rwran"], ["n1", 285, 75, "nwwan"], ["n2", 160, 100, "nwlan"], ["n3", 140, 190, "nwpan"], ["n4", 285, 190, "nlpwan"], ["n5", 295, 120, "nwran"], ["e1", 140, 230, "zig"], ["e2", 160, 135, "wif"], ["e3", 285, 100, "lte"], ["e4", 285, 230, "lor"]]), w: [] },
      say: ["Mindkét tengely logaritmikus: 10 cm – 100 km és 10 bps – 100 Gbps.", "WPAN: rövid és lassú (Zigbee, Z-Wave, Bluetooth, NFC). WLAN: a 802.11 család.", "LPWAN: messzire ér, de lassú és takarékos (LoRa, Sigfox, NB-IoT).", "Messzire, gyorsan és kevés energiával: a három egyszerre nem megy."]
    };

    // ---- 2. topologies
    function net(id, pts, links, hub, big) {
      return { id: id, name: "hálózat", g: "part", w: 110, h: 90, vw: 111, rots: [0], solid: true, draw: function () {
        return '<rect x="-54" y="-44" width="108" height="88" rx="6" style="fill:var(--surface);stroke:var(--border);stroke-width:1.500"/>' + links.map(function (l) { return L(pts[l[0]].join(",") + " " + pts[l[1]].join(","), TX, 2); }).join("") +
          pts.map(function (p, i) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + (i === hub ? 9 : big && big.indexOf(i) >= 0 ? 6.5 : 5) + '" style="fill:' + (i === hub ? TX : "var(--surface)") + ';stroke:var(--text);stroke-width:2"/>'; }).join(""); } };
    }
    var six = [[-38, -26], [2, -32], [38, -20], [36, 24], [-4, 30], [-38, 20]];
    var topo = {
      id: "topologia", title: "Hálózati topológiák",
      names: {"star": "hálózat: egy központ hat eszközzel", "mesh": "hálózat: egymással is összekötött eszközök", "relay": "hálózat: központ, közvetítők, eszközök", "ring": "hálózat: körben összekötött eszközök", "bus": "hálózat: közös vonal leágazásokkal"}, w: 340, h: 370,
      task: "Válaszd ki a három topológiát, amely a hosszú hatótávú LPWAN-hálózatoknál, a Zigbee-nél és a Wi-Fi HaLow-nál jellemző! Nevezd meg őket, és írd mindegyik mellé a technológiát és a jellemzőjét!",
      parts: [net("star", [[0, 0]].concat(six), [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 6]], 0), net("mesh", six.concat([[0, 0]]), [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 6], [2, 6], [4, 6], [1, 6]]), net("relay", [[0, 0], [-24, 0], [24, 0], [-44, -24], [-44, 24], [44, -24], [44, 24], [0, -32]], [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [0, 7]], 0, [1, 2]), net("ring", six, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]), net("bus", [[-36, -22], [0, -22], [36, -22], [-36, 0], [0, 0], [36, 0]], [[3, 5], [0, 3], [1, 4], [2, 5]]),
        D.label("ns", "csillag"), D.label("nm", "mesh"), D.label("nr", "csillag relékkel"), D.label("nb", "gyűrű"), D.label("ts", "LoRaWAN, Sigfox"), D.label("tm", "Zigbee, Z-Wave"), D.label("tr", "Wi-Fi HaLow"), D.label("tb", "Ethernet"), D.label("fs", "előfizetés, 10–40 km"), D.label("fm", "átjáró kell az IP-hez"), D.label("fr", "natív TCP/IP, 1 km")],
      check: function (b) {
        b.foreign({ ring: "Gyűrűt egyik felsorolt technológia sem használ.", bus: "A busz a vezetékes I²C és CAN elrendezése.", nb: "Gyűrűt egyik felsorolt technológia sem használ.", tb: "Az Ethernet vezetékes." });
        ["star", "mesh", "relay"].forEach(function (t) { b.one(t, "Hiányzik egy topológia rajza."); });
        b.tags([["ns", "star", "Csillag: minden eszköz közvetlenül a központhoz kapcsolódik."], ["nm", "mesh", "Mesh: az eszközök egymásnak is továbbítanak, több út van."], ["nr", "relay", "Relékkel a távolabbi eszközök közvetítőn át érik el a központot."]], "Hiányzik egy topológia neve.");
        b.tags([["ts", "star", "A LoRaWAN és a Sigfox csillag topológiájú."], ["tm", "mesh", "A Zigbee és a Z-Wave mesh topológiájú."], ["tr", "relay", "A Wi-Fi HaLow csillag, relékkel bővítve."]], "Hiányzik egy technológia.");
        b.tags([["fs", "star", "A LoRaWAN kb. 10, a Sigfox kb. 40 km-ig ér, előfizetéssel."], ["fm", "mesh", "A Zigbee és a Z-Wave nem beszél TCP/IP-t, ezért átjárón át jut az internetre."], ["fr", "relay", "A felsoroltak közül egyedül a HaLow támogatja közvetlenül a TCP/IP-t; kb. 1 km-ig ér."]], "Hiányzik egy jellemző.");
      },
      solution: { p: S([["a", 70, 65, "star"], ["b", 70, 180, "mesh"], ["c", 70, 295, "relay"], ["n1", 220, 40, "ns"], ["t1", 230, 65, "ts"], ["f1", 235, 90, "fs"], ["n2", 220, 155, "nm"], ["t2", 230, 180, "tm"], ["f2", 235, 205, "fm"], ["n3", 225, 270, "nr"], ["t3", 230, 295, "tr"], ["f3", 235, 320, "fr"]]), w: [] },
      say: ["Csillag: egyszerű, de a központ kiesésével minden megáll. LoRaWAN, Sigfox, NB-IoT.", "Mesh: az eszközök továbbítják egymás üzenetét, több út van. Zigbee, Z-Wave, Wi-SUN, BLE.", "Az összehasonlítás szempontjai: frekvencia, adatsebesség, hatótáv, előfizetés, TCP/IP, topológia."]
    };
    return [map, topo];
  }



  // ---------------------------------------------------------------- story boxes of a chapter
  function STORY(t) { return '<div class="story"><p class="tag">A helyzet</p>' + (t.charAt(0) === "<" ? t : "<p>" + t + "</p>") + "</div>"; }
  function THINK(q, a) { return '<details class="think"><summary>' + q + "</summary><div>" + (a.charAt(0) === "<" && a.indexOf("<p") === 0 ? a : "<p>" + a + "</p>") + "</div></details>"; }
  function TRY(t) { return "<p>" + t + "</p><div data-widget></div>"; } // the interactive part goes here
  function LOOP(n, cap) { return window.Loop ? Loop.html(n, cap, typeof LOOPS === "undefined" ? null : LOOPS) : ""; } // figure that repeats by itself, assets/loop.js
  function SAY(t) { return '<div class="say"><p class="tag">Így mondd a vizsgán</p><p>„' + t + "”</p></div>"; }
  // ---------------------------------------------------------------- figures that repeat by themselves
  var LOOPS = window.Loop ? (function (K) {
    var T = K.T, L = K.L, TE = [["NFC", 0.1, "10 cm", "PAN", "var(--sig1)", 0.42, "kártyás fizetés"], ["Bluetooth", 100, "100 m", "PAN", "var(--sig1)", 0.55, "okosóra"], ["Wi-Fi", 300, "néhány 100 m", "LAN", "var(--good)", 0.88, "lakáskamera"], ["LoRa", 10000, "10 km", "LPWAN", "var(--sig2)", 0.3, "Riska nyakörve"], ["LTE", 10000, "10 km", "WAN", "var(--sig3)", 0.78, "telefon"]];
    var MS = [["2G", 700, "700 ms", "var(--bad)"], ["3G", 200, "200 ms", "var(--sig2)"], ["4G", 60, "60 ms", "var(--sig1)"], ["5G", 10, "10 ms", "var(--good)"]];
    function node(x, y, col, r, txt) { return K.C(x, y, r || 9, col, "var(--surface)", 3) + (txt ? T(x, y + 5, txt, K.fc(col)) : ""); }
    function onPath(P, q) { var i = Math.min(P.length - 2, Math.floor(q)), f = q - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; }
    return {
      range: { h: 236, secs: 15, still: 0.7, label: "Hatótávok logaritmikus skálán: NFC 10 cm, Bluetooth 100 m, Wi-Fi néhány száz méter, LoRa és LTE kb. 10 km.",
        steps: [[0, "NFC: csak érintésközelből. Pont ezért jó a fizetéshez."], [0.2, "Bluetooth: a szobán, lakáson belül. Személyes hálózat, PAN."], [0.4, "Wi-Fi: a ház és a kert, nagyon gyorsan. Helyi hálózat, LAN."], [0.6, "LoRa: kilométerekre, kis fogyasztással, de csigalassan. LPWAN."], [0.8, "LTE: ugyanolyan messzire, és gyorsan is. Az ára: sok energia. WAN."]],
        draw: function (u, s) {
          var i = Math.min(4, Math.floor(u * 5)), q = K.clamp((u * 5 - i) / 0.35, 0, 1), e = TE[i], X = function (m) { return 26 + (Math.log(m) / Math.LN10 + 1) / 6 * 290; }, x1 = X(e[1]), x = 26 + (Math.max(x1, 34) - 26) * K.ease(q), o = "", k;
          for (k = 0; k <= 6; k++) o += L([[26 + k * 290 / 6, 128], [26 + k * 290 / 6, 136]], K.OFF, 1.5) + T(k === 6 ? 336 : k ? 26 + k * 290 / 6 : 6, 153, ["10 cm", "1 m", "10 m", "100 m", "1 km", "10 km", "100 km"][k], K.MUT + "font-size:12px;", k === 6 ? "end" : k ? "middle" : "start");
          o += L([[26, 132], [316, 132]], K.OFF, 1.5) + T(170, 24, e[0], K.fc(e[4]) + "font-size:22px;") + T(170, 44, e[6] + " · " + e[3], K.MUT);
          for (k = 0; k < 3; k++) { var r = ((s * 0.6 + k / 3) % 1) * (x - 26); if (r > 3) o += '<path d="M' + K.f1(26 + r) + " " + K.f1(92 - Math.min(32, 6 + r * 0.16)) + " q" + K.f1(Math.min(10, r * 0.1)) + " " + K.f1(Math.min(32, 6 + r * 0.16)) + " 0 " + K.f1(2 * Math.min(32, 6 + r * 0.16)) + '" style="fill:none;stroke:' + e[4] + ';stroke-width:2.5;opacity:' + K.f1(1 - 0.7 * r / Math.max(8, x - 26)) + '"/>'; }
          o += node(18, 92, K.ON, 7) + K.R(26, 126, Math.max(4, x - 26), 12, e[4], e[4], 3, 1) + T(Math.min(300, Math.max(40, x)), 120, q >= 1 ? e[2] : "", K.fc(e[4]), x > 250 ? "end" : "start");
          return o + T(26, 188, "adatsebesség", K.MUT, "start") + K.R(128, 177, 188, 13, K.OFF, null, 6, 1.5) + K.R(128, 177, 188 * e[5], 13, e[4], e[4], 6, 1) + T(26, 216, "energiaigény", K.MUT, "start") + K.R(128, 205, 188, 13, K.OFF, null, 6, 1.5) + K.R(128, 205, 188 * [0.12, 0.3, 0.62, 0.25, 0.95][i], 13, K.CUR, K.CUR, 6, 1);
        } },
      topo: { h: 226, secs: 13, still: 0.75, label: "Csillag és mesh topológia: csillagnál mindenki a központtal beszél, meshnél a szomszédok továbbadják az üzenetet, kieső csomópontot is megkerülve.",
        steps: [[0, "Csillag: minden eszköz közvetlenül a központnak küld. Egyszerű, de mindenkinek el kell érnie odáig."], [0.34, "Mesh: a távoli eszköz üzenetét a szomszédok adják tovább, ugrásról ugrásra."], [0.62, "Kiesik egy csomópont. A csillagnál mindegy, a mesh pedig másik utat keres."]],
        draw: function (u, s) {
          var o = "", ST = [[84, 40], [142, 84], [122, 154], [46, 154], [26, 84]], c = [84, 104], M = [[206, 60], [258, 40], [312, 66], [206, 124], [262, 100], [312, 130], [236, 172], [292, 178]], E = [[0, 1], [1, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5], [2, 5], [3, 6], [4, 6], [5, 7], [6, 7]], dead = u > 0.62, i;
          o += T(84, 18, "csillag", K.B) + T(259, 18, "mesh", K.B) + L([[172, 8], [172, 200]], "var(--border)", 1.2);
          ST.forEach(function (p) { o += L([p, c], K.OFF, 2); }); E.forEach(function (e) { var d = dead && (e[0] === 4 || e[1] === 4); o += L([M[e[0]], M[e[1]]], d ? "var(--border)" : K.OFF, 2, d ? "stroke-dasharray:3 5;" : ""); });
          i = Math.floor(s / 1.3) % 5; if (u < 0.34 || u > 0) { var f = (s / 1.3) % 1, p = ST[i]; o += K.DOT(p[0] + (c[0] - p[0]) * f, p[1] + (c[1] - p[1]) * f, K.LO, 6); }
          ST.forEach(function (p) { o += node(p[0], p[1], K.ELE); }); o += node(c[0], c[1], K.HI, 15) + T(c[0], c[1] + 5, "K", K.fc(K.HI));
          M.forEach(function (p, k) { if (k === 0) o += node(p[0], p[1], K.HI, 13) + T(p[0], p[1] + 5, "K", K.fc(K.HI)); else if (k === 4 && dead) o += L([[p[0] - 8, p[1] - 8], [p[0] + 8, p[1] + 8]], K.BAD, 4) + L([[p[0] + 8, p[1] - 8], [p[0] - 8, p[1] + 8]], K.BAD, 4); else o += node(p[0], p[1], K.ELE); });
          if (u > 0.32) { var P = (dead ? [7, 6, 3, 0] : [7, 5, 4, 1, 0]).map(function (k) { return M[k]; }), z = (s * 0.32) % 1 * (P.length - 1), a = onPath(P, z); o += L(P, K.LO, 3, "opacity:.45;") + K.DOT(a[0], a[1], K.LO, 6.5); }
          return o + T(84, 218, "K = központ", K.MUT) + T(259, 218, dead ? "új út, megérkezik" : u > 0.32 ? "ugrásról ugrásra" : "", K.fc(dead ? K.HI : K.LO));
        } },
      ping: { h: 226, secs: 14, still: 0.75, label: "Késleltetés generációnként: a 2G üzenete oda-vissza 700, a 3G-é 200, a 4G-é 60, az 5G-é 10 milliszekundum.",
        steps: [[0, "Egyszerre indul mind a négy. Az 5G szinte azonnal visszaér, pislogni sincs idő."], [0.12, "A 4G is megjött, nem sokkal utána a 3G is."], [0.32, "A 2G még mindig úton van. Ezért volt az a kínos szünet a beszélgetésekben."], [0.84, "Megérkezett ez is. 700 ezredmásodperc: hetvenszer annyi, mint az 5G-nél."]],
        draw: function (u, s) {
          var t = K.clamp((u - 0.04) / 0.8, 0, 1) * 700, o = T(40, 20, "telefon", K.MUT) + T(250, 20, "szerver", K.MUT);
          MS.forEach(function (m, i) { var y = 48 + i * 42, q = K.clamp(t / m[1], 0, 1), x = 66 + 170 * (q < 0.5 ? q * 2 : 2 - q * 2), dn = q >= 1; o += T(6, y + 6, m[0], K.fc(m[3]) + "font-size:17px;", "start") + K.R(44, y - 10, 14, 22, dn ? m[3] : K.ON, dn ? m[3] : "var(--surface)", 3) + K.R(242, y - 12, 16, 26, K.ON, "var(--surface)", 3) + L([[62, y], [238, y]], "var(--border)", 2) + (dn || t <= 0 ? "" : K.DOT(x, y, m[3], 7)) + T(334, y + 6, dn ? m[2] : Math.round(t) + " ms", dn ? K.fc(m[3]) : K.MUT, "end"); });
          return o + T(170, 216, "eltelt: " + Math.round(t) + " ms", K.B);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["13"] = {
    id: "13",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-miert-kommunikal", level: "alap", src: "01: 3, 21; 02a: 27; ZH: 1, 3",
        title: "Riska, a tehén, online",
        html:
          STORY(`<p>Három ember kér tőled segítséget. Az egyik <strong>okosórát</strong> kötne a telefonjához. A másik <strong>kamerát</strong> tenne a lakásába. A harmadik gazda, és azt szeretné tudni, merre jár <strong>Riska</strong>, a tehene, a nyolc kilométerre lévő legelőn. A nyakörvben az elemnek évekig kell bírnia.</p><p>Mindháromhoz rádió kell. De <strong>nem ugyanaz</strong>. A tétel végére tudni fogod, melyikhez melyik.</p>`) +
          `<h3>Miért nem elég, ha okos?</h3>` +
          "<p>Az IoT (dolgok internete, Internet of Things) olyan fizikai tárgyak hálózata, amelyekbe érzékelőket, szoftvert és más technológiát építenek azért, hogy kapcsolódjanak, és adatot cseréljenek más eszközökkel és rendszerekkel az interneten keresztül. A „dolog” (thing) bármely beágyazott elektronikával rendelkező tárgy, amely emberi beavatkozás nélkül képes adatot továbbítani hálózaton.</p>" +
          "<p>A kommunikáció kétféleképpen valósulhat meg:</p>" +
          "<ul>" +
          "<li>Egyes érzékelő- és beavatkozó eszközök <strong>maguk is képesek</strong> szabványos és biztonságos, IP-alapú kommunikációra, például Wi-Fi-n vagy GSM-en.</li>" +
          "<li>Ha az eszköz erre nem képes, mert nincs hozzá elég hardveres erőforrása (processzor, memória, energia), vagy nincs megfelelő kommunikációs infrastruktúra (például vidéki területeken), akkor egy <strong>átjáró (gateway)</strong> köti össze az eszközt az IoT-platformmal. Az átjáró az IP-világ és az eszközök saját kommunikációja (Bluetooth, BLE, Zigbee, LoRa stb.) között közvetít.</li>" +
          "</ul>" +
          "<p>A kommunikáció tervezése ezért az IoT-rendszer tervezésének külön, fontos része: el kell dönteni, milyen kapcsolaton jut el az adat az eszköztől a rendszerig.</p>" +
          THINK(`Riska nyakörve gombelemes, és a legelőn nincs wifi. Közvetlenül csatlakozik az internethez?`, `<strong>Nem.</strong> Se ereje, se hálózata nincs hozzá. A gazda tornyára szerelt <strong>átjáró</strong> veszi a rádiójelét, és az küldi tovább az interneten.`) +
          SAY(`Az IoT lényege, hogy a tárgyak hálózaton adatot cserélnek. Egyes eszközök maguk is tudnak IP-alapon kommunikálni, például Wi-Fi-n vagy GSM-en. Ha ehhez kevés az erőforrásuk, vagy nincs megfelelő infrastruktúra, átjáró köti össze őket az IoT-platformmal.`),
        keyPoints: [
          "Az IoT lényege: a tárgyak hálózaton keresztül adatot cserélnek más eszközökkel és rendszerekkel.",
          "Egyes eszközök maguk is tudnak IP-alapon kommunikálni (Wi-Fi, GSM), másokat átjáró (gateway) kapcsol be.",
          "Átjáró kell, ha az eszköznek kevés az erőforrása, vagy nincs megfelelő infrastruktúra."
        ]
      },
      {
        id: "alap-kompromisszum", level: "alap", src: "ZH: 10 ábra; 02a: 26, 36, 38, 41",
        title: "Messzire, gyorsan, takarékosan: kettőt választhatsz",
        html:
          STORY(`Futárt fogadsz. Szeretnéd, ha <strong>messzire</strong> vinne, <strong>gyorsan</strong>, és <strong>olcsón</strong>. A futár felnevet: „Válassz kettőt!” A rádiónál is így van.`) +
          `<h3>Három kívánság, két találat</h3>` +
          "<p>Egy vezeték nélküli kapcsolatnál három dolgot szeretnénk: hogy <strong>messzire</strong> érjen (hatótáv), hogy <strong>gyors</strong> legyen (adatsebesség), és hogy <strong>kevés energiát</strong> fogyasszon. A létező technológiák ezeket különböző arányban adják:</p>" +
          "<ul>" +
          "<li>Az <strong>NFC</strong> csak kb. 10 cm-re ér el.</li>" +
          "<li>A <strong>Bluetooth</strong> kb. 100 m-en belül működik; a Bluetooth Low Energy (kis energiájú Bluetooth) már nevében is az energiatakarékosságot hordozza.</li>" +
          "<li>A <strong>Wi-Fi</strong> a helyi hálózatban nagyon gyors lehet, akár több Gbps is.</li>" +
          "<li>A <strong>mobilhálózat</strong> (4G, 5G) messzire is ér és gyors is. Az energiaigény nagyságrendjéhez: egy GSM mobil adó-vevő kb. 1 W-ot kér, egy Bluetooth 4 adó-vevő kb. 10 mW-ot.</li>" +
          "<li>Az <strong>LPWAN</strong>-technológiák (például Sigfox, LoRaWAN) kevés energiával nagy távolságra is elérnek: a Sigfox legfeljebb 40 km-re, a LoRaWAN legfeljebb 10 km-re. Cserébe csak nagyon lassan adnak adatot: a Sigfox 100 vagy 600 bps-sel.</li>" +
          "</ul>" +
          TRY(`Kapcsold be a kívánságokat, és nézd meg, melyik technológia felel meg, és mi az ára:`) +
          THINK(`Riska nyakörvénél a három közül melyik kívánságról mondasz le?`, `A <strong>sebességről</strong>. Egy tehén helyzete néhány bájt, elég óránként egyszer. Messzire és takarékosan kell, ez az LPWAN.`) +
          SAY(`Három kívánság áll szemben egymással: nagy hatótáv, nagy adatsebesség és kis energiaigény. A mobilhálózat messzire és gyorsan visz, de sok energiával. Az LPWAN messzire és kevés energiával, de lassan. A tervezés első kérdése, hogy melyikre van igazán szükség.`),
        widget: tradeWidget,
        keyPoints: [
          "Három kívánság: nagy hatótáv, nagy adatsebesség, kis energiaigény.",
          "Messzire és gyorsan: mobilhálózat, de sok energiával. Messzire és kevés energiával: LPWAN, de lassan.",
          "A tervezés első kérdése: melyik tulajdonságra van igazán szükség."
        ]
      },
      {
        id: "alap-csoportok", level: "alap", src: "ZH: 10 ábra; 02a: 41",
        title: "Szoba, ház, ország: a három család",
        html:
          STORY(`Suttogsz valakinek a szobában. Átkiabálsz a kertbe. Rádión üzensz a másik megyébe. Háromféle távolság, <strong>háromféle hálózat</strong>.`) +
          `<h3>Három kör</h3><p>Nézd, meddig ér el egy-egy technológia:</p>` +
          LOOP("range", `A távolságskála logaritmikus: minden osztás tízszeres. Az értékek közelítők.`) +
          "<p>A vezeték nélküli technológiákat a legegyszerűbb a <strong>hatótávolságuk</strong> szerint csoportosítani.</p>" +
          "<ul>" +
          "<li><strong>Személyes hálózat (PAN):</strong> néhány centimétertől néhány száz méterig. Ide tartozik például az NFC, az RFID, a Bluetooth és a Zigbee.</li>" +
          "<li><strong>Helyi hálózat (LAN):</strong> néhány kilométerig. Ez a Wi-Fi (IEEE 802.11) világa.</li>" +
          "<li><strong>Nagy kiterjedésű hálózat (WAN):</strong> akár kb. 100 km-ig. Ide tartoznak a mobilhálózatok (LTE, 5G).</li>" +
          "</ul>" +
          "<p>A WAN-on belül külön csoport az <strong>LPWAN</strong>: nagy kiterjedésű, de kis fogyasztású és kis adatsebességű hálózatok, például a Sigfox, a LoRa és az NB-IoT.</p>" +
          THINK(`Az okosóra, a kamera és Riska melyik családba kerül?`, `Az óra <strong>PAN</strong> (Bluetooth), a lakáskamera <strong>LAN</strong> (Wi-Fi), Riska pedig <strong>LPWAN</strong>, a nagy kiterjedésűek takarékos ága.`) +
          SAY(`A vezeték nélküli technológiákat hatótáv szerint három családba soroljuk. A személyes hálózat, a PAN, legfeljebb néhány száz méter: NFC, RFID, Bluetooth, Zigbee. A helyi hálózat, a LAN, a Wi-Fi világa. A nagy kiterjedésű, a WAN, a mobilhálózat, ennek takarékos, lassú ága az LPWAN.`),
        keyPoints: [
          "Hatótáv szerint: személyes (PAN), helyi (LAN) és nagy kiterjedésű (WAN) hálózat.",
          "PAN: NFC, RFID, Bluetooth, Zigbee. LAN: Wi-Fi. WAN: mobilhálózatok.",
          "LPWAN: nagy hatótáv, kis fogyasztás, kis adatsebesség (Sigfox, LoRa, NB-IoT)."
        ]
      },

      // ============================== HALADO
      {
        id: "tervezesi-szempontok", level: "halado", src: "02a: 28–30; 01: 27; ZH: 10",
        title: "A gazda kérdései: mire figyelj tervezéskor?",
        html:
          STORY(`Megmutatod a gazdának a kész tervet. Ő csendben végighallgat, aztán kérdezni kezd: „Eláll az esőben? Mennyibe kerül havonta? És <strong>mi lesz, ha a szolgáltató becsődöl</strong>?” A technika csak a kérdések egyik fele.`) +
          `<h3>A kérdőív</h3>` +
          "<p>Egy IoT-rendszer kommunikációjának megtervezésekor a következő kérdéseket kell végiggondolni.</p>" +
          "<h4>1. Műszaki kérdések</h4>" +
          "<ul>" +
          "<li><strong>Technológia:</strong>" +
          "<ul><li>vezetékes vagy vezeték nélküli megoldás;</li>" +
          "<li>a működési körülmények és igények: zaj, elektromosság, rálátás stb. A környezet szélsőséges is lehet: óceánfenék, levegő, űr, láva;</li>" +
          "<li>méret.</li></ul></li>" +
          "<li><strong>Architektúra.</strong></li>" +
          "<li><strong>Bővíthetőség, módosíthatóság (skálázhatóság).</strong></li>" +
          "<li><strong>Teljesítmény:</strong> hatótávolság, késleltetés (latency), sávszélesség.</li>" +
          "<li><strong>Biztonság (security):</strong> a CIA-hármas, vagyis bizalmasság (confidentiality), integritás (integrity), rendelkezésre állás (availability).</li>" +
          "</ul>" +
          "<h4>2. Energiaigény</h4>" +
          "<h4>3. Hibalehetőségek, karbantartási igény</h4>" +
          "<h4>4. Költségek – teljes birtoklási költség (TCO)</h4>" +
          "<ul><li>kialakítás, bővítés, módosítás;</li><li>működtetés: díjak, karbantartás.</li></ul>" +
          "<h4>5. Kockázati és jogi kérdések</h4>" +
          "<ul>" +
          "<li>engedélyek;</li>" +
          "<li>időtállóság: a mobilhálózatok generációi (2G, 3G, 4G …) egymást követik;</li>" +
          "<li>szolgáltatófüggés (kiválthatóság) és garanciák: a technológia elterjedtsége, hazai szolgáltatók stb.</li>" +
          "</ul>" +
          "<p>A tétel kérdése külön kiemeli a megbízhatóságot és a hálózati topológiát is.</p>" +
          "<h4>Megbízhatóság</h4>" +
          "<ul>" +
          "<li>A rendelkezésre állás (availability) és a megbízhatóság (reliability) nem szinonimák.</li>" +
          "<li>Ha a rendszer nem ad (kellő időben) választ, az a rendelkezésre állás hibája. Ha válaszol, de a válasz hibás, az a megbízhatóság hibája.</li>" +
          "<li>A rendelkezésre állás növelése általában csökkenti a megbízhatóságot, és fordítva. Példa: ha két szerver számol, és a válaszaikat összehasonlítjuk, a hibás válasz valószínűsége kisebb (nagyobb a megbízhatóság), de két szerver egyidejű működése kell, ezért kisebb a rendelkezésre állás.</li>" +
          "<li>A megbízhatóság növelése általában nagyobb termékköltséget és kisebb teljesítményt eredményez (replikáció, diverzifikáció).</li>" +
          "</ul>" +
          "<h4>Topológia</h4>" +
          "<p>A technológiák hálózati topológiáját (csillag, mesh, pont–pont) az összehasonlító táblázat topológia sora adja meg.</p>" +
          THINK(`Riska nyakörve azt küldi: „a Holdon vagyok”. Rendelkezésre állási vagy megbízhatósági hiba?`, `<strong>Megbízhatósági</strong>: válaszolt, de rosszat. Ha három napig semmit sem küldene, az volna a rendelkezésre állás hibája.`) +
          SAY(`A tervezéskor a műszaki kérdéseket nézem: technológia, architektúra, bővíthetőség, teljesítmény és biztonság. A teljesítmény a hatótáv, a késleltetés és a sávszélesség. Emellett az energiaigényt, a karbantartást, a teljes birtoklási költséget, valamint a jogi és kockázati kérdéseket.`),
        keyPoints: [
          "Műszaki kérdések: technológia (vezetékes vagy vezeték nélküli, működési körülmények, méret), architektúra, bővíthetőség, teljesítmény, biztonság.",
          "Teljesítmény = hatótávolság + késleltetés + sávszélesség.",
          "Továbbá: energiaigény, hibalehetőségek és karbantartás, költségek (TCO), kockázati és jogi kérdések.",
          "Megbízhatóság: a rendszer válaszol, de a válasz hibás; rendelkezésre állás: nincs (kellő időben) válasz. Az egyik növelése általában rontja a másikat.",
          "Jogi és kockázati oldal: engedélyek, időtállóság (2G, 3G, 4G …), szolgáltatófüggés."
        ]
      },
      {
        id: "hatotav-terkep", level: "halado", src: "ZH: 10 ábra; 02a: 38, 41",
        title: "Térkép: ki lakik hol?",
        html:
          STORY(`Képzelj el egy térképet, amelyen nem városok, hanem <strong>technológiák</strong> laknak. Jobbra haladva egyre messzebbre érnek, felfelé egyre gyorsabbak. Riska címe: jobbra lent.`) +
          `<h3>Két tengely</h3>` +
          "<p>A vezeték nélküli technológiák egy közös térképen ábrázolhatók. A vízszintes tengely a <strong>hatótávolság</strong> (10 cm-től 100 km-ig), a függőleges az <strong>adatsebesség</strong> (10 bps-től 100 Gbps-ig). Mindkét tengely logaritmikus: a skálán az azonos távolság azonos szorzót jelent. A függőleges tengelyen a jelölések százszoros lépésekben követik egymást.</p>" +
          "<p>A térképen egymásba ágyazott tartományok vannak (a WPAN, WLAN, WWAN elején a W a vezeték nélküli, wireless szót jelöli):</p>" +
          "<ul>" +
          "<li><strong>WPAN / WHAN / WFAN</strong> (bal alul): kb. 10 cm-től néhány száz méterig, kb. 1 Mbps alatt.</li>" +
          "<li><strong>WLAN</strong>: kb. 2–3 km-ig, a legalacsonyabb sebességektől kb. 10 Gbps-ig.</li>" +
          "<li><strong>V2V</strong>: kis tartomány a WLAN szélén, kb. 1 km-nél; itt van a 802.11ah (Wi-Fi HaLow).</li>" +
          "<li><strong>WWAN</strong>: a legnagyobb, mindent körülvevő tartomány, kb. 100 km-ig és kb. 100 Gbps-ig; ide esik például a 802.11af (White-Fi) is.</li>" +
          "<li><strong>LPWAN</strong> (jobb alul): kb. 1 km fölött, kb. 1 Mbps alatt; a Sigfox legfeljebb kb. 40 km.</li>" +
          "<li><strong>WRAN</strong> (a jobb szélen): kb. 100 km, kb. 10 Mbps.</li>" +
          "</ul>" +
          "<p>A határok és a pontok helye közelítő: nagyságrendeket mutatnak, nem pontos adatokat. Kapcsold ki és be a rétegeket, és koppints a technológiákra!</p>" +
          `<div data-widget></div>` +
          THINK(`Miért üres a térképen a „nagyon messzire, nagyon gyorsan, gombelemről” sarok?`, `Mert ilyen <strong>nincs</strong>. A térkép nem mutatja az energiát, de a jobb felső sarok (5G) drágán fizet érte árammal.`) +
          SAY(`A technológiák két logaritmikus tengelyen ábrázolhatók: hatótáv 10 centimétertől 100 kilométerig, adatsebesség 10 bit per szekundumtól 100 gigabitig. A WPAN balra lent van, a WLAN középen, a WWAN mindent körülvesz, az LPWAN a jobb alsó sarokban: messzire, de lassan.`),
        widget: chartWidget,
        keyPoints: [
          "Két logaritmikus tengely: hatótáv (10 cm – 100 km) és adatsebesség (10 bps – 100 Gbps).",
          "Tartományok: WPAN / WHAN / WFAN, WLAN, V2V, WWAN, LPWAN, WRAN.",
          "Az LPWAN a jobb alsó sarok: nagy hatótáv, kis adatsebesség."
        ]
      },
      {
        id: "technologiak-csoportonkent", level: "halado", src: "ZH: 10 ábra",
        title: "Névsorolvasás: a fő technológiák",
        html:
          STORY(`A vizsgáztató azt kéri: „Mondjon minden csoportból <strong>kettő-hármat</strong>, nagyságrenddel!” Nem kell az egész tábla. Válassz csoportonként egy kedvencet, és ahhoz kösd a többit.`) +
          `<h3>A névsor</h3>` +
          "<p>A térkép alapján az egyes csoportok jellemző technológiái (minden érték közelítő):</p>" +
          "<table><tr><th>Csoport</th><th>Technológiák (≈ hatótáv, ≈ adatsebesség)</th></tr>" +
          "<tr><td><strong>WPAN / WHAN / WFAN</strong></td><td>NFC (10 cm, 100 kbps körül); RFID (10 cm, 100 bps); RFID UHF (10 m, 10 kbps); Zigbee és Z-Wave (100 m alatt, 100–300 kbps); Thread (100 m, 300 kbps); Bluetooth 5 (100 m, 1–2 Mbps)</td></tr>" +
          "<tr><td><strong>WLAN</strong></td><td>802.11 (2 Mbps); 802.11b (11 Mbps); 802.11a és 802.11g (50 Mbps); 802.11n (500 Mbps); 802.11ac (5 Gbps); 802.11ad (2–7 Gbps, rövid hatótáv); 802.11p (100–300 m, 5 Mbps)</td></tr>" +
          "<tr><td><strong>V2V</strong></td><td>802.11ah (1 km)</td></tr>" +
          "<tr><td><strong>WWAN</strong></td><td>802.11af (1 km, 20 Gbps); WiMAX (1–2 km, 20 Mbps); 3GPP LTE (10 km, 100 Mbps); LTE Cat 1 (10 km, 5 Mbps); 5G (20 km, 300 Mbps – 1 Gbps)</td></tr>" +
          "<tr><td><strong>LPWAN</strong></td><td>LTE Cat M1 (1 Mbps alatt); LoRa és LTE Cat-NB1 (10 kbps körül); Weightless és NWave (100 bps); Sigfox (≈40 km, 100 bps)</td></tr>" +
          "<tr><td><strong>WRAN</strong></td><td>802.22 (100 km, 10 Mbps)</td></tr>" +
          "</table>" +
          "<p>Figyeld meg: a WLAN-ban a 802.11 család egyre újabb változatai egyre gyorsabbak, az LPWAN-ban viszont minden technológia 1 Mbps alatt marad, akármilyen messzire ér.</p>" +
          THINK(`Melyik hármat jegyeznéd meg, ha csak három fér a fejedbe?`, `Például: <strong>Bluetooth 5</strong> (100 m, 1–2 Mbps), <strong>802.11n</strong> (500 Mbps), <strong>LoRa</strong> (kilométerek, 10 kbps körül). PAN, LAN, LPWAN, egy-egy horgony.`) +
          SAY(`PAN: NFC, RFID, Zigbee, Z-Wave, Thread és Bluetooth 5, rövid hatótávval. WLAN: a 802.11 család egyre gyorsabb tagjai. WWAN: LTE, 5G, WiMAX. LPWAN: Sigfox, LoRa, LTE Cat M1 és NB1, ezek mind 1 megabit alatt maradnak.`),
        keyPoints: [
          "PAN: NFC, RFID, Zigbee, Z-Wave, Thread, Bluetooth 5 – rövid hatótáv, 1 Mbps körül vagy alatta.",
          "WLAN: a 802.11 család (b, a/g, n, ac, ad, p), egyre gyorsabb változatokkal.",
          "WWAN: LTE, 5G, WiMAX. LPWAN: LTE Cat M1, LoRa, LTE Cat-NB1, Weightless, NWave, Sigfox."
        ]
      },
      {
        id: "wifi", level: "halado", src: "02a: 37–40, 43; ZH: 11",
        title: "A kamera hálózata: Wi-Fi, és egy meglepő rokon",
        html:
          STORY(`A lakáskamerához a válasz könnyű: Wi-Fi. Ott a router, van konnektor. De tudtad, hogy létezik olyan Wi-Fi is, amely <strong>egy kilométerre</strong> elér, átmegy a falon, és <strong>gombelemről</strong> megy?`) +
          "<h4>A Wi-Fi előnyei</h4>" +
          "<ul>" +
          "<li>Széles körben elterjedt, komoly támogatással.</li>" +
          "<li>Szabványos (IEEE 802.11), és folyamatosan fejlődik, egyre újabb képességekkel: a legújabb az IEEE 802.11ay, és már kidolgozás alatt van az IEEE 802.11bi.</li>" +
          "<li>Különféle frekvenciatartományokat támogat. IoT szempontjából az <strong>1 GHz alatti</strong> megoldások érdekesek, a fogyasztás miatt:" +
          "<ul><li><strong>802.11af (2014), White-Fi</strong> vagy Super Wi-Fi: a VHF és UHF tévésávok szabadon maradt (white space) spektrumát használja.</li>" +
          "<li><strong>802.11ah (2016), Wi-Fi HaLow:</strong> 900 MHz-en működik. Kevesebb energiát használ, mint a 2,4/5 GHz-es Wi-Fi, ezért IoT-megoldásokhoz ideális lehet. Energiafelhasználása a Bluetooth-éhoz közeli.</li></ul></li>" +
          "</ul>" +
          "<h4>A Wi-Fi HaLow az IoT-ben</h4>" +
          "<p><strong>Jellemzői:</strong> 1 GHz alatti spektrumon működik; keskeny sávú OFDM-csatornákat használ; több energiatakarékos üzemmódja van; natív IP-támogatású; a legújabb Wi-Fi-biztonsági megoldásokat alkalmazza.</p>" +
          "<p><strong>Előnyei:</strong> nagy hatótáv, kb. 1 km; áthatol a falakon és más akadályokon; gombelemes eszközök hónapokig vagy évekig működhetnek vele; nem kell hozzá gyártóspecifikus központ (hub) vagy átjáró.</p>" +
          "<h4>A Wi-Fi család frekvenciák szerint</h4>" +
          "<ul>" +
          "<li><strong>Wi-Fi HaLow</strong> (1 GHz alatt): a legjobb IoT-hez – nagy hatótáv, kis fogyasztás, áthatol a falakon.</li>" +
          "<li><strong>Wi-Fi 4</strong> (2,4 és 5 GHz): jó lefedettség a mindennapi, kis sávszélességű igényekhez.</li>" +
          "<li><strong>Wi-Fi 5.</strong></li><li><strong>Wi-Fi 6</strong> (2,4 és 5 GHz): nagy kapacitás és sebesség a legfejlettebb alkalmazásokhoz; az 5 GHz-es sáv jó a mindennapi használatra, több felhasználót támogat.</li>" +
          "<li><strong>Wi-Fi 6E</strong> (6 GHz): 160 MHz-es csatornák.</li>" +
          "<li><strong>WiGig</strong> (60 GHz): rendkívül nagy felbontású vagy virtuálisvalóság-alkalmazásokhoz.</li>" +
          "</ul>" +
          "<h4>Üzemmódok és biztonság</h4>" +
          "<ul>" +
          "<li>Üzemmódok: <strong>infrastruktúra</strong> (hozzáférési pont, access point és Wi-Fi-kliens) és <strong>ad-hoc</strong>.</li>" +
          "<li>Biztonsági megoldások: WEP; WPA (3) – PSK; WPA (3) – Enterprise, EAP-pal (Extensible Authentication Protocol, például RADIUS).</li>" +
          "</ul>" +
          THINK(`Miért jut messzebbre és át a falon a HaLow, ha ugyanúgy Wi-Fi?`, `Mert <strong>1 GHz alatti</strong> frekvencián dolgozik. A mélyebb rádióhullám jobban áthatol az akadályokon, ahogy a szomszédból is a basszust hallod.`) +
          SAY(`A Wi-Fi elterjedt, szabványos, és folyamatosan fejlődik. IoT-hez az 1 gigahertz alatti változatai érdekesek, a White-Fi és a Wi-Fi HaLow. A HaLow kb. 1 kilométerre elér, áthatol a falakon, natív IP-támogatású, gombelemmel hónapokig vagy évekig működhet, és nem kell hozzá gyártóspecifikus hub.`),
        keyPoints: [
          "Wi-Fi: elterjedt, szabványos (IEEE 802.11), folyamatosan fejlődik, több frekvenciasávot támogat.",
          "IoT-hez az 1 GHz alatti változatok érdekesek a fogyasztás miatt: White-Fi (802.11af) és Wi-Fi HaLow (802.11ah, 900 MHz).",
          "HaLow: kb. 1 km, áthatol a falakon, natív IP, gombelemmel hónapokig vagy évekig, nem kell gyártóspecifikus hub.",
          "Üzemmódok: infrastruktúra és ad-hoc. Biztonság: WEP, WPA (3) – PSK, WPA (3) – Enterprise (EAP, pl. RADIUS)."
        ]
      },

      // ============================== INTENZIV
      {
        id: "osszehasonlitas", level: "intenziv", src: "02a: 26, 38–41; 01: 21; ZH: 10",
        title: "A nagy döntés: melyik eszközhöz melyik rádió?",
        html:
          STORY(`Itt az idő: óra, kamera, tehén. Mielőtt a táblázathoz nyúlsz, egy fontos szó, a <strong>topológia</strong>: kivel beszél közvetlenül egy eszköz? Csak a központtal, vagy a szomszédok is továbbadják az üzenetet?`) +
          `<h3>Csillag vagy háló?</h3>` +
          LOOP("topo", `Balra csillag, jobbra mesh. A lila pont ugyanazt az üzenetet jelöli.`) +
          `<h3>A nagy táblázat</h3>` +
          "<p>Az IoT-ben gyakori technológiákat hat tulajdonság mentén érdemes összevetni: frekvencia, adatsebesség, hatótáv, kell-e előfizetés, támogatja-e a TCP/IP-t (az internetet), és milyen a hálózati topológia.</p>" +
          "<table><tr><th>Technológia</th><th>Frekvencia</th><th>Adatseb. (bps)</th><th>Hatótáv</th><th>Előfizetés</th><th>TCP/IP</th><th>Topológia</th></tr>" +
          "<tr><td>Wi-Fi HaLow</td><td>1 GHz alatt</td><td>150 k – 86,7 M</td><td>&gt; 1 km</td><td>nem</td><td>igen</td><td>csillag / relék</td></tr>" +
          "<tr><td>Bluetooth Low Energy</td><td>2,4 GHz</td><td>125 k – 2 M</td><td>&lt; 100 m</td><td>nem</td><td>–</td><td>pont–pont / mesh</td></tr>" +
          "<tr><td>Z-Wave</td><td>1 GHz alatt</td><td>9,6 k – 100 k</td><td>&lt; 30 m</td><td>nem</td><td>–</td><td>mesh</td></tr>" +
          "<tr><td>Zigbee</td><td>2,4 GHz / 1 GHz alatt</td><td>250 k</td><td>&lt; 20 m</td><td>nem</td><td>–</td><td>mesh</td></tr>" +
          "<tr><td>Wi-SUN</td><td>1 GHz alatt</td><td>6,25 k – 800 k (alapért. 50 k)</td><td>&lt; 1 km</td><td>nem</td><td>–</td><td>mesh</td></tr>" +
          "<tr><td>Sigfox</td><td>1 GHz alatt</td><td>100 vagy 600</td><td>&lt; 40 km</td><td>igen</td><td>–</td><td>csillag</td></tr>" +
          "<tr><td>LoRaWAN</td><td>1 GHz alatt</td><td>300 – 27 k</td><td>&lt; 10 km</td><td>igen</td><td>–</td><td>csillag</td></tr>" +
          "<tr><td>NB-IoT</td><td>engedélyköteles (licenc) sáv</td><td>20 k – 127 k</td><td>&lt; 10 km</td><td>igen</td><td>–</td><td>csillag</td></tr>" +
          "</table>" +
          "<h4>Csoportok szerinti összevetés</h4>" +
          "<ul>" +
          "<li><strong>Rövid hatótávú technológiák</strong> – Bluetooth Low Energy, Z-Wave, Zigbee: legfeljebb kb. 100 m, előfizetés nélkül, jellemzően mesh (a BLE pont–pont is). A táblázat szerint nem támogatják a TCP/IP-t; a Bluetooth, a BLE vagy a Zigbee és az IP-világ között átjáró (gateway) közvetít.</li>" +
          "<li><strong>Wi-Fi HaLow</strong>: 1 km fölött, előfizetés nélkül, csillag topológia relékkel, és a táblázatban egyedül támogatja közvetlenül a TCP/IP-t. Továbbá a táblázatban: a Wi-SUN 1 km alatti, mesh topológiájú.</li>" +
          "<li><strong>Nagy hatótávú, kis fogyasztású (LPWAN-) technológiák</strong> – Sigfox, LoRaWAN, NB-IoT: legfeljebb 10 km (LoRaWAN, NB-IoT), ill. legfeljebb 40 km (Sigfox), de kis adatsebesség (a Sigfoxé csak 100 vagy 600 bps), csillag topológia, és előfizetés kell hozzájuk.</li>" +
          "<li><strong>Mobilhálózatok (WWAN)</strong> – LTE, 5G: nagy hatótáv és nagy sebesség, de nagyobb energiaigény.</li>" +
          "</ul>" +
          "<h4>Energiaigény</h4>" +
          "<ul>" +
          "<li>A Wi-Fi-családban az 1 GHz alatti megoldások (White-Fi, HaLow) a fogyasztás miatt érdekesek az IoT-ben.</li>" +
          "<li>A Wi-Fi HaLow kevesebb energiát használ, mint a 2,4/5 GHz-es Wi-Fi, energiafelhasználása a Bluetooth-éhoz közeli; gombelemmel hónapokig vagy évekig működhet.</li>" +
          "<li>Nagyságrendek az eszközök teljesítményigényéből: vezeték nélküli szenzor kb. 1 mW, Bluetooth 4 adó-vevő kb. 10 mW, GSM mobil adó-vevő kb. 1 W.</li>" +
          "<li>Az 5G-modul nagyobb hőt termel, és nagyobb teljesítményt igényel; az 5G LPWA ezzel szemben kis költségű és kis áramfelvételű.</li>" +
          "</ul>" +
          "<h4>Tipikus alkalmazások</h4>" +
          "<ul>" +
          "<li>Wi-Fi HaLow: „a legjobb IoT-hez” – nagy hatótáv, kis fogyasztás, gombelemes eszközök.</li>" +
          "<li>Wi-Fi 4: mindennapi, kis sávszélességű igények; Wi-Fi 6: a legfejlettebb alkalmazások; WiGig: rendkívül nagy felbontás, virtuális valóság.</li>" +
          "<li>5G: mezőgazdaság, biztosítás, szórakoztatás, egészségügy, közlekedés, gyártás, közbiztonság, ellátási lánc; az 5G LPWA a tömeges IoT (massive IoT) területe.</li>" +
          "</ul>" +
          "<p>Próbáld ki a szűrőt: melyik technológia felel meg egy adott igénynek?</p>" +
          `<div data-widget></div>` +
          THINK(`Húsz okosizzót kötsz be egy hosszú folyosón. Csillag vagy mesh?`, `<strong>Mesh</strong> (Zigbee, Z-Wave): az izzók egymásnak adják tovább az üzenetet, így a folyosó végére is eljut, pedig egy-egy ugrás csak pár tíz méter.`) +
          SAY(`Az összevetés szempontjai: frekvencia, adatsebesség, hatótáv, előfizetés, TCP/IP és topológia. A rövid hatótávú BLE, Z-Wave és Zigbee mesh hálózatot alkothat, előfizetés nélkül. Az LPWAN messzire elér kis fogyasztással, de lassú, csillag topológiájú és előfizetéses. A mobilhálózat gyors és messze ér, de sokat fogyaszt.`),
        widget: tableWidget,
        keyPoints: [
          "Összevetési szempontok: frekvencia, adatsebesség, hatótáv, előfizetés, TCP/IP, topológia.",
          "Nagy hatótáv és kis fogyasztás: az LPWAN-technológiák (Sigfox, LoRaWAN, NB-IoT) – kis sebességgel, előfizetéssel, csillag topológiával.",
          "Közvetlen TCP/IP a táblázatban csak a Wi-Fi HaLow-nál; a mesh a Z-Wave, a Zigbee, a Wi-SUN és a BLE jellemzője.",
          "Energia: Bluetooth 4 adó-vevő kb. 10 mW, GSM adó-vevő kb. 1 W."
        ]
      },
      {
        id: "mobil-evolucio", level: "intenziv", src: "02a: 32–36",
        title: "2G-től 5G-ig: egyre rövidebb szünet",
        html:
          STORY(`Emlékszel a régi mobilos beszélgetésekre, amikor kérdeztél, és <strong>csend</strong> volt, mire a másik válaszolt? Az a szünet a késleltetés. Minden generáció megrövidítette.`) +
          `<h3>Négy generáció</h3>` +
          LOOP("ping", `Négy üzenet indul egyszerre, oda és vissza. A mozgás kb. tizenhatszorosan lassított; a jellemző tartományok felső felével számol.`) +
          "<p>A mobilhálózatok generációról generációra gyorsabbak, és a késleltetésük csökken:</p>" +
          "<table><tr><th>Generáció</th><th>Késleltetés</th><th>Technológiák és sebesség</th></tr>" +
          "<tr><td>2G (1990)</td><td>700–400 ms</td><td>GSM, GPRS, EDGE, CDMA: 56 kbps</td></tr>" +
          "<tr><td>3G (2000)</td><td>200–75 ms</td><td>UMTS, CDMA, HSPA: 1–5 Mbps</td></tr>" +
          "<tr><td>4G (2010)</td><td>60–15 ms</td><td>LTE: 5–20 Mbps; LTE-A: 50–300 Mbps; LTE-A PRO: 600 Mbps – 2,5 Gbps</td></tr>" +
          "<tr><td>5G (2020)</td><td>10–0,2 ms (5G NR)</td><td>5G NR Sub-6: akár 70+ Gbps; 5G NR mmWave: akár 200+ Gbps</td></tr>" +
          "</table>" +
          "<p>Külön, kis sebességű <strong>IoT-ág</strong> is fejlődik: az <strong>LPWA (LTE-M, NB-IoT)</strong> 50–300 kbps-ot, az <strong>5G LPWA</strong> 145 kbps – 1 Mbps-ot ad.</p>" +
          "<h4>Az 5G hullámai</h4>" +
          "<ol>" +
          "<li><strong>Vezeték nélküli helyhez kötött hozzáférés</strong> (fixed wireless access, mmWave NR): óriási kapacitás, kis bitenkénti költség, nagy sebesség, kis késleltetés.</li>" +
          "<li><strong>Okostelefonok</strong> (2019, Sub-6 GHz NR): jó lefedettség, mobilitás, nagyobb kapacitás.</li>" +
          "<li><strong>Továbbfejlesztett mobil szélessáv</strong> (eMBB, 2020): széles lefedettség, nagy kapacitás és sebesség.</li>" +
          "<li><strong>5G LPWA / tömeges IoT</strong> (mMTC, 2022; Rel 15 LTE-M/NB-IoT): kis költség és áramfelvétel, nagy lefedettség és kapacitás.</li>" +
          "<li><strong>Jövőbeli felhasználások</strong> (2022 után): ipari IoT vagy URLLC – ultramegbízható és ultrakis késleltetésű NR, műholdas kapcsolat.</li>" +
          "</ol>" +
          "<p>Az 5G három fő előnye: <strong>kisebb késleltetés</strong> (valós idejű alkalmazások, például AR/VR), <strong>nagyobb kapacitás</strong> (egyszerre több eszköz lehet online), <strong>nagyobb sebesség</strong> (könnyen 5 Gbps fölött).</p>" +
          "<h4>Átállás és tervezés</h4>" +
          "<ul>" +
          "<li>4G LPWA → 5G LPWA: egyszerű firmware-frissítés, hardvercsere nélkül (a legkisebb költség és hatás).</li>" +
          "<li>4G LTE → 5G Sub-6: új rádió kell, és esetleg a termék tervezésén is javítani kell.</li>" +
          "<li>4G LTE vagy 5G Sub-6 → 5G mmWave: a termék jelentős újratervezése (a legnagyobb költség és hatás).</li>" +
          "<li>5G-modullal tervezve: nagyobb hő, nagyobb teljesítményigény, új tanúsítási folyamat, különleges antennakezelés, USB3 helyett PCI Express, további biztonsági kötelezettségek.</li>" +
          "<li>5G-router telepítésekor: nagyobb hő, nagyobb teljesítményigény, 4×4 downlink MIMO-antenna, nagy sebességű Ethernet, az 5G-hez illő Wi-Fi 6.</li>" +
          "</ul>" +
          "<p>Ez kapcsolódik a tervezési szempontok közül az időtállósághoz: a 4G LPWA-ról 5G LPWA-ra frissítés olcsó, a mmWave-re váltás drága.</p>" +
          `<div data-widget></div>` +
          THINK(`Riskának miért nem 5G-s nyakörvet adunk? Az a legmodernebb.`, `Mert neki <strong>nem kell</strong> gyorsaság, viszont az 5G-modul melegszik, sokat fogyaszt, és drága. A modern és a megfelelő nem ugyanaz. Az 5G-nek is van viszont takarékos ága, az LPWA.`) +
          SAY(`A 2G késleltetése 700–400, a 3G-é 200–75, a 4G-é 60–15, az 5G-é 10–0,2 milliszekundum. Közben a sebesség 56 kilobitről több gigabitre nőtt. Külön, takarékos IoT-ág az LPWA, vagyis az LTE-M és az NB-IoT. 4G LPWA-ról 5G LPWA-ra elég a firmware-frissítés.`),
        widget: timelineWidget,
        keyPoints: [
          "Késleltetés: 2G 700–400 ms, 3G 200–75 ms, 4G 60–15 ms, 5G 10–0,2 ms.",
          "Sebesség: 2G 56 kbps, 3G 1–5 Mbps, LTE 5–20 Mbps … 5G NR mmWave akár 200+ Gbps.",
          "IoT-ág: LPWA (LTE-M, NB-IoT) 50–300 kbps, 5G LPWA 145 kbps – 1 Mbps; tömeges IoT (mMTC).",
          "4G LPWA → 5G LPWA: csak firmware-frissítés; mmWave: jelentős újratervezés."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "02a: 26, 28–43; 01: 21; ZH: 10–11",
        title: "Felelet-vázlat a szóbeli vizsgára",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a három ügyfélre: <strong>óra, kamera, tehén</strong>. → <strong>„válassz kettőt!”</strong> (kompromisszum, szempontok) → <strong>szoba, ház, ország</strong> (PAN, LAN, WAN) → <strong>csillag vagy háló</strong> → <strong>melyikhez melyik?</strong> (összehasonlítás).`) +
          "<p>A tétel minden kérdésrészére, sorrendben:</p>" +
          "<ol>" +
          "<li><strong>A tervezés legfontosabb szempontjai.</strong> Műszaki kérdések: technológia (vezetékes vagy vezeték nélküli; működési körülmények: zaj, elektromosság, rálátás; méret), architektúra, bővíthetőség és módosíthatóság, teljesítmény, biztonság (CIA). Továbbá: energiaigény; hibalehetőségek és karbantartási igény; költségek (TCO: kialakítás, bővítés, működtetés); kockázati és jogi kérdések (engedélyek, időtállóság 2G, 3G, 4G …, szolgáltatófüggés és garanciák).</li>" +
          "<li><strong>Hatótávolság, adatsebesség, késleltetés.</strong> Ezek a teljesítmény szempontjai (hatótávolság, késleltetés, sávszélesség). A hatótáv 10 cm-től (NFC, RFID) kb. 100 km-ig (802.22) terjed; a Sigfox táblázat szerinti hatótávja legfeljebb 40 km; az adatsebesség a Sigfox 100 bps-étől a több Gbps-os Wi-Fi-ig és mobilhálózatig. A késleltetés a mobilhálózatoknál 2G-ben 700–400 ms, 5G-ben 10–0,2 ms.</li>" +
          "<li><strong>Energiafogyasztás.</strong> Külön szempont. A Wi-Fi-családban az 1 GHz alatti megoldások a fogyasztás miatt érdekesek; a Wi-Fi HaLow fogyasztása a Bluetooth-éhoz közeli; Bluetooth 4 adó-vevő kb. 10 mW, GSM adó-vevő kb. 1 W; az 5G-modul több energiát kér.</li>" +
          "<li><strong>Megbízhatóság és topológia.</strong> Nem szinonimák a rendelkezésre állás (nincs kellő időben válasz) és a megbízhatóság (van válasz, de hibás); az egyik növelése általában rontja a másikat (két szerver és összehasonlítás: kisebb a hibás válasz esélye, de kisebb a rendelkezésre állás). A megbízhatóság növelése általában nagyobb költséggel és kisebb teljesítménnyel jár (replikáció, diverzifikáció). Topológiák: mesh (Z-Wave, Zigbee, Wi-SUN, BLE), csillag (Sigfox, LoRaWAN, NB-IoT, a Wi-Fi HaLow relékkel), pont–pont (BLE). Az 5G jövőbeli hulláma ultramegbízható NR-t (URLLC) hoz.</li>" +
          "<li><strong>Csoportosítás hatótáv szerint.</strong> Rajzold fel a térképet: két logaritmikus tengely (hatótáv 10 cm – 100 km, adatsebesség 10 bps – 100 Gbps). Tartományok: WPAN / WHAN / WFAN (kb. néhány száz m-ig, kb. 1 Mbps alatt), WLAN (kb. 2–3 km-ig, kb. 10 Gbps-ig), V2V (kb. 1 km), WWAN (kb. 100 km-ig, kb. 100 Gbps-ig), LPWAN (kb. 1 km fölött, kb. 1 Mbps alatt; a Sigfox ≈40 km), WRAN (kb. 100 km, kb. 10 Mbps).</li>" +
          "<li><strong>PAN, LAN, WAN technológiái.</strong> PAN: NFC, RFID, Zigbee, Z-Wave, Thread, Bluetooth 5. WLAN: a 802.11 család (Wi-Fi); a térképen a 802.11af (White-Fi) a WWAN, a 802.11ah (HaLow) a V2V tartományban van. WAN: 3GPP LTE, LTE Cat 1, WiMAX, 5G; LPWAN: LTE Cat M1, LoRa, LTE Cat-NB1, Weightless, NWave, Sigfox.</li>" +
          "<li><strong>A Wi-Fi mint IoT-megoldás.</strong> Elterjedt, szabványos, fejlődik; 1 GHz alatt White-Fi és HaLow; a HaLow kb. 1 km, falakon át, natív IP, gombelemmel hónapokig vagy évekig, nem kell gyártóspecifikus hub. Üzemmódok: infrastruktúra, ad-hoc; biztonság: WEP, WPA (3) – PSK, WPA (3) – Enterprise.</li>" +
          "<li><strong>A csoportok összehasonlítása.</strong> Szempontok: frekvencia, adatsebesség, hatótáv, előfizetés, TCP/IP, topológia. PAN (BLE, Z-Wave, Zigbee): 100 m alatt, előfizetés nélkül, mesh, átjárón át az internetre. Wi-Fi HaLow: 1 km fölött, natív TCP/IP. LPWAN (Sigfox, LoRaWAN, NB-IoT): legfeljebb 10 km (LoRaWAN, NB-IoT), ill. 40 km (Sigfox), kis sebesség, csillag, előfizetéssel. Mobilhálózat: nagy hatótáv és sebesség; az 5G-modul nagyobb teljesítményt igényel; az IoT-ág az LPWA (LTE-M, NB-IoT, 50–300 kbps) és az 5G LPWA (145 kbps – 1 Mbps).</li>" +
          "<li><strong>Tipikus alkalmazások.</strong> HaLow: IoT, gombelemes eszközök; Wi-Fi 4: mindennapi, kis sávszélességű igények; WiGig: virtuális valóság; 5G: mezőgazdaság, egészségügy, közlekedés, gyártás, közbiztonság, ellátási lánc; 5G LPWA: tömeges IoT.</li>" +
          "</ol>",
        keyPoints: [
          "Kezdd a szempontlistával, majd rajzold fel a hatótáv–adatsebesség térképet.",
          "Az összehasonlításnál a hat oszlopot mondd: frekvencia, adatsebesség, hatótáv, előfizetés, TCP/IP, topológia.",
          "A mobilhálózatnál mondd a késleltetéseket és az IoT-ágat (LPWA: LTE-M, NB-IoT)."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Mi az IoT lényege a kommunikáció szempontjából?", a: "Fizikai tárgyak hálózata, amelyekbe érzékelőket, szoftvert és más technológiát építenek, hogy kapcsolódjanak és adatot cseréljenek más eszközökkel és rendszerekkel az interneten keresztül." },
      { level: "alap", q: "Mikor kell átjáró (gateway) az eszköz és az IoT-platform közé?", a: "Ha az eszköz maga nem képes IP-alapú kommunikációra: nincs elég hardveres erőforrása (processzor, memória, energia), vagy nincs megfelelő kommunikációs infrastruktúra (pl. vidéki területeken)." },
      { level: "alap", q: "Mely eszközök kommunikálnak IP-alapon átjáró nélkül?", a: "Azok, amelyek maguk is képesek szabványos és biztonságos IP-alapú kommunikációra, például Wi-Fi-n vagy GSM-en." },
      { level: "alap", q: "Milyen három tulajdonságot szeretnénk egy vezeték nélküli kapcsolattól, és megkapjuk-e egyszerre?", a: "Nagy hatótávot, nagy adatsebességet és kis energiaigényt. A technológiák ezeket különböző arányban adják, valamelyikből engedni kell." },
      { level: "alap", q: "Mi a három nagy csoport hatótáv szerint?", a: "Személyes hálózat (PAN), helyi hálózat (LAN), nagy kiterjedésű hálózat (WAN). Ezen belül külön csoport az LPWAN." },
      { level: "alap", q: "Mi jellemzi az LPWAN-t?", a: "Nagy hatótáv (kb. 1 km fölött; a Sigfox legfeljebb 40 km), kis fogyasztás és kis adatsebesség (kb. 1 Mbps alatt). Példák: Sigfox, LoRa, NB-IoT." },
      { level: "halado", q: "Sorold fel a kommunikáció tervezésének műszaki kérdéseit!", a: "Technológia (vezetékes vagy vezeték nélküli, működési körülmények, méret), architektúra, bővíthetőség és módosíthatóság, teljesítmény, biztonság (CIA)." },
      { level: "halado", q: "Mit foglal magában a teljesítmény mint tervezési szempont?", a: "Hatótávolság, késleltetés (latency), sávszélesség." },
      { level: "halado", q: "Milyen működési körülményeket kell figyelembe venni?", a: "Zaj, elektromosság, rálátás stb.; a környezet szélsőséges is lehet: óceánfenék, levegő, űr, láva." },
      { level: "halado", q: "Mely költségeket kell számolni (TCO)?", a: "A kialakítás, a bővítés és módosítás, valamint a működtetés (díjak, karbantartás) költségét." },
      { level: "halado", q: "Melyek a kockázati és jogi kérdések?", a: "Engedélyek; időtállóság (2G, 3G, 4G …); szolgáltatófüggés (kiválthatóság) és garanciák: a technológia elterjedtsége, hazai szolgáltatók stb." },
      { level: "halado", q: "Milyen tengelyei vannak a hatótáv–adatsebesség térképnek?", a: "Vízszintesen hatótáv 10 cm-től 100 km-ig, függőlegesen adatsebesség 10 bps-től 100 Gbps-ig; mindkettő logaritmikus." },
      { level: "halado", q: "Sorold fel a térkép tartományait!", a: "WPAN / WHAN / WFAN, WLAN, V2V, WWAN, LPWAN, WRAN." },
      { level: "halado", q: "Mely technológiák tartoznak a WPAN / WHAN / WFAN tartományba?", a: "NFC, RFID, RFID UHF, Zigbee, Z-Wave, Thread, Bluetooth 5." },
      { level: "halado", q: "Mely technológiák tartoznak az LPWAN tartományba?", a: "LTE Cat M1, LoRa, LTE Cat-NB1, Weightless, NWave, Sigfox." },
      { level: "halado", q: "Mi a Wi-Fi HaLow és a White-Fi szabványa és frekvenciája?", a: "HaLow: 802.11ah (2016), 900 MHz. White-Fi (Super Wi-Fi): 802.11af (2014), a VHF és UHF tévésávok white space spektruma." },
      { level: "halado", q: "Miért érdekesek az IoT-ben az 1 GHz alatti Wi-Fi-megoldások?", a: "A fogyasztás miatt. A HaLow kevesebb energiát használ, mint a 2,4/5 GHz-es Wi-Fi, energiafelhasználása a Bluetooth-éhoz közeli." },
      { level: "halado", q: "Mik a Wi-Fi HaLow előnyei az IoT-ben?", a: "Kb. 1 km hatótáv; áthatol a falakon és akadályokon; gombelemes eszközök hónapokig vagy évekig; nem kell gyártóspecifikus hub vagy átjáró; natív IP; legújabb Wi-Fi-biztonság." },
      { level: "halado", q: "Milyen üzemmódjai és biztonsági megoldásai vannak a Wi-Fi-nek?", a: "Üzemmódok: infrastruktúra (access point és kliens), ad-hoc. Biztonság: WEP, WPA (3) – PSK, WPA (3) – Enterprise (EAP, pl. RADIUS)." },
      { level: "intenziv", q: "Milyen szempontok szerint hasonlítjuk össze az IoT-technológiákat?", a: "Frekvencia, adatsebesség, hatótáv, előfizetés szükségessége, TCP/IP-támogatás, hálózati topológia." },
      { level: "intenziv", q: "Mekkora a Sigfox, a LoRaWAN és az NB-IoT hatótávja és sebessége?", a: "Sigfox: < 40 km, 100 vagy 600 bps. LoRaWAN: < 10 km, 300 – 27 k bps. NB-IoT: < 10 km, 20 k – 127 k bps. Mindhárom csillag topológiájú, és előfizetés kell." },
      { level: "intenziv", q: "Mekkora a BLE, a Z-Wave és a Zigbee hatótávja, és mi a topológiájuk?", a: "BLE: < 100 m, pont–pont vagy mesh. Z-Wave: < 30 m, mesh. Zigbee: < 20 m, mesh." },
      { level: "intenziv", q: "Melyik technológia támogatja a táblázatban közvetlenül a TCP/IP-t?", a: "Csak a Wi-Fi HaLow." },
      { level: "intenziv", q: "Mekkora a késleltetés az egyes mobilgenerációkban?", a: "2G: 700–400 ms; 3G: 200–75 ms; 4G: 60–15 ms; 5G NR: 10–0,2 ms." },
      { level: "intenziv", q: "Mi a mobilhálózatok IoT-ága, és milyen sebességű?", a: "LPWA (LTE-M, NB-IoT): 50–300 kbps; 5G LPWA: 145 kbps – 1 Mbps." },
      { level: "intenziv", q: "Mit jelent a 4G LPWA → 5G LPWA átállás a terméknek?", a: "Egyszerű firmware-frissítést, hardvercsere nélkül. Az LTE → 5G Sub-6 új rádiót, a mmWave jelentős újratervezést igényel." },
      { level: "intenziv", q: "Mire kell figyelni 5G-modullal tervezve?", a: "Nagyobb hő, nagyobb teljesítményigény, új tanúsítási folyamat, különleges antennakezelés, USB3 helyett PCI Express, további biztonsági kötelezettségek." }
    ],

    quiz: [
      { level: "alap", q: "Mikor van szükség átjáróra (gateway) az eszköz és az IoT-platform között?", options: ["Ha az eszköz több szenzort és beavatkozót is tartalmaz egyetlen házban", "Ha az eszköz maga nem képes IP-alapú kommunikációra, pl. kevés az erőforrása", "Ha az eszköz vezetékes kapcsolaton csatlakozik a helyi hálózathoz", "Ha az eszköz Wi-Fi-n vagy GSM-en szabványos IP-kommunikációra képes"], answer: 1, explain: "Átjáró akkor kell, ha az eszköznek nincs elég erőforrása (processzor, memória, energia), vagy nincs megfelelő infrastruktúra. A Wi-Fi-s vagy GSM-es eszközök maguk is kommunikálhatnak IP-alapon." },
      { level: "alap", q: "Melyik csoport jellemzője a nagy hatótáv, a kis fogyasztás és a kis adatsebesség?", options: ["WPAN", "WLAN", "LPWAN", "WiGig"], answer: 2, explain: "Az LPWAN kb. 1 km fölé ér el (a Sigfox legfeljebb 40 km-re), de kb. 1 Mbps alatt marad." },
      { level: "alap", q: "Melyik technológia tartozik a személyes (PAN) tartományba?", options: ["Sigfox", "NFC", "3GPP LTE", "802.22"], answer: 1, explain: "Az NFC kb. 10 cm-re ér el, a WPAN tartomány része. A Sigfox LPWAN, az LTE WWAN, a 802.22 WRAN." },
      { level: "alap", q: "Mi az ára annak, ha messzire és gyorsan akarunk adatot küldeni mobilhálózaton?", options: ["Nagy energiaigény", "Nagyon kis adatsebesség", "10 cm-es hatótáv", "Semmi"], answer: 0, explain: "A mobilhálózat messzire ér és gyors, de egy GSM mobil adó-vevő kb. 1 W-ot igényel, az 5G-modul pedig több energiát kér és jobban melegszik." },
      { level: "halado", q: "Melyik NEM a teljesítmény része a tervezési szempontok között?", options: ["Hatótávolság", "Késleltetés", "Sávszélesség", "Engedélyek"], answer: 3, explain: "A teljesítmény: hatótávolság, késleltetés, sávszélesség. Az engedélyek a kockázati és jogi kérdések közé tartoznak." },
      { level: "halado", q: "Hova tartozik az időtállóság (2G, 3G, 4G …) a tervezési szempontok között?", options: ["A műszaki kérdések közé", "A kockázati és jogi kérdések közé", "Az energiaigényhez", "A biztonsághoz"], answer: 1, explain: "Kockázati és jogi kérdések: engedélyek, időtállóság, szolgáltatófüggés és garanciák." },
      { level: "halado", q: "Milyen tengelyei vannak a vezeték nélküli technológiák térképének?", options: ["Frekvencia és költség, logaritmikusan", "Hatótáv és adatsebesség, logaritmikusan", "Energiaigény és üzemidő, lineárisan", "Késleltetés és hálózati topológia"], answer: 1, explain: "Vízszintesen hatótáv 10 cm – 100 km, függőlegesen adatsebesség 10 bps – 100 Gbps, mindkettő logaritmikus." },
      { level: "halado", q: "Melyik tartomány a legnagyobb, mindent körülvevő a térképen?", options: ["WLAN", "WPAN", "WWAN", "V2V"], answer: 2, explain: "A WWAN a legnagyobb tartomány, kb. 100 km-ig és kb. 100 Gbps-ig." },
      { level: "halado", q: "Melyik technológia van a WRAN tartományban?", options: ["802.22", "802.11n", "Thread", "LoRa"], answer: 0, explain: "A WRAN a jobb szélen van, kb. 100 km-nél, kb. 10 Mbps-nál: a 802.22." },
      { level: "halado", q: "Mi a Wi-Fi HaLow szabványa és frekvenciája?", options: ["802.11af, VHF/UHF tévésávok", "802.11ah, 900 MHz", "802.11ad, 60 GHz", "802.11ac, 5 GHz"], answer: 1, explain: "A Wi-Fi HaLow a 802.11ah (2016), 900 MHz-en működik. A 802.11af a White-Fi." },
      { level: "halado", q: "Melyik NEM a Wi-Fi HaLow előnye az IoT-ben?", options: ["Kb. 1 km hatótáv", "Áthatol a falakon", "Gombelemmel hónapokig vagy évekig működhet", "60 GHz-en a legnagyobb sebesség"], answer: 3, explain: "A HaLow 1 GHz alatt működik. A 60 GHz a WiGig sávja." },
      { level: "intenziv", q: "Nagy hatótávú, kis fogyasztású (LPWAN) technológiát keresünk. Melyik felel meg a táblázat szerint?", options: ["Zigbee", "Bluetooth Low Energy", "LoRaWAN", "Z-Wave"], answer: 2, explain: "A LoRaWAN LPWAN-technológia: < 10 km hatótávú, kis sebességű. A Sigfox és az NB-IoT is ilyen. A Zigbee, a BLE és a Z-Wave 100 m alatti." },
      { level: "intenziv", q: "Melyik technológiához kell előfizetés a táblázat szerint?", options: ["Wi-Fi HaLow", "Zigbee", "Wi-SUN", "NB-IoT"], answer: 3, explain: "Előfizetés a Sigfoxhoz, a LoRaWAN-hoz és az NB-IoT-hez kell." },
      { level: "intenziv", q: "Milyen topológiájú a Zigbee és a Z-Wave?", options: ["Csillag", "Mesh", "Csak pont–pont", "Gyűrű"], answer: 1, explain: "A Zigbee, a Z-Wave és a Wi-SUN mesh topológiájú; a Sigfox, a LoRaWAN és az NB-IoT csillag." },
      { level: "intenziv", q: "Mekkora a késleltetés 4G-ben?", options: ["700–400 ms", "200–75 ms", "60–15 ms", "10–0,2 ms"], answer: 2, explain: "2G: 700–400 ms, 3G: 200–75 ms, 4G: 60–15 ms, 5G: 10–0,2 ms." },
      { level: "intenziv", q: "Mekkora az LPWA (LTE-M, NB-IoT) sebessége?", options: ["56 kbps", "50–300 kbps", "5–20 Mbps", "akár 70+ Gbps"], answer: 1, explain: "Az LPWA (LTE-M, NB-IoT) 50–300 kbps; az 5G LPWA 145 kbps – 1 Mbps." },
      { level: "intenziv", q: "Mit igényel a 4G LPWA-ról 5G LPWA-ra váltás?", options: ["Egyszerű firmware-frissítést, hardvercsere nélkül", "Új rádiót és az antennarendszer cseréjét", "A termék jelentős újratervezését és új hardvert", "Új antennát és PCI Express-alapú modemet"], answer: 0, explain: "4G LPWA → 5G LPWA: firmware-frissítés. LTE → 5G Sub-6: új rádió. → mmWave: jelentős újratervezés." },
      { level: "intenziv", q: "Melyik 5G-hullám szól a tömeges IoT-ről?", options: ["Vezeték nélküli helyhez kötött hozzáférés", "Okostelefonok", "5G LPWA / tömeges IoT (mMTC)", "Továbbfejlesztett mobil szélessáv (eMBB)"], answer: 2, explain: "A 4. hullám: 5G LPWA / tömeges IoT (mMTC), Rel 15 LTE-M/NB-IoT, kis költség és áramfelvétel." }
    ],

    sources: [
      "Szenzorhálózatok, IoT rendszerek – Második előadás (IoT-ea-02a), 26–43. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Szenzorhálózatok, IoT rendszerek – Első előadás (IoT-ea-01-v2), 3. és 21. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Hallgatói ZH-jegyzet, 10–11. pont és a hatótáv–adatsebesség ábra; kivonat: docs/forras/ZH-jegyzet.md"
    ]
  };
})();

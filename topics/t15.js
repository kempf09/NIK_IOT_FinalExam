/* Topic 15 – Bluetooth és BLE. Module contract: docs/topic-module-spec.md.
   Content source: docs/forras/NIXSI1IBNE.md (deck BLE: 2–20; 02a: 41; 01: 21) and docs/forras/ZH-jegyzet.md (points 10, 13) only.
   Gaps in the sources (not filled from outside): application areas (only the heart-rate example), descriptor definition,
   connection-establishment details, read/write/notify/indicate details. The CCCD/notify reading follows the heart-rate figure. */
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
  function press(b, on) { b.setAttribute("aria-pressed", on ? "true" : "false"); }
  function txt(x, y, s, cls, anchor) { return sv("text", { x: x, y: y, "text-anchor": anchor || "middle", class: cls || null, text: s }); }

  // SVG text is >= 13 user units on 340-wide viewBoxes, so labels stay >= 10 px on a 360 px phone.
  var CSS =
    ".t15w{color:var(--text);font-size:15px;line-height:1.45;min-width:0}" +
    ".t15w *{box-sizing:border-box}" +
    ".t15w .t15-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}" +
    ".t15w button{min-height:44px;min-width:44px;padding:6px 12px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:10px;font:inherit;font-weight:600;cursor:pointer;max-width:100%;touch-action:manipulation;margin:0}" +
    ".t15w button[aria-pressed=true]{background:var(--accent);color:var(--surface);border-color:var(--accent)}" +
    ".t15w button:disabled{opacity:.45;cursor:default}" +
    ".t15w svg{display:block;width:100%;max-width:560px;height:auto;margin:0 auto}" +
    ".t15w svg text{fill:var(--text);font-size:13px;font-family:inherit;pointer-events:none}" +
    ".t15w svg text.t15-b{font-weight:700}" +
    ".t15w svg text.t15-sm{fill:var(--muted)}" +
    ".t15w svg text.t15-acc{fill:var(--accent);font-weight:700}" +
    ".t15w svg .t15-node rect{fill:var(--surface);stroke:var(--border);stroke-width:2}" +
    ".t15w svg .t15-node.t15-on rect{stroke:var(--accent);stroke-width:3;fill:var(--bg)}" +
    ".t15w svg .t15-ln{stroke:var(--border);stroke-width:2;fill:none;stroke-dasharray:5 5}" +
    ".t15w svg .t15-ln.t15-on{stroke:var(--good);stroke-width:4;stroke-dasharray:none}" +
    ".t15w .t15-box{border:1px solid var(--border);background:var(--surface);border-radius:10px;padding:8px 10px;margin:8px 0}" +
    ".t15w .t15-box p{margin:0 0 4px}" +
    ".t15w .t15-note{font-size:13px;color:var(--muted);margin:6px 0}" +
    ".t15w .t15-lab{font-weight:700;margin:10px 0 2px}" +
    ".t15w .t15-stack{display:flex;flex-direction:column;gap:6px;max-width:420px;margin:8px auto}" +
    ".t15w .t15-srow{display:flex;gap:6px}" +
    ".t15w .t15-srow button{flex:1 1 0;min-width:0;font-size:14px;padding:6px 4px;overflow-wrap:anywhere}" +
    ".t15w .t15-srow button.t15-prof{border-style:dashed;border-width:2px}" +
    ".t15w ol.t15-leg{margin:6px 0;padding-left:22px;font-size:14px}" +
    ".t15w ol.t15-leg li.t15-on{font-weight:700;color:var(--fig)}" +
    ".t15w ul.t15-tree{list-style:none;margin:4px 0;padding-left:14px;border-left:2px solid var(--border)}" +
    ".t15w ul.t15-tree.t15-top{padding-left:0;border-left:none}" +
    ".t15w ul.t15-tree li{margin:6px 0}" +
    ".t15w ul.t15-tree button{width:100%;text-align:left;font-weight:600;font-size:14px}" +
    ".t15w .t15-attr{font-size:13px;border:1px solid var(--border);border-radius:8px;padding:4px 8px;margin:4px 0;background:var(--bg);overflow-wrap:anywhere}" +
    ".t15w .t15-attr b{color:var(--fig)}" +
    ".t15w .t15-log{font-size:14px;margin:4px 0;padding-left:20px}" +
    ".t15w .t15-ok{color:var(--good);font-weight:700}" +
    ".t15w .t15-no{color:var(--bad);font-weight:700}";

  function root(el) {
    clear(el);
    el.appendChild(h("style", { text: CSS }));
    var r = h("div", { class: "t15w" });
    el.appendChild(r);
    return r;
  }

  // ---------------------------------------------------------------- widget 1: protocol stack
  var LAYER = {
    "LE PHY": { k: "protokoll", t: "Fizikai réteg (Physical Layer). Az analóg kommunikációért felel: az analóg jelek kódolása és dekódolása, a digitális jelek előállítása. A 2,4 GHz-es ISM (Industrial, Scientific, and Medical) sávban működik." },
    "Link Layer": { k: "protokoll", t: "Kapcsolati réteg. Az egyetlen szigorúan valós idejű (hard real-time) réteg. Feladata a hirdetés (advertising), a keresés (scanning), valamint a kapcsolatok létrehozása és fenntartása." },
    "L2CAP": { k: "protokoll", t: "Logical Link Control and Adaptation Protocol. Protokoll-multiplexelés: a felsőbb rétegek protokolljait BLE csomagformátumra képezi le; a csomagokat szétbontja és összeilleszti." },
    "SMP": { k: "protokoll", t: "Security Manager (biztonsági kezelő). Kulcsalapú megoldás: a kapcsolat titkosítása és a felek megbízható azonosítása." },
    "ATT": { k: "protokoll", t: "Attribute Protocol. Kliens–szerver protokoll attribútumok kezelésére. A szerver az adatokat attribútumokként tárolja, mindegyiket UUID azonosítja; a kliens írási és olvasási műveleteket kezdeményezhet." },
    "GATT": { k: "profil", t: "Generic Attribute Profile. Az ATT-re épülő, magasabb rétegbeli elem: szolgáltatásokat (service) definiál, amelyekhez adatok tartoznak, és meghatározza az adatok szervezését és cseréjét." },
    "GAP": { k: "profil", t: "Generic Access Profile. Meghatározza, hogyan kommunikálnak egymással az eszközök alacsony szinten: szolgáltatás-felderítés (service discovery), kapcsolat (connection), biztonsági műveletek stb." },
    "BR/EDR PHY": { k: "klasszikus", t: "A klasszikus (BR/EDR) Bluetooth fizikai rétege. Ez a réteg a BLE-veremben nem szerepel." },
    "Link Manager": { k: "klasszikus", t: "A klasszikus (BR/EDR) Bluetooth rétege a fizikai réteg felett. A BLE-veremben a helyén a Link Layer áll." },
    "RFCOMM": { k: "klasszikus", t: "A klasszikus (BR/EDR) Bluetooth rétege az L2CAP felett. A BLE-veremben nem szerepel." },
    "SPP": { k: "klasszikus", t: "A klasszikus (BR/EDR) Bluetooth veremének legfelső eleme. A BLE-veremben nem szerepel." },
    "BR/EDR + LE PHY": { k: "kettős", t: "A kettős módú (dual mode) verem közös fizikai rétege: a klasszikus BR/EDR és a LE fizikai réteg együtt." }
  };
  var STACKS = [
    { n: "Klasszikus (BR/EDR)", rows: [["SPP"], ["RFCOMM"], ["L2CAP"], ["Link Manager"], ["BR/EDR PHY"]] },
    { n: "Smart Ready (dual mode)", rows: [["SPP", "GAP", "GATT"], ["RFCOMM", "SMP", "ATT"], ["L2CAP"], ["Link Manager", "Link Layer"], ["BR/EDR + LE PHY"]] },
    { n: "Smart (BLE, single mode)", rows: [["GAP", "GATT"], ["SMP", "ATT"], ["L2CAP"], ["Link Layer"], ["LE PHY"]] }
  ];

  function stackWidget(el, ctx) {
    var r = root(el);
    var cur = 2, sel = null;
    r.appendChild(h("p", { class: "t15-lab", text: "1. Válassz eszközfajtát:" }));
    var modeRow = h("div", { class: "t15-row" });
    var modeB = STACKS.map(function (s, i) {
      var b = btn(s.n, function () { touch(ctx); cur = i; sel = null; draw(); });
      modeRow.appendChild(b); return b;
    });
    r.appendChild(modeRow);
    r.appendChild(h("p", { class: "t15-lab", text: "2. Koppints egy rétegre (felül a legfelső):" }));
    var stack = h("div", { class: "t15-stack" });
    r.appendChild(stack);
    r.appendChild(h("p", { class: "t15-note", text: "Szaggatott keret: profil (függőleges szelet). Folytonos keret: protokoll vagy egyéb réteg." }));
    var info = h("div", { class: "t15-box", "aria-live": "polite" });
    r.appendChild(info);

    function draw() {
      modeB.forEach(function (b, i) { press(b, i === cur); });
      clear(stack);
      STACKS[cur].rows.forEach(function (row) {
        var rr = h("div", { class: "t15-srow" });
        row.forEach(function (name) {
          var b = btn(name, function () { touch(ctx); sel = name; draw(); });
          if (LAYER[name].k === "profil") b.className = "t15-prof";
          press(b, sel === name);
          rr.appendChild(b);
        });
        stack.appendChild(rr);
      });
      clear(info);
      if (!sel) {
        info.appendChild(h("p", { text: "Alulról felfelé épül a verem: a fizikai réteg felett a kapcsolati réteg, majd az L2CAP, majd az SMP és az ATT, legfelül a GAP és a GATT. Válassz egy réteget!" }));
        return;
      }
      var L = LAYER[sel];
      var kind = L.k === "profil" ? "profil – függőleges szelet: előírja, hogyan használjuk a protokollokat egy feladathoz"
        : L.k === "protokoll" ? "protokoll – vízszintes réteg, szabványos építőkő"
        : L.k === "kettős" ? "a kettős módú verem fizikai rétege" : "a klasszikus Bluetooth eleme";
      info.appendChild(h("p", {}, [h("strong", { text: sel })]));
      info.appendChild(h("p", { text: L.t }));
      info.appendChild(h("p", { class: "t15-note", text: "Fajta: " + kind + "." }));
    }
    draw();
    return function () {};
  }

  // ---------------------------------------------------------------- widget 2: GAP advertising and connection
  var SCEN = [
    {
      n: "Kapcsolat: peripheral és central",
      a: "Peripheral", b: "Central",
      steps: [
        { sa: "Advertiser", sb: "Scanner", link: false, p: null, hi: "",
          t: "Nincs aktív kapcsolat. A peripheral hirdető (advertiser), a central kereső (scanner) állapotban van." },
        { sa: "Advertiser", sb: "Scanner", link: false, p: { d: 1, l: "advertising" }, hi: "a",
          t: "A peripheral hirdetési (advertising) csomagokat küld, és csatlakozási kérésre vár. A peripheral kapcsolható (connectable) üzemmódban van." },
        { sa: "Advertiser", sb: "Scanner", link: false, p: { d: 1, l: "advertising" }, hi: "b",
          t: "A central figyeli a hirdetési csomagokat." },
        { sa: "Advertiser", sb: "Scanner", link: false, p: { d: -1, l: "kapcsolódási kérés" }, hi: "b",
          t: "A central a kiválasztott eszközhöz csatlakozást kezdeményez (connection establishment eljárás)." },
        { sa: "Slave", sb: "Master", link: true, p: null, hi: "ab",
          t: "A peripheral elfogadja a kérést: a kapcsolat kiépült. Link szinten a central a master (kezdeményező, magasabb erőforrásigény), a peripheral a slave." },
        { sa: "Slave", sb: "Master", link: true, p: { d: 2, l: "kérés ↔ válasz (GATT)" }, hi: "ab",
          t: "A kapcsolaton zajlik az adatcsere (GATT kliens–szerver alapon). A kapcsolatot bármelyik fél bonthatja (terminate connection eljárás)." }
      ]
    },
    {
      n: "Broadcast: broadcaster és observer",
      a: "Broadcaster", b: "Observer",
      steps: [
        { sa: "hirdet", sb: "figyel", link: false, p: null, hi: "",
          t: "Kapcsolat nincs, és nem is jön létre. A broadcaster csak ad, az observer csak figyel." },
        { sa: "hirdet", sb: "figyel", link: false, p: { d: 1, l: "advertising, ≤ 31 byte" }, hi: "a",
          t: "A broadcaster broadcast üzenetként hirdetési csomagot küld, benne legfeljebb 31 byte felhasználói adattal (broadcast üzemmód)." },
        { sa: "hirdet", sb: "figyel", link: false, p: { d: 1, l: "advertising, ≤ 31 byte" }, hi: "b",
          t: "Az observer figyeli a broadcast üzeneteket (observation eljárás), és kiolvassa belőlük az adatot." },
        { sa: "hirdet", sb: "figyel", link: false, p: { d: 1, l: "advertising, ≤ 31 byte" }, hi: "a",
          t: "Nincs visszajelzés: a broadcaster nem tudja (és nem is érdekli), hogy veszi-e valaki. Az adás egyirányú, jóváhagyást nem vár." }
      ]
    }
  ];
  var GAP_DUR = 1400, GAP_HOLD = 900;

  function gapWidget(el, ctx) {
    var r = root(el);
    var sc = 0, st = 0, k = 1, t = 0, playing = false, raf = 0, last = 0;
    var scRow = h("div", { class: "t15-row" });
    var scB = SCEN.map(function (s, i) {
      var b = btn(s.n, function () { touch(ctx); stop(); sc = i; st = 0; k = 1; draw(); });
      scRow.appendChild(b); return b;
    });
    r.appendChild(scRow);

    var svg = sv("svg", { viewBox: "0 0 340 200", role: "img", "aria-label": "Két BLE-eszköz: hirdetés és kapcsolat" });
    var gA = sv("g", { class: "t15-node" }), gB = sv("g", { class: "t15-node" });
    gA.appendChild(sv("rect", { x: 6, y: 50, width: 118, height: 86, rx: 12 }));
    gB.appendChild(sv("rect", { x: 216, y: 50, width: 118, height: 86, rx: 12 }));
    var tA = txt(65, 80, "", "t15-b"), tB = txt(275, 80, "", "t15-b");
    var sA = txt(65, 104, "", "t15-acc"), sB = txt(275, 104, "", "t15-acc");
    var lA = txt(65, 124, "", "t15-sm"), lB = txt(275, 124, "", "t15-sm");
    addKids(gA, [tA, sA, lA]); addKids(gB, [tB, sB, lB]);
    var line = sv("line", { x1: 124, y1: 93, x2: 216, y2: 93, class: "t15-ln" });
    var status = txt(170, 30, "", "t15-b");
    var plab = txt(170, 172, "", "t15-sm");
    var dot = sv("circle", { r: 9, cy: 93, cx: 130, style: "fill:var(--sig1);display:none" });
    addKids(svg, [status, line, gA, gB, dot, plab]);
    r.appendChild(svg);

    var bPlay = btn("▶ Lejátszás", function () { touch(ctx); if (playing) stop(); else play(); draw(); });
    var bStep = btn("Lépés ›", function () { touch(ctx); stop(); next(); draw(); });
    var bReset = btn("↺ Alaphelyzet", function () { touch(ctx); stop(); st = 0; k = 1; draw(); });
    r.appendChild(h("div", { class: "t15-row" }, [bPlay, bStep, bReset]));
    var cap = h("div", { class: "t15-box", "aria-live": "polite" });
    r.appendChild(cap);
    var leg = h("ol", { class: "t15-leg" });
    r.appendChild(leg);

    function steps() { return SCEN[sc].steps; }
    function next() {
      if (st < steps().length - 1) { st++; k = ctx.reducedMotion ? 1 : (playing ? 0 : 1); t = 0; return true; }
      return false;
    }
    function play() {
      if (st >= steps().length - 1) { st = 0; }
      playing = true; last = 0;
      if (ctx.reducedMotion) { next(); playing = false; return; }
      if (k >= 1 && steps()[st].p === null) { t = GAP_DUR; } else { k = 0; t = 0; }
      raf = requestAnimationFrame(frame);
    }
    function stop() { playing = false; cancelAnimationFrame(raf); raf = 0; if (k < 1) k = 1; }
    function frame(ts) {
      if (!playing) return;
      if (!last) last = ts;
      t += ts - last; last = ts;
      k = Math.min(1, t / GAP_DUR);
      if (t >= GAP_DUR + GAP_HOLD) {
        if (!next()) { playing = false; k = 1; draw(); return; }
      }
      draw();
      raf = requestAnimationFrame(frame);
    }
    function draw() {
      var S = SCEN[sc], s = steps()[st];
      scB.forEach(function (b, i) { press(b, i === sc); });
      bPlay.textContent = playing ? "⏸ Szünet" : "▶ Lejátszás";
      bStep.disabled = st >= steps().length - 1;
      tA.textContent = S.a; tB.textContent = S.b;
      sA.textContent = s.sa; sB.textContent = s.sb;
      lA.textContent = sc === 0 ? "link szint" : "GAP-szerep";
      lB.textContent = lA.textContent;
      gA.setAttribute("class", "t15-node" + (s.hi.indexOf("a") >= 0 ? " t15-on" : ""));
      gB.setAttribute("class", "t15-node" + (s.hi.indexOf("b") >= 0 ? " t15-on" : ""));
      line.setAttribute("class", "t15-ln" + (s.link ? " t15-on" : ""));
      status.textContent = s.link ? "Aktív kapcsolat" : "Nincs aktív kapcsolat";
      if (s.p) {
        var x0 = s.p.d > 0 ? 130 : 210, x1 = s.p.d > 0 ? 210 : 130;
        var kk = s.p.d === 2 ? (k < 0.5 ? k * 2 : 2 - 2 * k) : k;
        dot.setAttribute("cx", String(x0 + (x1 - x0) * kk));
        dot.style.display = "";
        dot.style.fill = s.p.d > 0 ? "var(--sig1)" : "var(--sig2)";
        plab.textContent = (s.p.d === 2 ? "↔ " : (s.p.d > 0 ? "→ " : "← ")) + s.p.l;
      } else { dot.style.display = "none"; plab.textContent = ""; }
      clear(cap);
      cap.appendChild(h("p", {}, [h("strong", { text: (st + 1) + ". lépés / " + steps().length })]));
      cap.appendChild(h("p", { text: s.t }));
      clear(leg);
      steps().forEach(function (x, i) {
        leg.appendChild(h("li", { class: i === st ? "t15-on" : null, text: x.t.split(":")[0].split(".")[0] }));
      });
    }
    draw();
    return function () { playing = false; cancelAnimationFrame(raf); };
  }

  // ---------------------------------------------------------------- widget 3: GATT explorer (heart-rate example)
  var BPM = [72, 75, 78, 76, 74, 73];
  var PUSH_DUR = 800, PUSH_GAP = 1400;

  function gattWidget(el, ctx) {
    var r = root(el);
    var open = { srv: true, hrs: true, c1: false, c2: false, d1: false };
    var playing = !ctx.reducedMotion, raf = 0, last = 0, t = 0, n = 0, k = -1;
    var log = [], readMsg = "";

    r.appendChild(h("p", { class: "t15-lab", text: "1. A szerver attribútumai – koppints egy elemre a kinyitáshoz:" }));
    var tree = h("div");
    r.appendChild(tree);

    r.appendChild(h("p", { class: "t15-lab", text: "2. A kliens műveletei:" }));
    var bReadBsl = btn("Olvasás: BSL (0x002C)", function () { touch(ctx); readMsg = "ok"; drawClient(); });
    var bReadHrm = btn("Olvasás: HRM (0x0027)", function () { touch(ctx); readMsg = "no"; drawClient(); });
    r.appendChild(h("div", { class: "t15-row" }, [bReadBsl, bReadHrm]));

    var svg = sv("svg", { viewBox: "0 0 340 110", role: "img", "aria-label": "GATT szerver és kliens közötti értesítés" });
    var gS = sv("g", { class: "t15-node" }, [sv("rect", { x: 6, y: 20, width: 118, height: 70, rx: 12 }), txt(65, 50, "GATT szerver", "t15-b"), txt(65, 72, "pulzusmérő", "t15-sm")]);
    var gC = sv("g", { class: "t15-node" }, [sv("rect", { x: 216, y: 20, width: 118, height: 70, rx: 12 }), txt(275, 50, "GATT kliens", "t15-b"), txt(275, 72, "", "t15-sm")]);
    var cVal = gC.lastChild;
    var pline = sv("line", { x1: 124, y1: 55, x2: 216, y2: 55, class: "t15-ln" });
    var pdot = sv("circle", { r: 9, cy: 55, cx: 130, style: "fill:var(--sig3);display:none" });
    var plab = txt(170, 104, "", "t15-sm");
    addKids(svg, [pline, gS, gC, pdot, plab]);
    r.appendChild(svg);

    var bPlay = btn("", function () {
      touch(ctx); playing = !playing; last = 0;
      cancelAnimationFrame(raf); raf = 0; if (playing && !ctx.reducedMotion) raf = requestAnimationFrame(frame);
      drawClient();
    });
    var bStep = btn("Lépés: egy értesítés", function () { touch(ctx); push(); drawClient(); });
    var bReset = btn("↺ Alaphelyzet", function () {
      touch(ctx); cancelAnimationFrame(raf); raf = 0; playing = !ctx.reducedMotion; n = 0; k = -1; t = 0; last = 0;
      log = []; readMsg = ""; drawAll();
      if (playing) raf = requestAnimationFrame(frame);
    });
    r.appendChild(h("div", { class: "t15-row" }, [bPlay, bStep, bReset]));
    var out = h("div", { class: "t15-box", "aria-live": "polite" });
    r.appendChild(out);
    r.appendChild(h("p", { class: "t15-note", text: "A bpm-számok szemléltető példaértékek." }));

    function push() {
      var v = BPM[n % BPM.length]; n++;
      log.unshift(v + " bpm"); if (log.length > 5) log.pop();
      k = ctx.reducedMotion || !playing ? 1 : 0;
    }
    function frame(ts) {
      if (!playing) return;
      if (!last) last = ts;
      t += ts - last; last = ts;
      if (k < 0 || k >= 1) {
        if (t >= PUSH_GAP) { t = 0; push(); k = 0; }
      } else {
        k = Math.min(1, t / PUSH_DUR);
      }
      drawSvg();
      raf = requestAnimationFrame(frame);
    }
    function attr(hd, uuid, perm, val, note) {
      return h("div", { class: "t15-attr" }, [
        "Handle ", h("b", { text: hd }), " · UUID: ", h("b", { text: uuid }), " · Jogosultság: ", h("b", { text: perm }), " · Érték: ", h("b", { text: val }),
        note ? h("div", { class: "t15-note", text: note }) : null]);
    }
    function node(key, label, kids) {
      var li = h("li");
      li.appendChild(btn((open[key] ? "▾ " : "▸ ") + label, function () { touch(ctx); open[key] = !open[key]; drawTree(); }));
      li.lastChild.setAttribute("aria-expanded", open[key] ? "true" : "false");
      if (open[key]) kids.forEach(function (c) { li.appendChild(c); });
      return li;
    }
    function ul(items, top) { var u = h("ul", { class: "t15-tree" + (top ? " t15-top" : "") }); items.forEach(function (i) { u.appendChild(i); }); return u; }
    function drawTree() {
      clear(tree);
      var d1 = node("d1", "Descriptor: CCCD", [
        attr("0x0028", "CCCD", "READ/WRITE", "0x0001",
          "Írható-olvasható leíró az 1. karakterisztikához; értéke a példában 0x0001.")]);
      var c1 = node("c1", "Characteristic: HRM (pulzusszám)", [
        attr("0x0024", "CHAR", "READ", "NOT|0x0027|HRM", "Deklaráció: tulajdonság NOT (notify) | az érték handle-je | az érték típusa."),
        attr("0x0027", "HRM", "NONE", "bpm", "Az érték maga: közvetlenül nem olvasható, csak értesítéssel jut el a klienshez: csak értesítés (Notify Only)."),
        ul([d1])]);
      var c2 = node("c2", "Characteristic: BSL", [
        attr("0x002A", "CHAR", "READ", "RD|0x002C|BSL", "Deklaráció: tulajdonság RD (read) | az érték handle-je | az érték típusa."),
        attr("0x002C", "BSL", "READ", "finger", "Az érték maga: a kliens olvashatja.")]);
      var hrs = node("hrs", "Service: Heart Rate Service (HRS)", [attr("0x0021", "SERVICE", "READ", "HRS"), ul([c1, c2])]);
      tree.appendChild(ul([node("srv", "GATT szerver", [ul([hrs])])], true));
    }
    function drawSvg() {
      gS.setAttribute("class", "t15-node t15-on");
      pline.setAttribute("class", "t15-ln t15-on");
      cVal.textContent = log.length ? "utolsó: " + log[0] : "nincs adat";
      if (k >= 0 && k < 1) {
        pdot.style.display = ""; pdot.setAttribute("cx", String(130 + 80 * k));
        plab.textContent = "→ értesítés (notification): " + (log[0] || "");
      } else if (k >= 1) {
        pdot.style.display = ""; pdot.setAttribute("cx", "210");
        plab.textContent = "→ értesítés (notification): " + (log[0] || "");
      } else { pdot.style.display = "none"; plab.textContent = "várakozás a következő értékre"; }
    }
    function drawClient() {
      bPlay.textContent = playing ? "⏸ Szünet" : "▶ Folytatás";
      bPlay.disabled = !!ctx.reducedMotion;
            clear(out);
      var m = {
        "": "Próbáld ki: olvasd ki a két értéket, és figyeld, hogyan érkeznek a HRM értékei értesítésként a szerverről a kliensnek.",
        ok: "BSL olvasása sikeres: érték = finger (jogosultság: READ).",
        no: "A HRM jogosultsága NONE: az érték csak értesítéssel érhető el (csak értesítés, Notify Only)."
      }[readMsg];
      out.appendChild(h("p", { class: readMsg === "ok" ? "t15-ok" : (readMsg === "no" ? "t15-no" : null), text: m }));
      if (log.length) {
        out.appendChild(h("p", { text: "Kliensnél megérkezett értesítések (legújabb elöl):" }));
        out.appendChild(h("ol", { class: "t15-log" }, log.map(function (x) { return h("li", { text: x }); })));
      }
      drawSvg();
    }
    function drawAll() { drawTree(); drawClient(); }
    drawAll();
    if (playing) raf = requestAnimationFrame(frame);
    return function () { playing = false; cancelAnimationFrame(raf); };
  }

  // ---------------------------------------------------------------- module
  // ---------------------------------------------------------------- "Rajz" tab, see docs/topic-module-spec.md
  function drawings(D) {
    var N = D.node;
    function S(list) { return list.map(function (q) { return { id: q[0], t: q[3] || q[0], x: q[1], y: q[2], r: 0 }; }); }
    function W(list) { return list.map(function (e, i) { return { id: "w" + i, a: e[0] + ".*", b: e[1] + ".*" }; }); }
    function box(id, s) { var n = N(id, s, 80); return Object.assign({}, n, { mag: [[0, 0, "row", "y"]], term: [], node: false }); }

    // ---- 1. protocol stack, graded by rows
    var ROWS = [["phy"], ["ll"], ["l2"], ["smp", "att"], ["gap", "gatt"]], NAME = { phy: "LE PHY", ll: "Link Layer", l2: "L2CAP", smp: "SMP", att: "ATT", gap: "GAP", gatt: "GATT" };
    var WHY = { phy: "A fizikai réteg van legalul.", ll: "A Link Layer közvetlenül a rádió fölött van.", l2: "Az L2CAP a Link Layer fölött, az SMP és az ATT alatt van.", smp: "Az SMP az L2CAP-re épül, az ATT mellett.", att: "Az ATT az L2CAP-re épül, az SMP mellett.", gap: "A GAP a verem tetején van, a GATT mellett.", gatt: "A GATT a verem tetején van, a GAP mellett." };
    var stack = {
      id: "protokollverem", title: "BLE protokollverem",
      notes: [["Melyik kettő profil?", "p0 p1"], ["Melyik réteg szigorúan valós idejű?", "r0 r1"]], w: 340, h: 370,
      task: "Építsd fel a BLE protokollvermét alulról fölfelé! Amelyik két elem egy szinten van, az egymás mellé kerüljön. Írd az alsó három réteg mellé a feladatát!",
      parts: Object.keys(NAME).map(function (k) { return box(k, NAME[k]); }).concat([box("ip", "IP"), box("tcp", "TCP"), box("mq", "MQTT"),
        D.label("t1", "rádió, 2,4 GHz"), D.label("t2", "hirdetés, keresés"), D.label("t3", "multiplexelés"), D.label("t4", "útvonalválasztás"), D.label("p0", "profil: GAP, GATT"), D.label("p1", "profil: ATT, SMP"), D.label("r0", "Link Layer: szigorúan valós idejű"), D.label("r1", "L2CAP: szigorúan valós idejű")]),
      check: function (b) {
        b.foreign({ ip: "A BLE maga nem beszél IP-t, ezért kell átjáró.", tcp: "A BLE-veremben nincs TCP.", mq: "Az MQTT TCP fölött fut, nem a BLE-veremben.", t4: "Ez nem az alsó három réteg dolga." });
        var p = {}, all = []; ROWS.forEach(function (r) { r.forEach(function (k) { p[k] = b.one(k, "Hiányzik a verem egyik eleme."); if (p[k]) all.push(p[k]); }); });
        var rows = []; all.slice().sort(function (x, y) { return y.y - x.y; }).forEach(function (q) { var r = rows[rows.length - 1]; if (r && r[0].y - q.y < 26) r.push(q); else rows.push([q]); });
        var pos = {}; rows.forEach(function (r, i) { r.forEach(function (q) { pos[q.t] = i; }); });
        function level(k) { return ROWS.findIndex(function (r) { return r.indexOf(k) >= 0; }); }
        function clash(q, m) { var d = level(m.t) - level(q.t), e = pos[m.t] - pos[q.t]; return d < 0 ? e >= 0 : d > 0 ? e <= 0 : e !== 0; }
        // report the element that breaks most relations first; the others may be right once it is moved
        var left = all.slice(); for (;;) {
          var worst = null, most = 0;
          left.forEach(function (q) { var n = left.filter(function (m) { return m !== q && clash(q, m); }).length; if (n > most) { most = n; worst = q; } });
          if (!worst) break; b.issue("order", WHY[worst.t], worst); left.splice(left.indexOf(worst), 1);
        }
        if (left.length === all.length && p.gatt && p.att && p.smp && Math.abs(p.gatt.x - p.att.x) > Math.abs(p.gatt.x - p.smp.x)) b.issue("place", "A GATT az ATT-re épül, ezért fölé kerül.", p.gatt);
        b.tags([["t1", "phy", "A rádiójelért a fizikai réteg felel."], ["t2", "ll", "A hirdetést, a keresést és a kapcsolatot a Link Layer végzi."], ["t3", "l2", "Több protokoll közös csomagokba terelése (és a darabolás) az L2CAP dolga."]], "Hiányzik az egyik alsó réteg feladata.");
        b.choice("p0", { p1: "Az ATT és az SMP protokoll, vagyis vízszintes réteg." }, "Hiányzik, melyik kettő profil.");
        b.choice("r0", { r1: "Az egyetlen szigorúan valós idejű réteg a Link Layer." }, "Hiányzik, melyik réteg szigorúan valós idejű.");
      },
      solution: { p: S([["phy", 95, 260], ["ll", 95, 205], ["l2", 95, 150], ["smp", 50, 95], ["att", 140, 95], ["gap", 50, 40], ["gatt", 140, 40], ["a", 255, 260, "t1"], ["b", 255, 205, "t2"], ["c", 255, 150, "t3"], ["d", 255, 40, "p0"], ["e", 170, 330, "r0"]]), w: [] },
      say: ["Alulról: LE PHY, Link Layer, L2CAP, SMP és ATT, legfelül GAP és GATT.", "A Link Layer hirdet, keres és tartja a kapcsolatot; az L2CAP multiplexel és darabol.", "Az SMP titkosít és azonosít, az ATT attribútumokat kezel kliens–szerver alapon.", "Protokoll: vízszintes réteg. Profil: függőleges szelet, a protokollok használatának módja."]
    };

    // ---- 2. from advertising to connection
    var conn = {
      id: "kapcsolodas", title: "Hirdetéstől a kapcsolatig",
      notes: [["Hogyan viszonyul a slave a kliens–szerver szerepekhez?", "k0 k1"], ["Mit tud a broadcast?", "b0 b1"]], w: 340, h: 370, wires: true, flow: true,
      task: "Egy karóra-érzékelő hirdet, egy telefon keres. Rajzold fel nyilakkal az üzeneteiket, és azt, milyen Link Layer-szerepbe kerülnek a kapcsolat létrejötte után! Nevezd meg az üzeneteket és a két GAP-szerepet!",
      parts: [N("adv", ["érzékelő:", "advertiser"], 100), N("scn", ["telefon:", "scanner"], 100), N("sl", "slave", 60), N("ma", "master", 80), N("br", "broker", 80), N("gw", "átjáró", 80),
        D.label("m1", "hirdetés"), D.label("m2", "csatlakozási kérés"), D.label("m3", "START"), D.label("g1", "peripheral"), D.label("g2", "central"), D.label("g3", "observer"), D.label("k0", "slave is lehet kliens vagy szerver"), D.label("k1", "a slave mindig szerver"), D.label("b0", "broadcast: legfeljebb 31 bájt, válasz nélkül"), D.label("b1", "broadcast: a vevő nyugtázza")],
      check: function (b) {
        b.foreign({ br: "Broker az MQTT-ben van.", gw: "Az átjáró nem szereplője a kapcsolatfelépítésnek.", m3: "START az UART-ban és az I²C-ben van.", g3: "Az observer csak a broadcast üzeneteket figyeli, nem kapcsolódik." });
        var a = b.one("adv", "Hiányzik, aki elérhetővé teszi magát."), s = b.one("scn", "Hiányzik, aki eszközt keres."), l = b.one("sl", "Hiányzik az egyik szerep a kapcsolat után."), m = b.one("ma", "Hiányzik az egyik szerep a kapcsolat után.");
        b.flow([[a, s, "A hirdető eszköz küldi a hirdetési csomagokat."], [s, a, "A kapcsolatot a kereső kezdeményezi."], [a, l, "Aki a kérést elfogadja, abból slave lesz."], [s, m, "Aki a kapcsolatot kezdeményezi, abból master lesz."]]);
        b.wireTags([["m1", a, s, "A hirdetés az érzékelőtől megy a telefon felé."], ["m2", s, a, "A csatlakozási kérés a telefontól megy az érzékelő felé."]], "Hiányzik egy üzenet neve.");
        var f = [a, s, l, m].filter(Boolean); [["g1", [a, l], "A peripheral hirdet, és várja a csatlakozási kérést."], ["g2", [s, m], "A central figyeli a hirdetéseket, és kezdeményezi a kapcsolatot."]].forEach(function (x) { var t = b.one(x[0], "Hiányzik egy GAP-szerep."); if (t && f.length === 4 && !b.at(t, x[1], f)) b.issue("label", x[2], t); });
        b.choice("k0", { k1: "A kapcsolati és az attribútumszintű szerepek függetlenek egymástól." }, "Hiányzik, hogyan viszonyul a slave a kliens–szerver szerepekhez.");
        b.choice("b0", { b1: "A broadcaster nem tudja, veszi-e valaki: nincs visszajelzés." }, "Hiányzik, mit tud a broadcast.");
      },
      solution: { p: S([["adv", 70, 80], ["scn", 270, 80], ["sl", 70, 210], ["ma", 270, 210], ["l1", 170, 102, "m1"], ["l2", 170, 22, "m2"], ["l3", 70, 245, "g1"], ["l4", 270, 245, "g2"], ["l5", 170, 290, "k0"], ["l6", 170, 330, "b0"]]), w: W([["adv", "scn"], ["scn", "adv"], ["adv", "sl"], ["scn", "ma"]]) },
      say: ["A hirdető (advertiser) elérhetővé teszi magát, a kereső (scanner) figyel, és ő kezdeményez.", "Kapcsolat után a kezdeményező a master, az elfogadó a slave.", "GAP-szerepek: central és peripheral, kapcsolat nélkül broadcaster és observer.", "A kliens–szerver szerep ettől független: általában az érzékelő a szerver, nála vannak az adatok."]
    };

    // ---- 3. GATT hierarchy as nested frames
    var FR = { fx: [320, 240], fl: [280, 180], fm: [240, 120] };
    function frame(id) { var w = FR[id][0], h = FR[id][1]; function draw() { return '<rect x="' + (1 - w / 2) + '" y="' + (1 - h / 2) + '" width="' + (w - 2) + '" height="' + (h - 2) + '" rx="10" style="fill:var(--sig1);fill-opacity:.06;stroke:var(--text);stroke-width:2"/>'; } return { id: id, name: "keret", g: "part", w: w, h: h, big: true, vw: 100, icon: ["-165 -125 330 250", draw()], rots: [0], back: true, draw: draw }; }
    function chip(id, s, w) { var n = N(id, s, w); return Object.assign({}, n, { term: [], node: false }); }
    var gatt = {
      id: "gatt", title: "GATT-hierarchia",
      names: {"fx": "a legnagyobb keret", "fl": "közepes keret", "fm": "a legkisebb keret"},
      notes: [["Ki kezdeményezi az olvasást?", "o0 o1"], ["Mi azonosít egy attribútumot?", "u0 u1"]], w: 340, h: 370,
      task: "Rajzold fel egymásba ágyazott keretekkel, hogyan tárolja egy pulzusmérő a mért értéket a GATT szerint! Nevezd meg a kereteket! Tedd a legbelsőbe a három elemét!",
      parts: [frame("fx"), frame("fl"), frame("fm"), chip("dek", "deklaráció", 90), chip("ert", "mért érték", 90), chip("cccd", "leíró (CCCD)", 100), chip("top", "topic", 60), chip("reg", "keretszám", 80),
        D.label("n1", "szerver"), D.label("n2", "service"), D.label("n3", "characteristic"), D.label("n4", "kliens"), D.label("o0", "olvasást a kliens kezdeményez"), D.label("o1", "olvasást a szerver kezdeményez"), D.label("u0", "handle: egyedi, UUID: a típus"), D.label("u1", "UUID: egyedi, handle: a típus")],
      check: function (b) {
        b.foreign({ top: "Topic az MQTT-ben van.", reg: "Ilyen elem nincs a characteristicben.", n4: "Az adatok a szerveren vannak, a kliens kívülről éri el őket." });
        var f = {}, ids = ["fm", "fl", "fx"]; ids.forEach(function (k) { f[k] = b.one(k, "Hiányzik egy keret: három szint van egymásban."); });
        function within(p, q, m) { return p.x - p.w / 2 >= q.x - q.w / 2 - m && p.x + p.w / 2 <= q.x + q.w / 2 + m && p.y - p.h / 2 >= q.y - q.h / 2 - m && p.y + p.h / 2 <= q.y + q.h / 2 + m; }
        var ok = f.fm && f.fl && f.fx; [["fm", "fl"], ["fl", "fx"]].forEach(function (x) { if (f[x[0]] && f[x[1]] && !within(f[x[0]], f[x[1]], 3)) { ok = false; b.issue("place", "A kisebb keret teljes egészében a nagyobban legyen.", f[x[0]]); } });
        function home(p) { return ids.filter(function (k) { return f[k] && Math.abs(p.x - f[k].x) <= f[k].w / 2 && Math.abs(p.y - f[k].y) <= f[k].h / 2; })[0]; }
        [["n1", "fx", "Kívül a szerver van: ő tárolja az attribútumokat."], ["n2", "fl", "A service összetartozó characteristiceket fog össze, a szerveren belül."], ["n3", "fm", "A legbelső keret a characteristic: metaadat és érték."]].forEach(function (x) { var l = b.one(x[0], "Hiányzik egy keret neve."); if (l && ok && home(l) !== x[1]) b.issue("label", x[2], l); });
        [["dek", "Hiányzik a characteristic metaadata."], ["ert", "Hiányzik maga az adat."], ["cccd", "Hiányzik, amivel az értesítés bekapcsolható."]].forEach(function (x) { var p = b.one(x[0], x[1]); if (p && ok && home(p) !== "fm") b.issue("place", "Ez az elem a characteristic része: " + p.def.name + ".", p); });
        b.choice("o0", { o1: "A szerver a kérésre válaszol; magától csak értesítést küld." }, "Hiányzik, ki kezdeményezi az olvasást.");
        b.choice("u0", { u1: "Az UUID a típust adja meg, és többször is előfordulhat; a handle az egyedi azonosító." }, "Hiányzik, mi azonosít egy attribútumot.");
      },
      solution: { p: S([["a", 170, 135, "fx"], ["b", 170, 150, "fl"], ["c", 170, 165, "fm"], ["n1", 60, 30], ["n2", 80, 82], ["n3", 120, 118], ["d", 110, 153, "dek"], ["e", 220, 153, "ert"], ["g", 170, 200, "cccd"], ["l1", 170, 300, "o0"], ["l2", 170, 340, "u0"]]), w: [] },
      say: ["Szerver, azon belül service, abban characteristic: ez a sorrend.", "A characteristic metaadatból (deklaráció) és értékből áll, és lehet benne descriptor.", "A pulzusmérőnél az érték nem olvasható: csak értesítés (notify) viszi el, ezt a CCCD leíró kapcsolja.", "Az attribútum a legkisebb címezhető egység: handle, típus (UUID), jogosultság, érték."]
    };
    return [stack, conn, gatt];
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
    function phone(x, y, on, t) { return K.R(x - 24, y - 42, 48, 84, on ? K.HI : K.ON, "var(--surface)", 9, 3) + K.R(x - 18, y - 34, 36, 62, "var(--border)", "var(--bg)", 3, 1.2) + (t ? T(x, y + 2, t, K.fc(K.HI)) : ""); }
    function strap(x, y, on, s) { var b = on ? 1 + 0.12 * Math.max(0, Math.sin(s * 7)) : 1; return L([[x - 44, y - 6], [x - 22, y], [x + 22, y], [x + 44, y - 6]], K.OFF, 7) + K.R(x - 24, y - 18, 48, 36, K.ON, "var(--surface)", 10, 3) + '<path transform="translate(' + x + " " + (y - 3) + ") scale(" + K.f1(b * 10) / 10 + ')" d="M0 0 c-4 -9 -16 -5 -10 4 l10 11 l10 -11 c6 -9 -6 -13 -10 -4 z" style="fill:var(--bad)"/>'; }
    var LY = [["GATT / ATT", "var(--sig1)"], ["L2CAP", "var(--sig3)"], ["Link Layer", "var(--sig2)"], ["LE PHY", "var(--good)"]];
    return {
      stack: { h: 262, secs: 15, still: 0.3, label: "A mért érték útja: a pántban lefelé minden réteg becsomagolja, rádión átmegy, a telefonban felfelé minden réteg kicsomagolja.",
        steps: [[0, "A pánt alkalmazása átadja a számot: 72."], [0.1, "Lefelé minden réteg hozzáteszi a maga borítékját: cím, darabolás, időzítés."], [0.42, "A fizikai réteg rádióhullámmá alakítja, és átrepül a levegőn."], [0.56, "A telefonban felfelé mindegyik réteg leveszi a sajátját. Felül megint csak annyi marad: 72."]],
        draw: function (u, s) {
          var o = T(78, 18, "pulzuspánt", K.B) + T(262, 18, "telefon", K.B), Y = [66, 112, 158, 204], i, cl = K.clamp, d = cl((u - 0.08) / 0.32, 0, 1) * 4, up = cl((u - 0.56) / 0.32, 0, 1) * 4, air = cl((u - 0.42) / 0.14, 0, 1), x, y, w;
          for (i = 0; i < 4; i++) { var a1 = u < 0.42 && Math.round(d - 0.4) === i && u > 0.08, a2 = u > 0.56 && Math.round(3.6 - up) === i; [[78, a1], [262, a2]].forEach(function (c) { o += K.R(c[0] - 62, Y[i] - 17, 124, 36, c[1] ? LY[i][1] : K.OFF, c[1] ? "var(--soft)" : "var(--surface)", 6, c[1] ? 3 : 1.8) + T(c[0] + (c[0] < 170 ? -56 : 56), Y[i] + 6, LY[i][0], K.fc(LY[i][1]) + "font-size:12px;", c[0] < 170 ? "start" : "end"); }); }
          if (u < 0.42) { y = d <= 0 ? 38 : 38 + (d < 1 ? d * 28 : 28 + (d - 1) * 46); y = Math.min(y, 204); x = 114; w = Math.floor(d + 0.35); } else if (u < 0.56) { x = 114 + 112 * air; y = 204 + 5 * Math.sin(air * Math.PI); w = 4; } else { x = 226; y = 204 - (up < 3 ? up * 46 : 138 + (up - 3) * 28); w = 4 - Math.floor(up + 0.35); } w = cl(w, 0, 4);
          for (i = w - 1; i >= 0; i--) o += K.R(x - 13 - (i + 1) * 3.4, y - 9 - (i + 1) * 2.6, 26 + (i + 1) * 6.8, 18 + (i + 1) * 5.2, LY[i][1], "var(--bg)", 4, 2.2); o += K.R(x - 12, y - 8, 24, 16, K.ON, K.ON, 3, 1) + T(x, y + 5, "72", "font-weight:700;font-size:13px;fill:var(--bg);");
          if (u > 0.42 && u < 0.56) o += [0, 1, 2].map(function (k) { var q = ((s * 1.2 + k / 3) % 1); return '<path d="M' + K.f1(146 + q * 46) + ' 192 q8 12 0 24" style="fill:none;stroke:var(--good);stroke-width:2.5;opacity:' + K.f1(1 - q) + '"/>'; }).join("");
          return o + T(170, 254, u < 0.08 ? "az adat" : u < 0.42 ? "becsomagolás" : u < 0.56 ? "rádió, 2,4 GHz" : u < 0.88 ? "kicsomagolás" : "megérkezett: 72", K.fc(u >= 0.88 ? K.HI : K.ON));
        } },
      adv: { h: 236, secs: 14, still: 0.3, label: "Hirdetés és kapcsolódás: a pulzusmérő időnként hirdet, a telefon meghallja, kapcsolatot kér, és onnantól adatot kap.",
        steps: [[0, "A pánt pár tizedmásodpercenként kikiáltja: „Itt vagyok!” Közben alszik. Nem tudja, hallja-e valaki."], [0.3, "A telefon keresni kezd, és meghallja. Kiírja a nevét."], [0.5, "Rákoppintasz: a telefon kapcsolatot kér, a pánt elfogadja."], [0.68, "Kész a kapcsolat. A pánt többé nem hirdet, csak a telefonnak beszél."]],
        draw: function (u, s) {
          var con = u > 0.66, o = strap(74, 104, con, s) + phone(272, 104, u > 0.3, con ? "♥ 72" : u > 0.42 ? "pánt" : u > 0.3 ? "?" : "") + T(74, 146, con ? "slave" : "hirdető", K.B) + T(272, 168, con ? "master" : u > 0.3 ? "kereső" : "", K.B), k;
          if (u < 0.56) { var f = (s / 1.4) % 1; if (f < 0.55) { for (k = 0; k < 3; k++) { var r = 34 + f * 190 - k * 14; if (r > 32) o += '<path d="M' + K.f1(74 + r * 0.92) + " " + K.f1(100 - r * 0.38) + " a" + K.f1(r) + " " + K.f1(r) + " 0 0 1 0 " + K.f1(r * 0.76) + '" style="fill:none;stroke:var(--good);stroke-width:2.5;opacity:' + K.f1(1 - f * 1.3) + '"/>'; } o += T(74, 70, "„Itt vagyok!”", K.fc(K.HI)); } else o += T(74, 70, "alszik", K.MUT); }
          if (u > 0.5 && !con) { var q = K.clamp((u - 0.51) / 0.07, 0, 1), z = K.clamp((u - 0.585) / 0.07, 0, 1); if (q < 1) o += K.R(236 - 118 * q - 34, 92, 68, 24, K.ELE, K.ELE, 5, 1) + T(236 - 118 * q, 109, "kérem", "font-weight:700;fill:var(--bg);"); else o += K.R(120 + 100 * z - 26, 92, 60, 24, K.HI, K.HI, 5, 1) + T(124 + 100 * z, 109, "rendben", "font-weight:700;font-size:13px;fill:var(--bg);"); }
          if (con) o += L([[122, 104], [244, 104]], K.HI, 3) + K.FLOW([[122, 104], [244, 104]], s, { col: K.BAD, gap: 30, v: 60 });
          return o + T(170, 216, con ? "kapcsolat: kétirányú, titkosítható" : u < 0.5 ? "hirdetés: egyirányú, nincs visszajelzés" : "kapcsolódás", K.fc(con ? K.HI : K.ON));
        } },
      notify: { h: 252, secs: 14, still: 0.7, label: "Olvasás és értesítés összehasonlítása: olvasásnál minden értékhez kérdés kell, értesítésnél a szerver magától küldi.",
        steps: [[0, "Fent a telefon minden egyes értékért kérdez, a pánt válaszol. Két üzenet egyetlen számért."], [0.34, "Lent a telefon egyszer beír a CCCD leíróba: „szólj, ha változik”."], [0.5, "Onnantól a pánt magától küldi az új értéket. Fent közben tovább megy a kérdezgetés."]],
        draw: function (u, s) {
          var o = "", V = [71, 72, 74, 73, 75, 78, 76], i, C1 = 0, C2 = 0;
          [[62, "olvasás"], [174, "értesítés"]].forEach(function (r) { o += T(6, r[0] - 36, r[1], K.B, "start") + K.R(8, r[0] - 20, 30, 46, K.ON, "var(--surface)", 5) + K.R(302, r[0] - 14, 32, 32, K.BAD, "var(--surface)", 8) + L([[44, r[0] + 2], [296, r[0] + 2]], "var(--border)", 2); });
          o += T(23, 108, "kliens", K.MUT + "font-size:12px;") + T(318, 100, "szerver", K.MUT + "font-size:12px;");
          function msg(q, dir, y, txt, c) { var x = dir > 0 ? 70 + 200 * q : 270 - 200 * q; return K.R(x - 20, y - 9, 40, 22, c, c, 5, 1) + T(x, y + 7, txt, "font-weight:700;font-size:13px;fill:var(--bg);"); }
          var P = 1 / 7; i = Math.floor(u / P); var f = (u - i * P) / P; o += f < 0.45 ? msg(f / 0.45, 1, 62, "?", K.ELE) : f < 0.95 ? msg((f - 0.45) / 0.5, -1, 62, V[i % 7], K.BAD) : ""; C1 = i * 2 + (f >= 0.45 ? 2 : 1);
          if (u > 0.34 && u < 0.5) o += msg((u - 0.34) / 0.16, 1, 174, "szólj", K.LO); if (u > 0.34) C2 = 1; if (u >= 0.5) { var j = Math.floor(u / P), g = (u - j * P) / P; if (g > 0.45 && g < 0.95) o += msg((g - 0.45) / 0.5, -1, 174, V[j % 7], K.BAD); for (var h = 3; h <= j; h++) if (h < j || g > 0.45) C2++; }
          return o + T(170, 108, C1 + " üzenet", K.fc(K.BAD)) + T(170, 220, C2 + " üzenet", K.fc(K.HI)) + T(170, 244, "kevesebb rádiózás = hosszabb élet az elemnek", K.MUT);
        } }
    };
  })(Loop.kit) : {};

  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["15"] = {
    id: "15",
    drawings: drawings,
    loops: LOOPS,
    sections: [
      // ============================== ALAP
      {
        id: "alap-mire-valo", level: "alap", src: "BLE: 2–3; 02a: 41; 01: 21; ZH: 10, 13",
        title: "A pulzusmérő, amelyik két évig bírja",
        html:
          STORY(`<p>Futni indulsz. A mellkasodon egy pánt méri a pulzusodat, és folyamatosan küldi a telefonodnak. A pántban egy gombelem van, és <strong>két évig</strong> bírja. A fülhallgatódat viszont, amely szintén Bluetooth, <strong>minden este</strong> töltened kell.</p><p>Mindkettő Bluetooth. Hogyan lehet ekkora a különbség?</p>`) +
          `<h3>Két testvér, két természet</h3><p>A fülhallgató klasszikus Bluetooth: folyton beszél. A pánt BLE: egész nap alszik, másodpercenként egyszer felébred, mond egy számot, és visszaalszik.</p>` +
          "<p>A <strong>Bluetooth</strong> vezeték nélküli kommunikációs technológia. Az első változat (1.0) 1999-ben jelent meg, kb. 0,7 Mbps sebességgel és kb. 10 m hatótávval; a későbbi verziók gyorsabbak lettek és messzebbre értek. A hatótáv–sebesség ábrán a Bluetooth 5 a WPAN / WHAN / WFAN csoportba esik (kb. 100 m, 1–2 Mbps).</p>" +
          "<p>A <strong>Bluetooth 4.0</strong> hozta be a <strong>Low Energy</strong>, azaz „alacsony energiás” változatot: ez a <strong>BLE</strong> (Bluetooth Low Energy). A neve szerint a kis energiafelhasználás a célja: egy Bluetooth 4 adó-vevő teljesítményigénye kb. 10 mW, ami még az energia-betakarítással (energy harvesting) elérhető tartományon belül van. Szabványos technológia, a 2,4 GHz-es sávban működik.</p>" +
          "<p>Az IoT-ban sok végeszköz (szenzor, beavatkozó) nem képes önmagában IP-alapú kommunikációra, mert ehhez nincs elég erőforrása (CPU, memória, energia). Ilyenkor egy <strong>átjáró (gateway)</strong> köti össze az IP-világot és az eszközök saját kommunikációját, például a Bluetooth-t vagy a BLE-t.</p>" +
          "<p>Fontos: a BLE <strong>nem</strong> a klasszikus Bluetooth „könnyített” változata (BLE ≠ Bluetooth Light). Saját, a klasszikustól eltérő protokollveremre épül.</p>" +
          THINK(`Miért nem jó a BLE egy hagyományos zenehallgató kapcsolathoz?`, `Mert a zene <strong>folyamatos</strong> adatfolyam, a BLE pedig rövid, ritka üzenetekre született. (A zenét is tudó LE Audio csak később, az 5.2-es verzióban jött.)`) +
          SAY(`A Bluetooth vezeték nélküli technológia a 2,4 gigahertzes sávban, a személyes hálózatok közé tartozik. A BLE, a Bluetooth Low Energy a 4.0-s verzióval jelent meg, célja a kis fogyasztás: egy adó-vevő kb. 10 milliwattot igényel. Nem könnyített Bluetooth, hanem saját protokollverme van.`),
        keyPoints: [
          "Bluetooth: vezeték nélküli technológia; a hatótáv–sebesség ábrán a WPAN / WHAN / WFAN csoportba esik.",
          "A BLE célja a kis fogyasztás: egy Bluetooth 4 adó-vevő kb. 10 mW-ot igényel.",
          "A BLE (Bluetooth Low Energy) a Bluetooth 4.0-val jelent meg, 2,4 GHz-en működik.",
          "BLE ≠ Bluetooth Light: saját protokollverme van.",
          "Ha a végeszköz nem tud IP-n kommunikálni, átjáró (gateway) kapcsolja a rendszerhez."
        ]
      },
      {
        id: "alap-harom-fajta", level: "alap", src: "BLE: 3; ZH: 13",
        title: "Aki az egyiket beszéli, aki a másikat, és aki mindkettőt",
        html:
          STORY(`A telefonod beszél a fülhallgatóval is, meg a pánttal is. A pánt és a fülhallgató viszont <strong>nem érti egymást</strong>. A telefon a tolmács: ő mindkét nyelvet tudja.`) +
          `<h3>Három fajta eszköz</h3>` +
          "<p>Háromféle Bluetooth-eszközt különböztetünk meg aszerint, hogy melyik protokollverem fut rajtuk:</p>" +
          "<table><thead><tr><th>Név</th><th>Más néven</th><th>A verem rétegei alulról felfelé</th></tr></thead><tbody>" +
          "<tr><td>Bluetooth (klasszikus)</td><td>BR/EDR</td><td>BR/EDR PHY → Link Manager → L2CAP → RFCOMM → SPP</td></tr>" +
          "<tr><td>Bluetooth Smart Ready</td><td>kettős mód (dual mode), BR/EDR/LE</td><td>BR/EDR + LE PHY → Link Manager és Link Layer → L2CAP → RFCOMM, illetve SMP és ATT → SPP, illetve GAP és GATT</td></tr>" +
          "<tr><td>Bluetooth Smart</td><td>egyszeres mód (single mode), BLE</td><td>LE PHY → Link Layer → L2CAP → SMP és ATT → GAP és GATT</td></tr>" +
          "</tbody></table>" +
          "<p>A <strong>Smart Ready</strong> eszköz verme tehát mindkét ágat tartalmazza: a klasszikus és az alacsony energiás részt is. A <strong>Smart</strong> (BLE) eszköz csak a LE ágat. Egyetlen közös elem az <strong>L2CAP</strong> réteg mindhárom veremben.</p>" +
          THINK(`A pánt, a fülhallgató és a telefon közül melyik a Smart, a Smart Ready és a klasszikus?`, `A pánt <strong>Smart</strong> (csak BLE), a telefon <strong>Smart Ready</strong> (mindkettő), a hagyományos fülhallgató <strong>klasszikus</strong> (BR/EDR).`) +
          SAY(`Háromféle Bluetooth-eszköz van. A klasszikus, más néven BR/EDR. A Smart Ready, vagyis kettős módú, amelyben a klasszikus és az alacsony energiás ág is megvan. És a Smart, az egyszeres módú, ez maga a BLE. Mindhárom veremben megvan az L2CAP réteg.`),
        keyPoints: [
          "Klasszikus Bluetooth = BR/EDR.",
          "Smart Ready = kettős mód (dual mode): klasszikus és LE ág együtt.",
          "Smart = egyszeres mód (single mode) = BLE.",
          "Mindhárom veremben megvan az L2CAP."
        ]
      },
      {
        id: "alap-hirdet-kapcsolodik", level: "alap", src: "BLE: 5, 11, 14, 17",
        title: "„Itt vagyok, friss alma!”",
        html:
          STORY(`Felcsatolod a pántot, megnyitod az appot, és a telefon pár másodperc múlva kiírja: „Pulzusmérő megtalálva”. Honnan tudta? <strong>Ki szólított meg kit?</strong>`) +
          `<h3>A piaci árus</h3>` +
          "<p><em>Hasonlat:</em> képzelj el egy piaci árust, aki időnként bekiabálja: „Itt vagyok, friss alma!”. Nem tudja, hallja-e valaki. Egy vevő sétál a piacon, figyeli a kiáltásokat, és ha érdekli valami, odamegy az árushoz, és beszélgetni kezd vele.</p>" +
          LOOP("adv", `Balra a pulzusmérő (hirdető), jobbra a telefon (kereső). A hirdetések ritkák, közben a rádió alszik.`) +
          "<p>A BLE-ben ugyanez történik:</p>" +
          "<ul>" +
          "<li>Egy eszköz (például egy szenzor) <strong>hirdetési (advertising) csomagokkal</strong> jelzi, hogy elérhető. Ez a <strong>hirdető (advertiser)</strong>.</li>" +
          "<li>Egy másik eszköz (például egy telefon) figyeli a hirdetési csomagokat. Ez a <strong>kereső (scanner)</strong>.</li>" +
          "<li>Ha a telefon kiválasztja az eszközt, <strong>kapcsolatot kezdeményez</strong>; a hirdető elfogadja a kérést, és kiépül a kapcsolat.</li>" +
          "<li>A kapcsolaton a telefon adatot kérhet a szenzortól: ő a <strong>kliens</strong>, a szenzor, amely tárolja az adatot és válaszol, a <strong>szerver</strong>.</li>" +
          "</ul>" +
          "<p>Létezik kapcsolat nélküli eset is: az eszköz csak kiküldi a hirdetést kevés (legfeljebb 31 byte) adattal, és bárki, aki figyel, leolvashatja – visszajelzés nélkül.</p>" +
          THINK(`Miért a pánt hirdet, és a telefon keres, nem fordítva?`, `Mert hirdetni <strong>olcsóbb</strong>: egy rövid kiáltás, aztán alvás. Keresni viszont folyamatosan hallgatózni kell, ez energiaigényes. A telefonnak nagyobb az akkumulátora.`) +
          SAY(`A hirdető eszköz advertising csomagokkal jelzi, hogy elérhető. A kereső figyeli ezeket, és ha kiválaszt egyet, kapcsolatot kezdeményez, a hirdető pedig elfogadja. A kapcsolatban a kliens adatot kér, a szerver tárolja az adatot és válaszol. Kapcsolat nélkül is lehet adatot küldeni, legfeljebb 31 bájtot.`),
        keyPoints: [
          "Hirdető (advertiser): advertising csomagokkal jelzi, hogy elérhető.",
          "Kereső (scanner): figyeli a hirdetési csomagokat.",
          "A kapcsolatot a kereső oldal kezdeményezi, a hirdető fogadja el.",
          "Kliens: adatot kér; szerver: tárolja az adatot és válaszol."
        ]
      },
      // ============================== HALADO
      {
        id: "halado-verziok", level: "halado", src: "BLE: 2; 02a: 41; ZH: 10",
        title: "Húsz év öt sorban",
        html:
          STORY(`Ne akard az egész táblázatot megjegyezni. Három pillanat elég: <strong>mikor lett gyorsabb, mikor lett takarékos, mikor ért messzebbre</strong>.`) +
          `<h3>A verziók</h3><p>2.0: gyorsabb (EDR). 4.0: takarékos (BLE). 5: messzebbre ér, és a BLE is megduplázza a sebességét.</p>` +
          "<table><thead><tr><th>Verzió (év)</th><th>Adatsebesség</th><th>Jellemző max. hatótáv</th><th>Főbb újdonságok</th></tr></thead><tbody>" +
          "<tr><td>1.0 (1999)</td><td>0,7 Mbps</td><td>~10 m</td><td>–</td></tr>" +
          "<tr><td>2.0 (2004)</td><td>1 Mbps alap; 3 Mbps EDR-rel</td><td>~30 m</td><td>Enhanced Data Rate (EDR); Secure Simple Pairing (2.1)</td></tr>" +
          "<tr><td>3.0 (2009)</td><td>3 Mbps EDR-rel (24 Mbps 802.11 HS kapcsolaton)</td><td>~30 m</td><td>High Speed (HS); L2CAP Enhanced Modes; Enhanced Power Control</td></tr>" +
          "<tr><td>4.0 (2013)</td><td>3 Mbps EDR-rel; 1 Mbps Low Energy</td><td>~60 m</td><td><strong>Low Energy (BLE)</strong>; Core Specification Addenda 1–4 (4.1); IoT-funkciók (4.2)</td></tr>" +
          "<tr><td>5 (2017)</td><td>3 Mbps EDR-rel; 2 Mbps Low Energy</td><td>~240 m</td><td>Slot Available Masking (SAM); LE Long Range; Core Specification Addenda 6 (5.1); LE Audio (5.2)</td></tr>" +
          "</tbody></table>" +
          "<p>Más IoT-rádiókkal összevetve a BLE jellemzői: 2,4 GHz-es sáv, 125 kbps – 2 Mbps adatsebesség, 100 m alatti hatótáv (az összevetés szerint), nem kell hozzá előfizetés, közvetlen TCP/IP (internet) támogatása nincs, topológiája pont-pont (P2P) vagy háló (mesh). A hatótáv–sebesség ábrán a Bluetooth 5 kb. 100 m-rel és kb. 1–2 Mbps-mal a WPAN / WHAN / WFAN csoportban szerepel.</p>" +
          "<p><em>Megjegyzés:</em> a két összevetés eltérő hatótávot ad: a verziótáblázat a Bluetooth 5-re ~240 m jellemző maximális hatótávot, az IoT-rádiók összevetése pedig < 100 m-t.</p>" +
          THINK(`A dobozon: „Bluetooth 3.0 HS”. Tud BLE-t?`, `<strong>Nem.</strong> A Low Energy csak a 4.0-val jött. A HS nagy sebességet jelent, kis fogyasztást nem.`) +
          SAY(`A 2.0-s verzió hozta az EDR-t, 3 megabittel. A 3.0-s a High Speedet. A 4.0-s a Low Energyt, 1 megabittel. Az 5-ös verzióban a BLE 2 megabites, és megjelent a Long Range. A BLE 2,4 gigahertzen működik, pont–pont vagy mesh topológiával, előfizetés és közvetlen TCP/IP nélkül.`),
        keyPoints: [
          "A Low Energy a 4.0-val jelent meg (1 Mbps LE), a Bluetooth 5-ben 2 Mbps LE.",
          "EDR: 2.0 (3 Mbps); HS: 3.0 (24 Mbps 802.11 kapcsolaton).",
          "Bluetooth 5: SAM, LE Long Range, ~240 m jellemző max. hatótáv (verziótábla); LE Audio az 5.2-ben.",
          "BLE (az IoT-összevetésben): 2,4 GHz, 125 kbps – 2 Mbps, < 100 m, P2P / mesh, előfizetés és TCP/IP nélkül."
        ]
      },
      {
        id: "halado-protokollverem", level: "halado", src: "BLE: 3–9",
        title: "Egy szám útja lefelé és felfelé: a verem",
        html:
          STORY(`A pánt azt akarja mondani: „72”. Ez a szám nem ugrik át csak úgy a levegőn. <strong>Emeletről emeletre</strong> lefelé megy, mindenhol kap egy borítékot, átrepül, aztán odaát felfelé mindenhol levesznek róla egyet.`) +
          `<h3>A csomagolás</h3>` +
          LOOP("stack", `Egyszerűsítve: csak az adat útjába eső rétegek. A színes keretek az egyes rétegek „borítékai”.`) +
          "<p>A BLE (Bluetooth Smart) verem rétegei alulról felfelé:</p>" +
          "<ol>" +
          "<li><strong>LE PHY</strong> – fizikai réteg (Physical Layer): az analóg kommunikációért felel – az analóg jelek kódolása és dekódolása, a digitális jelek előállítása; 2,4 GHz-es ISM (Industrial, Scientific, and Medical) sáv.</li>" +
          "<li><strong>Link Layer</strong> – az egyetlen szigorúan valós idejű (hard real-time) réteg; feladata a hirdetés (advertising), a keresés (scanning), valamint a kapcsolatok létrehozása és fenntartása.</li>" +
          "<li><strong>L2CAP</strong> (Logical Link Control and Adaptation Protocol) – protokoll-multiplexelés (a felsőbb rétegek protokolljai → BLE csomagformátum), a csomagok szétbontása és összeillesztése.</li>" +
          "<li><strong>SMP</strong> (Security Manager) – kulcsalapú megoldás: kapcsolattitkosítás és a felek megbízható azonosítása. Mellette az <strong>ATT</strong> (Attribute Protocol): kliens–szerver protokoll attribútumok kezelésére; a szerver UUID-val azonosított attribútumokban tárolja az adatokat, a kliens írást és olvasást kezdeményezhet.</li>" +
          "<li><strong>GAP</strong> (Generic Access Profile) – meghatározza, hogyan kommunikálnak az eszközök alacsony szinten: szolgáltatás-felderítés (service discovery), kapcsolat (connection), biztonsági műveletek stb. Mellette a <strong>GATT</strong> (Generic Attribute Profile): az ATT-re épülő magasabb szintű elem; szolgáltatásokat definiál, amelyekhez adatok tartoznak, és meghatározza az adatok szervezését és cseréjét.</li>" +
          "</ol>" +
          "<p>Az ábrán a kettős módú és a klasszikus vermet is megnézheted, és összevetheted a BLE-vel.</p>" +
          `<div data-widget></div>` +
          THINK(`Melyik réteg nem engedheti meg magának, hogy késsen?`, `A <strong>Link Layer</strong>. Ő figyel arra, hogy a rádió pontosan akkor ébredjen, amikor a másik is. Ezért ő az egyetlen szigorúan valós idejű réteg.`) +
          SAY(`A BLE verme alulról felfelé: a fizikai réteg a rádiójelekért felel. A Link Layer szigorúan valós idejű, ő hirdet, keres és tart kapcsolatot. Az L2CAP multiplexel, darabol és összeilleszt. Az SMP titkosít és azonosít, az ATT attribútumokat kezel. Legfelül a GAP a kapcsolódást, a GATT az adatok szervezését határozza meg.`),
        widget: stackWidget,
        keyPoints: [
          "Rétegek alulról: LE PHY → Link Layer → L2CAP → SMP + ATT → GAP + GATT.",
          "Link Layer: egyetlen hard real-time réteg; advertising, scanning, kapcsolatok.",
          "L2CAP: multiplexelés, csomagok szétbontása és összeillesztése; SMP: titkosítás, azonosítás.",
          "ATT: kliens–szerver attribútumkezelés UUID-val; GATT: az ATT-re épül, szolgáltatásokat definiál."
        ]
      },
      {
        id: "halado-protokoll-profil", level: "halado", src: "BLE: 4",
        title: "Hozzávalók és recept",
        html:
          STORY(`A konyhában van liszt, tojás és tej. Ettől még nincs palacsinta. Kell egy <strong>recept</strong> is, amely megmondja, mit mikor használj. A protokoll a hozzávaló, a profil a recept.`) +
          `<h3>Mi a különbség?</h3>` +
          "<p>A BLE két fajta építőelemből áll:</p>" +
          "<ul>" +
          "<li><strong>Protokoll</strong>: a BLE-megoldások szabványos építőköve. <em>Vízszintes rétegek</em>, amelyek az adatcseréhez szükséges elemeket adják: csomagformátumok, útvonalválasztás (routing), multiplexelés, kódolás és dekódolás (encoding/decoding).</li>" +
          "<li><strong>Profil</strong>: azt adja meg, hogy egy adott feladat teljesítéséhez <em>milyen módon kell a protokollokat használni</em>. A profilok <em>függőleges szeletek</em> a vermen keresztül.</li>" +
          "</ul>" +
          "<p>A profilok két csoportja:</p>" +
          "<ul>" +
          "<li><strong>Generikus profilok</strong>: ezeket maga a szabvány definiálja – ilyen a <strong>GAP</strong> és a <strong>GATT</strong>.</li>" +
          "<li><strong>Felhasználási esethez szükséges profilok</strong>: egy részüket a Bluetooth SIG definiálja vagy fogadja el, mások gyártóspecifikusak.</li>" +
          "</ul>" +
          "<p>A BLE-veremben tehát a LE PHY, a Link Layer, az L2CAP, az SMP és az ATT protokoll, a verem tetején álló GAP és GATT pedig profil.</p>" +
          THINK(`Az „edzőóra küldjön pulzust” leírás protokoll vagy profil?`, `<strong>Profil</strong>: egy konkrét feladathoz mondja meg, hogyan használd az ATT-t, a GATT-ot és a többit. Új csomagformátumot nem talál ki.`) +
          SAY(`A protokoll vízszintes réteg, szabványos építőkő: csomagformátum, multiplexelés, kódolás. A profil függőleges szelet: azt adja meg, hogyan kell a protokollokat egy adott feladathoz használni. A generikus profilokat, a GAP-ot és a GATT-ot a szabvány definiálja, a többit részben a Bluetooth SIG, részben a gyártók.`),
        keyPoints: [
          "Protokoll: vízszintes réteg, szabványos építőkő (csomagformátum, routing, multiplexelés, kódolás).",
          "Profil: függőleges szelet – hogyan használjuk a protokollokat egy feladathoz.",
          "Generikus profilok (GAP, GATT): a szabvány definiálja.",
          "Felhasználási profilok: részben Bluetooth SIG, részben gyártóspecifikus."
        ]
      },
      {
        id: "halado-megvalositas", level: "halado", src: "BLE: 21–22; 02a: 26",
        title: "Egy chip vagy kettő?",
        html:
          STORY(`Megépíted a pántot. Egyetlen kis chipbe teszed az egészet, vagy a már meglévő processzorod mellé veszel egy rádiósat? <strong>Olcsó és apró</strong>, vagy <strong>rugalmas</strong>: ez itt a kérdés.`) +
          `<h3>Három felépítés</h3>` +
          "<p>A BLE-eszköz háromféleképpen épülhet fel; a verem <strong>host</strong> és <strong>controller</strong> részre bontható, a controller kapcsolódik a rádióhoz.</p>" +
          "<ul>" +
          "<li><strong>SoC</strong> (System on Chip): az alkalmazás, a host és a controller egyetlen chipben van, a controller kapcsolódik a rádióhoz.</li>" +
          "<li><strong>Kétchipes megoldás HCI-n keresztül</strong> (Dual IC over HCI): a fő CPU futtatja az alkalmazást és a hostot, a controller külön chip; a kettő között a <strong>HCI</strong> (Host Controller Interface) köt össze, UART-on vagy USB-n.</li>" +
          "<li><strong>Kétchipes megoldás összekötő eszközzel</strong> (Dual IC, connectivity device): a fő CPU csak az alkalmazást futtatja, a host és a controller a külön összekötő eszközben van; a kettő között saját (proprietary) protokoll szerepel.</li>" +
          "</ul>" +
          "<p><strong>Fejlesztés és tesztelés:</strong> mobilalkalmazásokkal (iOS és Android egyaránt) vagy BLE snifferrel (és protokollelemzővel). A sniffer nem éppen olcsó; olcsóbb példa egy kb. 25 dolláros BLE sniffer Wireshark mellé, de ehhez érteni is kell.</p>" +
          "<p><strong>Fogyasztás:</strong> egy Bluetooth 4 adó-vevő teljesítményigénye kb. 10 mW. Ez a vezeték nélküli szenzor és az FM adó-vevő (kb. 1 mW) fölött, a GPS (kb. 100 mW) alatt van, és még az „energia-betakarítással elérhető” tartományon belül esik.</p>" +
          THINK(`A pántba melyiket választanád?`, `Az <strong>SoC-t</strong>: egyetlen chip, kicsi, olcsó, keveset fogyaszt. A kétchipes megoldás inkább oda való, ahol már van egy erős fő processzor, például egy laptopba.`) +
          SAY(`BLE-eszközt háromféleképpen építhetünk. SoC-vel, amikor az alkalmazás, a host és a controller egy chipben van. Két chippel, HCI-n át, UART-tal vagy USB-vel. Vagy külön összekötő eszközzel, amelyben a host és a controller is benne van. Teszteléshez mobilalkalmazás vagy BLE sniffer való.`),
        keyPoints: [
          "Megvalósítás: SoC, vagy kétchipes (fő CPU: alkalmazás + host; külön controller, HCI köti össze UART/USB-n).",
          "Harmadik változat: a host és a controller külön összekötő eszközben, saját protokollal.",
          "Tesztelés: mobilalkalmazások, BLE sniffer + Wireshark.",
          "Bluetooth 4 adó-vevő: kb. 10 mW."
        ]
      },
      {
        id: "halado-gap", level: "halado", src: "BLE: 9–16; ZH: 13",
        title: "GAP: ki milyen szerepet játszik?",
        html:
          STORY(`Egy bolti jeladó egész nap annyit mond: „akció a harmadik sorban”. Nem kapcsolódik senkihez. A pántod viszont kapcsolódni akar. <strong>Más szerep, más szabályok.</strong> Ezeket írja le a GAP.`) +
          `<h3>Négy dolog, amit a GAP leír</h3>` +
          "<p>A <strong>GAP</strong> (Generic Access Profile) az eszközök közötti kommunikáció négy dimenzióját definiálja:</p>" +
          "<ul>" +
          "<li><strong>Szerepek (roles)</strong>: négyféle szerep, amely meghatározza, hogyan kapcsolódik be az eszköz a kommunikációba;</li>" +
          "<li><strong>Üzemmódok (modes)</strong>: a szerepek finomítása, az eszköz különféle, időben változó állapotai;</li>" +
          "<li><strong>Eljárások (procedures)</strong>: egy cél elérése érdekében végrehajtott akciók sorozata;</li>" +
          "<li><strong>Biztonság (security)</strong>.</li>" +
          "</ul>" +
          "<h4>A négy szerep</h4>" +
          "<ul>" +
          "<li><strong>Broadcaster</strong>: csak ad, jóváhagyást nem vár, kapcsolat nélkül működik. Broadcast üzenetként hirdetési (advertising) csomagokat küld, bennük korlátozott mennyiségű adattal – nem tudja és nem is érdekli, veszi-e valaki.</li>" +
          "<li><strong>Observer</strong>: a broadcaster párja, figyeli a broadcast üzeneteket.</li>" +
          "<li><strong>Central</strong>: link szintű „master”: kezdeményezi a kapcsolatokat, és egyszerre több kapcsolatot is kezelhet. Figyeli a hirdetési üzeneteket, és csatlakozást kezdeményez a kiválasztott eszközhöz.</li>" +
          "<li><strong>Peripheral</strong>: link szintű „slave”: hirdetési üzeneteket küld, és a central csatlakozási kérésére vár.</li>" +
          "</ul>" +
          "<p>Egy eszköz egyszerre több szerepben is lehet.</p>" +
          "<h4>Üzemmódok</h4>" +
          "<table><thead><tr><th>Üzemmód</th><th>Szerep</th><th>A társ eljárása</th></tr></thead><tbody>" +
          "<tr><td>Broadcast</td><td>broadcaster</td><td>observation</td></tr>" +
          "<tr><td>Non-discoverable</td><td>peripheral</td><td>–</td></tr>" +
          "<tr><td>Limited discoverable</td><td>peripheral</td><td>limited és general discovery</td></tr>" +
          "<tr><td>General discoverable</td><td>peripheral</td><td>general discovery</td></tr>" +
          "<tr><td>Non-connectable</td><td>peripheral, broadcaster, observer</td><td>–</td></tr>" +
          "<tr><td>Any connectable</td><td>peripheral</td><td>any connection establishment</td></tr>" +
          "</tbody></table>" +
          "<ul>" +
          "<li><strong>Broadcast</strong>: a broadcaster egyirányú adatküldése az observerek felé (advertising). Nincs visszajelzés; legfeljebb 31 byte felhasználói adatot tartalmazhat.</li>" +
          "<li>A <strong>non-, limited és general discoverable</strong> a felderítés különféle módozatai. A <em>limited</em> csak időszakosan hirdet, és egyre kevésbé használt.</li>" +
          "<li>Az any connectable mellett van egy további mód is: a <strong>directed connectable</strong>, a gyors újracsatlakozáshoz (fast reconnect).</li>" +
          "</ul>" +
          "<h4>Eljárások</h4>" +
          "<table><thead><tr><th>Eljárás</th><th>Szerep</th><th>A társ üzemmódja</th></tr></thead><tbody>" +
          "<tr><td>Observation</td><td>observer</td><td>broadcast</td></tr>" +
          "<tr><td>Limited discovery</td><td>central</td><td>limited discoverable</td></tr>" +
          "<tr><td>General discovery</td><td>central</td><td>limited és general discoverable</td></tr>" +
          "<tr><td>Name discovery</td><td>peripheral, central</td><td>–</td></tr>" +
          "<tr><td>Any connection establishment</td><td>central</td><td>any connectable</td></tr>" +
          "<tr><td>Connection parameter update</td><td>peripheral, central</td><td>–</td></tr>" +
          "<tr><td>Terminate connection</td><td>peripheral, central</td><td>–</td></tr>" +
          "</tbody></table>" +
          "<p>A kapcsolatot a central kezdeményezi: figyeli a hirdetési üzeneteket, és csatlakozást kezdeményez a kiválasztott eszközhöz. A táblázatok az üzemmódokat és az eljárásokat párosítják (pl. any connectable ↔ any connection establishment). A kapcsolat paramétereit bármelyik fél frissítheti, és bármelyik bonthatja. Az ábra lépésenként mutatja a két esetet.</p>" +
          `<div data-widget></div>` +
          THINK(`Sorold be: bolti jeladó, a jeladót olvasó app, pulzuspánt, telefon!`, `Jeladó: <strong>broadcaster</strong>. Olvasó app: <strong>observer</strong>. Pánt: <strong>peripheral</strong>. Telefon: <strong>central</strong>. Az első kettő kapcsolat nélkül működik.`) +
          SAY(`A GAP négy dolgot definiál: szerepeket, üzemmódokat, eljárásokat és biztonságot. A broadcaster és az observer kapcsolat nélkül működik. A central kezdeményezi a kapcsolatot, a peripheral hirdet, és elfogadja. A felfedezéshez discoverable, a kapcsolódáshoz connectable üzemmód kell.`),
        widget: gapWidget,
        keyPoints: [
          "GAP dimenziói: szerepek, üzemmódok, eljárások, biztonság.",
          "Szerepek: broadcaster, observer (kapcsolat nélkül); central (master), peripheral (slave).",
          "Broadcast: egyirányú, nincs visszajelzés, legfeljebb 31 byte felhasználói adat.",
          "A central general discovery eljárással limited és general discoverable eszközt is megtalál.",
          "Kapcsolat: any connectable peripheral + central any connection establishment eljárása; directed connectable = fast reconnect."
        ]
      },
      // ============================== INTENZIV
      {
        id: "intenziv-gatt", level: "intenziv", src: "BLE: 8, 17–20",
        title: "A fiókos szekrény: GATT",
        html:
          STORY(`Megvan a kapcsolat. A telefon most tudni akarja a pulzust. De hol van az a pántban? Képzelj el egy <strong>fiókos szekrényt</strong>: a szekrény polcain fiókok, a fiókokban papír, a papíron felirat.`) +
          `<h3>A fiókos szekrény</h3><p>A <strong>service</strong> egy polc: „pulzusmérés”. A <strong>characteristic</strong> egy fiók rajta: „pulzusszám”. A <strong>descriptor</strong> a fiókra ragasztott cédula: „szólj, ha változik”. Minden kis darabnak sorszáma van, ez a <strong>handle</strong>.</p>` +
          "<p>A <strong>GATT</strong> (Generic Attribute Profile) az ATT-re épül, és kliens–szerver alapon működik:</p>" +
          "<ul>" +
          "<li><strong>Kliens (client)</strong>: adatot kér a szervertől (vagy adatot frissít rajta);</li>" +
          "<li><strong>Szerver (server)</strong>: végrehajtja a kliens kérését, és választ küld rá.</li>" +
          "</ul>" +
          "<h4>Attribútumok és UUID</h4>" +
          "<p>Az <strong>attribútum</strong> a legkisebb önállóan címezhető és értelmezhető adategység. Az attribútumok a szerveren tárolódnak, a kliens eléri őket (akár módosításra is). Egy attribútum mezői:</p>" +
          "<ul>" +
          "<li><strong>Handle</strong>: az attribútum egyedi, perzisztens azonosítója a szerveren (pl. 0x0201);</li>" +
          "<li><strong>Type</strong> (típus, UUID): lehet szabványos (pl. pulzusszám, hőmérséklet) vagy egyedi; 16 vagy 128 bites UUID;</li>" +
          "<li><strong>Permissions</strong> (jogosultságok): pl. csak olvasható; írható-olvasható, engedélyezéshez kötve;</li>" +
          "<li><strong>Value</strong> és <strong>value length</strong>: az érték és a hossza (value length).</li>" +
          "</ul>" +
          "<p>Az <strong>UUID</strong> (universally unique identifier) 128 bites (16 byte-os) szám, amely nagy valószínűséggel világszinten egyedi. Szabványos: ITU-T Rec. X.667, más néven ISO/IEC 9834-8:2005. Hatékonysági okból – a 27 byte-os hasznos teherben (payload) a 16 byte túl sok lenne – a Bluetooth 16 és 32 bites UUID-formátumot is definiál; ezek a specifikációban megadott módon szabványos 128 bites értékké alakíthatók.</p>" +
          "<h4>Attribútum-hierarchia</h4>" +
          "<ul>" +
          "<li><strong>Service</strong> (szolgáltatás): koncepcionálisan összetartozó attribútumok összessége – nagyjából olyan, mint egy osztály az objektumorientált világban.</li>" +
          "<li><strong>Characteristic</strong> (karakterisztika): adatkonténer, amely metaadatot (pl. az engedélyezett műveleteket) és adatértéket tárol.</li>" +
          "<li><strong>Descriptor</strong> (leíró): a karakterisztikán belül helyezkedik el; egy karakterisztikához több is tartozhat.</li>" +
          "</ul>" +
          "<p>A GATT szerver tehát egy vagy több service-t tartalmaz, a service-ek karakterisztikákat, a karakterisztikák leírókat.</p>" +
          "<h4>Példa: pulzusmérő (Heart Rate Service)</h4>" +
          "<table><thead><tr><th>Elem</th><th>Handle</th><th>UUID</th><th>Jogosultság</th><th>Érték</th></tr></thead><tbody>" +
          "<tr><td>Service</td><td>0x0021</td><td>SERVICE</td><td>READ</td><td>HRS</td></tr>" +
          "<tr><td>1. characteristic – deklaráció</td><td>0x0024</td><td>CHAR</td><td>READ</td><td>NOT|0x0027|HRM</td></tr>" +
          "<tr><td>1. characteristic – érték</td><td>0x0027</td><td>HRM</td><td>NONE</td><td>bpm</td></tr>" +
          "<tr><td>Descriptor (az 1. characteristicben)</td><td>0x0028</td><td>CCCD</td><td>READ/WRITE</td><td>0x0001</td></tr>" +
          "<tr><td>2. characteristic – deklaráció</td><td>0x002A</td><td>CHAR</td><td>READ</td><td>RD|0x002C|BSL</td></tr>" +
          "<tr><td>2. characteristic – érték</td><td>0x002C</td><td>BSL</td><td>READ</td><td>finger</td></tr>" +
          "</tbody></table>" +
          "<p>A példában mindkét karakterisztika egy <em>deklarációval</em> (UUID: CHAR) kezdődik, amelynek értéke a tulajdonság (NOT = notify, RD = read), az érték handle-je és az érték típusa; ezt követi maga az <em>érték</em>. Az 1. karakterisztikában még egy leíró (CCCD) is van. Az 1. karakterisztika csak értesítés (Notify Only), a 2. olvasható.</p>" +
          `<div data-widget></div>` +
          THINK(`Miért használnak 16 bites rövid azonosítót a 128 bites helyett?`, `Mert egy csomagban csak <strong>27 bájt</strong> hasznos hely van, a teljes UUID pedig 16 bájt. A csomag fele elmenne a névre.`) +
          SAY(`A GATT az ATT-re épül: a kliens kér, a szerver végrehajt és válaszol. Az attribútum a legkisebb önállóan címezhető adategység: handle, UUID típus, jogosultság és érték. A service összetartozó attribútumok csoportja, a characteristic adatkonténer az értékkel, a descriptor pedig a characteristicet írja le.`),
        widget: gattWidget,
        keyPoints: [
          "GATT: kliens kér, szerver végrehajt és válaszol; az ATT-re épül.",
          "Attribútum: legkisebb önállóan címezhető adategység; handle, típus (UUID), jogosultság, érték.",
          "UUID: 128 bit; a 27 byte-os payload miatt 16 és 32 bites rövid formátum is van.",
          "Hierarchia: szerver → service → characteristic → descriptor.",
          "Pulzusmérő: HRS service; HRM karakterisztika csak értesítés (Notify Only), CCCD leíróval (értéke a példában 0x0001)."
        ]
      },
      {
        id: "intenziv-olvas-ir-ertesit", level: "intenziv", src: "BLE: 5, 8, 17–20",
        title: "Kérdezd meg, vagy majd szól?",
        html:
          STORY(`A telefon másodpercenként megkérdezhetné: „Mennyi a pulzus?” De ha a pánt <strong>magától szól</strong>, amikor új érték van, a rádió közben alhat. Emlékszel a két évig bíró elemre?`) +
          `<h3>Olvasás és írás</h3>` +
          LOOP("notify", `Általános összevetés. Fent egy olvasható érték: mindig kérdés kell hozzá. Lent értesítés: egyszer feliratkozik, utána magától jön.`) +
          "<p>Az ATT szerint a <strong>kliens kezdeményez</strong> írási és olvasási műveleteket, a <strong>szerver végrehajtja</strong> őket és válaszol. Hogy egy attribútummal mit lehet tenni, azt a <strong>jogosultságai (permissions)</strong> szabják meg. Példák egy attribútumtáblából:</p>" +
          "<table><thead><tr><th>Handle</th><th>Típus</th><th>Jogosultság</th><th>Érték</th><th>Hossz</th></tr></thead><tbody>" +
          "<tr><td>0x0201</td><td>UUID1 (16 bit)</td><td>csak olvasható, biztonság nélkül</td><td>0x180A</td><td>2</td></tr>" +
          "<tr><td>0x0202</td><td>UUID2 (16 bit)</td><td>csak olvasható, biztonság nélkül</td><td>0x2A29</td><td>2</td></tr>" +
          "<tr><td>0x0215</td><td>UUID3 (16 bit)</td><td>írható-olvasható, engedélyezés (authorization) szükséges</td><td>„egy olvasható UTF-8 szöveg”</td><td>23</td></tr>" +
          "<tr><td>0x030C</td><td>UUID4 (128 bit)</td><td>csak írható, biztonság nélkül</td><td>{0xFF, 0xFF, 0x00, 0x00}</td><td>4</td></tr>" +
          "<tr><td>0x030D</td><td>UUID5 (128 bit)</td><td>írható-olvasható, hitelesített titkosítás szükséges</td><td>36.43</td><td>8</td></tr>" +
          "<tr><td>0x031A</td><td>UUID1 (16 bit)</td><td>csak olvasható, biztonság nélkül</td><td>0x1801</td><td>2</td></tr>" +
          "</tbody></table>" +
          "<p>A jogosultság tehát megmondja, hogy az attribútum olvasható, írható vagy mindkettő, és milyen biztonsági feltétel kell hozzá (nincs, engedélyezés, hitelesített titkosítás). Az UUID1 kétszer is szerepel: ugyanaz a típus több attribútumnál is előfordulhat, a handle viszont egyedi.</p>" +
          "<h4>Értesítés (notification)</h4>" +
          "<p>Az olvasásnál a kliens kérdez. A pulzusmérő mért értéke (HRM) azonban <strong>nem olvasható közvetlenül</strong> (jogosultsága NONE): a karakterisztika deklarációjában a NOT (notify) tulajdonság áll, vagyis az érték <strong>csak értesítéssel</strong> jut el a klienshez: csak értesítés (Notify Only).</p>" +
          "<p>Ehhez a karakterisztikához egy <strong>CCCD</strong> leíró (descriptor) tartozik, amely írható és olvasható, értéke a példában 0x0001. Az értesítés mechanizmusáról a példa ennél többet nem mond. A fenti ábrán az értékek értesítésként érkeznek a szerverről a klienshez; a bpm-számok csak példák.</p>" +
          THINK(`A telefon közvetlenül el akarja olvasni a pulzusértéket, és hibát kap. Miért?`, `Mert a jogosultsága <strong>NONE</strong>, csak értesítéssel érhető el. A telefonnak előbb a CCCD leíróba kell írnia, ezzel kéri az értesítéseket.`) +
          SAY(`Olvasást és írást mindig a kliens kezdeményez, a szerver hajtja végre. A jogosultság mondja meg, hogy egy attribútum olvasható, írható vagy mindkettő, és milyen biztonsági feltétellel. Az értesítésnél a szerver magától küldi az új értéket. Ehhez a characteristic mellett CCCD leíró tartozik.`),
        keyPoints: [
          "Olvasást és írást a kliens kezdeményez, a szerver hajtja végre.",
          "Jogosultság: olvasható / írható / mindkettő + biztonsági feltétel (nincs, engedélyezés, hitelesített titkosítás).",
          "A HRM jogosultsága NONE: csak értesítéssel (notify) érhető el.",
          "Az 1. karakterisztika CCCD leírója írható-olvasható, értéke a példában 0x0001."
        ]
      },
      {
        id: "intenziv-link-layer", level: "intenziv", src: "BLE: 5, 6, 11, 12; ZH: 13",
        title: "Három szereposztás, egy előadás",
        html:
          STORY(`Advertiser, slave, peripheral, szerver. Négy szó, és mind a <strong>te pántodról</strong> szól. Nem elírás: négy különböző nézőpontból kapott nevet. Rakjuk rendbe!`) +
          `<h3>Ki kicsoda melyik szinten?</h3>` +
          "<p>A BLE-ben háromféle szerepkészlet létezik, és ezek könnyen összekeverhetők:</p>" +
          "<table><thead><tr><th>Szint</th><th>Szerepek</th></tr></thead><tbody>" +
          "<tr><td>Link Layer – nincs aktív kapcsolat (alapállapot, idle)</td><td><strong>Advertiser</strong>: elérhetőségét advertising csomagokkal hirdető eszköz. <strong>Scanner</strong>: eszközöket (advertising csomagokat) kereső eszköz.</td></tr>" +
          "<tr><td>Link Layer – aktív kapcsolat kiépült</td><td><strong>Master</strong>: a kapcsolatot kezdeményező eszköz, magasabb erőforrásigénnyel. <strong>Slave</strong>: az elérhetőségét hirdető és a kapcsolódási kérést elfogadó eszköz.</td></tr>" +
          "<tr><td>ATT / GATT</td><td><strong>Kliens</strong>: adatot kér a szervertől (vagy frissít rajta). <strong>Szerver</strong>: végrehajtja a kérést és válaszol.</td></tr>" +
          "<tr><td>GAP</td><td><strong>Broadcaster</strong>, <strong>Observer</strong>, <strong>Central</strong> (link szintű master), <strong>Peripheral</strong> (link szintű slave).</td></tr>" +
          "</tbody></table>" +
          "<p>Az átmenet: a hirdető (advertiser) eszköz a kapcsolódási kérés elfogadása után <em>slave</em> lesz, a kereső (scanner), amely a kapcsolatot kezdeményezte, <em>master</em>. A hirdetést, a keresést és a kapcsolat létrehozását, fenntartását a Link Layer végzi.</p>" +
          "<p><strong>Fontos:</strong> a link szintű és az attribútumszintű szerepek függetlenek egymástól. A master és a slave is lehet kliens vagy szerver, vagy egyszerre mindkettő.</p>" +
          THINK(`A telefon pontos időt ad az okosórának, az óra pedig pulzust ad a telefonnak. Ki a szerver?`, `<strong>Mindkettő.</strong> Az időnél a telefon, a pulzusnál az óra tárolja az adatot. A master–slave szerep közben nem változik.`) +
          SAY(`Kapcsolat nélkül advertiser és scanner van. Kapcsolatban a kezdeményező a master, a hirdető a slave. A GAP nyelvén ezek a central és a peripheral. Az attribútumszintű szerepek, a kliens és a szerver, ettől függetlenek: a master és a slave is lehet bármelyik, akár egyszerre mindkettő.`),
        keyPoints: [
          "Kapcsolat nélkül (idle): advertiser és scanner.",
          "Kapcsolatban: master (kezdeményező, több erőforrás) és slave (hirdetett, elfogadta a kérést).",
          "Central = link szintű master, peripheral = link szintű slave.",
          "A master és a slave is lehet kliens, szerver vagy mindkettő."
        ]
      },
      {
        id: "felelet-vazlat", level: "intenziv", src: "BLE: 2–20; 02a: 41; 01: 21; ZH: 10, 13",
        title: "Felelet-vázlat",
        html:
          STORY(`Vizsgán vagy, előtted egy üres lap. Gondolj a futásra: <strong>két évig bírja</strong> (BLE) → <strong>emeletről emeletre</strong> (a verem) → <strong>hozzávaló és recept</strong> (protokoll, profil) → <strong>„friss alma!”</strong> (GAP, hirdetés, kapcsolódás) → <strong>fiókos szekrény</strong> (GATT) → <strong>majd szól</strong> (értesítés).`) +
          "<p>A szóbeli felelet a tétel minden pontjára:</p>" +
          "<table><thead><tr><th>Tételpont</th><th>Mit mondj el</th></tr></thead><tbody>" +
          "<tr><td>Bluetooth és BLE alapvető jellemzői</td><td>Vezeték nélküli technológia (az ábrán WPAN / WHAN / WFAN csoport). Verziók: 1.0 (0,7 Mbps, ~10 m) → 5 (2 Mbps LE, ~240 m). Low Energy: egy Bluetooth 4 adó-vevő kb. 10 mW. A BLE a 4.0-val jelent meg; 2,4 GHz, 125 kbps – 2 Mbps, < 100 m (IoT-összevetés), P2P / mesh, nincs TCP/IP. Szabványos.</td></tr>" +
          "<tr><td>Működési elvek</td><td>BLE ≠ Bluetooth Light: saját verem. Három fajta: klasszikus (BR/EDR), Smart Ready (dual mode), Smart (single mode, BLE). Hirdetés → keresés → kapcsolat; utána kliens–szerver adatcsere. Megvalósítás: SoC vagy kétchipes (host + controller, HCI).</td></tr>" +
          "<tr><td>Alkalmazási területek</td><td>Pulzusmérő (Heart Rate Service) példa. IoT-végeszközök: ha nem tudnak IP-n kommunikálni, átjáró (gateway) köti őket a rendszerhez. Tesztelés: mobilalkalmazások, BLE sniffer + Wireshark.</td></tr>" +
          "<tr><td>Protokollarchitektúra</td><td>LE PHY (2,4 GHz ISM, analóg jelek) → Link Layer (hard real-time; advertising, scanning, kapcsolat) → L2CAP (multiplexelés, szétbontás/összeillesztés) → SMP (kulcs, titkosítás, azonosítás) + ATT (kliens–szerver attribútumok) → GAP + GATT.</td></tr>" +
          "<tr><td>Protokollok és profilok szerepe</td><td>Protokoll: vízszintes réteg, szabványos építőkő. Profil: függőleges szelet, hogyan használjuk a protokollokat. Generikus profilok: GAP, GATT; felhasználási profilok: Bluetooth SIG vagy gyártóspecifikus.</td></tr>" +
          "<tr><td>GAP feladatai</td><td>Alacsony szintű kommunikáció: szolgáltatás-felderítés (service discovery), kapcsolat, biztonsági műveletek. Dimenziók: szerepek, üzemmódok, eljárások, biztonság. Szerepek: broadcaster, observer, central (master), peripheral (slave).</td></tr>" +
          "<tr><td>Felfedezés, hirdetés</td><td>Broadcast (≤ 31 byte, nincs visszajelzés) ↔ observation. Non-, limited (időszakos, egyre ritkább), general discoverable ↔ limited / general discovery (a central végzi); name discovery.</td></tr>" +
          "<tr><td>Kapcsolatfelépítés</td><td>Any connectable peripheral ↔ central: any connection establishment; directed connectable = fast reconnect. Connection parameter update, terminate connection. Link Layer: advertiser/scanner → slave/master.</td></tr>" +
          "<tr><td>GATT működése</td><td>Az ATT-re épül; kliens kér, szerver végrehajt és válaszol. Attribútum: legkisebb címezhető egység; handle, UUID-típus, jogosultság, érték. UUID: 128 bit, rövid 16/32 bites formák a 27 byte-os payload miatt.</td></tr>" +
          "<tr><td>Service, characteristic, descriptor</td><td>Service: összetartozó attribútumok (≈ osztály). Characteristic: metaadat + érték; a példában deklaráció (CHAR) és érték, az 1. karakterisztikában még egy leíró (CCCD). Descriptor: a karakterisztikán belül.</td></tr>" +
          "<tr><td>Olvasás, írás, értesítések</td><td>A kliens kezdeményez írást/olvasást, a jogosultság szabja meg, mi engedett (és milyen biztonsággal). HRM: NONE, csak értesítés (Notify Only); az 1. karakterisztika CCCD leírója READ/WRITE, értéke a példában 0x0001. Az értesítés mechanizmusát a példa nem részletezi.</td></tr>" +
          "</tbody></table>",
        keyPoints: [
          "Jellemzők és verziók → verem → protokoll / profil → GAP → GATT → olvasás, írás, notify.",
          "Mindig rajzold fel a vermet: LE PHY, Link Layer, L2CAP, SMP | ATT, GAP | GATT.",
          "A pulzusmérő-példán mutasd be a service → characteristic → descriptor (CCCD) láncot."
        ]
      }
    ],

    cards: [
      { level: "alap", q: "Melyik Bluetooth-verzióval jelent meg a Low Energy (BLE)?", a: "A Bluetooth 4.0-val (2013), 1 Mbps Low Energy adatsebességgel." },
      { level: "alap", q: "Mit jelent, hogy „BLE ≠ Bluetooth Light”?", a: "A BLE nem a klasszikus Bluetooth könnyített változata: saját, eltérő protokollverme van (LE PHY, Link Layer, L2CAP, SMP, ATT, GAP, GATT)." },
      { level: "alap", q: "Melyik három Bluetooth-fajtát különböztetjük meg?", a: "Klasszikus Bluetooth (BR/EDR); Bluetooth Smart Ready (kettős mód, BR/EDR/LE); Bluetooth Smart (egyszeres mód, BLE)." },
      { level: "alap", q: "Mi jellemzi a Bluetooth Smart Ready eszközt?", a: "Kettős módú (dual mode): verme a klasszikus és a LE ágat is tartalmazza (BR/EDR + LE PHY; Link Manager és Link Layer; RFCOMM, SPP, illetve SMP, ATT, GAP, GATT)." },
      { level: "alap", q: "Melyik sávban működik a BLE?", a: "A 2,4 GHz-es ISM (Industrial, Scientific, and Medical) sávban." },
      { level: "alap", q: "Mi a hirdetés (advertising)?", a: "Az eszköz advertising csomagokkal jelzi az elérhetőségét; ezeket a kereső (scanner) eszközök figyelik." },
      { level: "alap", q: "Hogyan kapcsolódik az IoT-rendszerhez egy BLE-s végeszköz, amely nem tud IP-n kommunikálni?", a: "Átjárón (gateway) keresztül, amely az IP-világ és az eszköz kommunikációja (pl. BT, BLE) között közvetít." },
      { level: "halado", q: "Milyen adatsebességet és hatótávot ad a Bluetooth 5?", a: "3 Mbps EDR-rel, 2 Mbps Low Energy; jellemző max. hatótáv ~240 m. Újdonságok: SAM, LE Long Range, LE Audio (5.2)." },
      { level: "halado", q: "Mit hozott a Bluetooth 2.0 és a 3.0?", a: "2.0: Enhanced Data Rate (3 Mbps), Secure Simple Pairing (2.1), ~30 m. 3.0: High Speed (24 Mbps 802.11 kapcsolaton), L2CAP Enhanced Modes, Enhanced Power Control." },
      { level: "halado", q: "Milyen jellemzőkkel írható le a BLE más IoT-rádiókhoz képest?", a: "2,4 GHz, 125 kbps – 2 Mbps, < 100 m, nem kell előfizetés, nincs TCP/IP, topológia: P2P vagy mesh." },
      { level: "halado", q: "Sorold fel a BLE-verem rétegeit alulról felfelé!", a: "LE PHY → Link Layer → L2CAP → SMP és ATT → GAP és GATT." },
      { level: "halado", q: "Mi a LE PHY feladata?", a: "Az analóg kommunikáció: az analóg jelek kódolása és dekódolása, a digitális jelek előállítása, a 2,4 GHz-es ISM sávban." },
      { level: "halado", q: "Mi a Link Layer feladata?", a: "Ez az egyetlen hard real-time réteg; a hirdetésért (advertising), a keresésért (scanning) és a kapcsolatok létrehozásáért, fenntartásáért felel." },
      { level: "halado", q: "Mit végez az L2CAP?", a: "Protokoll-multiplexelést (felsőbb rétegek protokolljai → BLE csomagformátum), valamint a csomagok szétbontását és összeillesztését." },
      { level: "halado", q: "Mit végez az SMP (Security Manager)?", a: "Kulcsalapú megoldással gondoskodik a kapcsolat titkosításáról és a felek megbízható azonosításáról." },
      { level: "halado", q: "Mi a különbség a protokoll és a profil között?", a: "Protokoll: vízszintes réteg, szabványos építőkő az adatcseréhez. Profil: függőleges szelet – megadja, hogyan kell a protokollokat egy feladathoz használni." },
      { level: "halado", q: "Milyen megvalósítási lehetőségei vannak egy BLE-eszköznek?", a: "SoC (alkalmazás, host, controller egy chipben); kétchipes, HCI-vel (fő CPU: alkalmazás és host, külön controller, HCI over UART/USB); kétchipes összekötő eszközzel (host és controller külön eszközben, saját protokollal)." },
      { level: "halado", q: "Mekkora egy Bluetooth 4 adó-vevő teljesítményigénye?", a: "Kb. 10 mW, ami az energia-betakarítással (energy harvesting) elérhető tartományon belül van." },
      { level: "halado", q: "Milyen eszközökkel tesztelhető egy BLE-alkalmazás?", a: "Mobilalkalmazásokkal (iOS, Android) vagy BLE snifferrel és protokollelemzővel (pl. olcsó sniffer + Wireshark)." },
      { level: "halado", q: "Milyen profilcsoportok vannak?", a: "Generikus profilok, amelyeket a szabvány definiál (GAP, GATT), és felhasználási esethez szükséges profilok (részben Bluetooth SIG által definiált/elfogadott, részben gyártóspecifikus)." },
      { level: "halado", q: "Milyen dimenziókat definiál a GAP?", a: "Szerepeket (roles), üzemmódokat (modes), eljárásokat (procedures) és biztonságot (security)." },
      { level: "halado", q: "Melyik a GAP négy szerepe?", a: "Broadcaster (csak ad), observer (figyeli a broadcastot), central (link szintű master, kezdeményez), peripheral (link szintű slave, hirdet és kérésre vár)." },
      { level: "halado", q: "Mi jellemzi a broadcast üzemmódot?", a: "A broadcaster egyirányú adatküldése az observerek felé (advertising); nincs visszajelzés; legfeljebb 31 byte felhasználói adat." },
      { level: "halado", q: "Mi jellemzi a limited discoverable üzemmódot?", a: "Csak időszakosan hirdet, és egyre kevésbé használt. A társ limited vagy general discovery eljárással találja meg." },
      { level: "halado", q: "Mi a directed connectable üzemmód?", a: "Az any connectable melletti további kapcsolható mód, a gyors újracsatlakozáshoz (fast reconnect)." },
      { level: "halado", q: "Melyik eljárással épít kapcsolatot a central, és milyen üzemmódú társsal?", a: "Az any connection establishment eljárással, egy any connectable üzemmódú peripheralhez." },
      { level: "intenziv", q: "Mi az UUID, és miért van rövidebb formája?", a: "128 bites (16 byte-os), nagy valószínűséggel világszinten egyedi szám (ITU-T X.667 / ISO/IEC 9834-8:2005). A 27 byte-os payloadban a 16 byte túl sok lenne, ezért van 16 és 32 bites formátum is." },
      { level: "intenziv", q: "Mi az attribútum, és mi a handle?", a: "Az attribútum a legkisebb önállóan címezhető és értelmezhető adategység a szerveren. A handle az attribútum egyedi, perzisztens azonosítója a szerveren." },
      { level: "intenziv", q: "Mi a service és mi a characteristic?", a: "Service: koncepcionálisan összetartozó attribútumok összessége (≈ osztály). Characteristic: adatkonténer metaadattal (pl. engedélyezett műveletek) és adatértékkel." },
      { level: "intenziv", q: "Miért nem olvasható közvetlenül a pulzusmérő HRM értéke?", a: "Mert jogosultsága NONE, a deklarációban NOT (notify) áll: csak értesítéssel jut el a klienshez (csak értesítés, Notify Only)." },
      { level: "intenziv", q: "Hogyan függenek össze a link szintű és az attribútumszintű szerepek?", a: "Függetlenek: a master és a slave is lehet kliens vagy szerver, vagy egyszerre mindkettő." },
      { level: "intenziv", q: "Mi a master és a slave a Link Layer szintjén?", a: "Master: a kapcsolatot kezdeményező eszköz, magasabb erőforrásigénnyel. Slave: az elérhetőségét hirdető és a kapcsolódási kérést elfogadó eszköz." }
    ],

    quiz: [
      { level: "alap", q: "Melyik Bluetooth-verzióval jelent meg a Low Energy (BLE)?", options: ["Bluetooth 2.0", "Bluetooth 3.0", "Bluetooth 4.0", "Bluetooth 5"], answer: 2, explain: "A Low Energy a Bluetooth 4.0 újdonsága volt (1 Mbps LE); a Bluetooth 5 már 2 Mbps LE-t ad." },
      { level: "alap", q: "Mit jelent a „BLE ≠ Bluetooth Light” kijelentés?", options: ["A BLE saját, a klasszikustól eltérő veremre épül", "A BLE a klasszikus verem rétegeinek egyszerű részhalmaza", "A BLE a klasszikus Bluetooth kisebb adóteljesítményű módja", "A BLE a Bluetooth 5 óta része a Bluetooth-szabványnak"], answer: 0, explain: "A BLE-nek saját verme van (LE PHY, Link Layer, SMP, ATT, GAP, GATT); nem a klasszikus verem könnyített változata." },
      { level: "alap", q: "Melyik eszközfajtát nevezik egyszeres módúnak (single mode)?", options: ["Bluetooth Smart (BLE)", "Bluetooth Smart Ready", "Klasszikus Bluetooth (BR/EDR)", "Bluetooth High Speed (HS)"], answer: 0, explain: "A Bluetooth Smart = single mode = BLE; a Smart Ready kettős módú (dual mode)." },
      { level: "alap", q: "Melyik frekvenciasávban működik a BLE?", options: ["2,4 GHz-es ISM-sáv", "Sub-1 GHz-es sáv", "Licencköteles mobilsáv", "5 GHz-es Wi-Fi-sáv"], answer: 0, explain: "A LE PHY a 2,4 GHz-es ISM (Industrial, Scientific, and Medical) sávban működik." },
      { level: "halado", q: "Mekkora a Bluetooth 5 Low Energy adatsebessége?", options: ["1 Mbps", "2 Mbps", "3 Mbps", "24 Mbps"], answer: 1, explain: "Bluetooth 5: 2 Mbps Low Energy (3 Mbps EDR-rel). Az 1 Mbps LE a 4.0-é, a 24 Mbps a 3.0 HS-é." },
      { level: "halado", q: "Melyik az egyetlen szigorúan valós idejű (hard real-time) réteg a BLE-veremben?", options: ["L2CAP", "Link Layer", "Attribute Protocol", "Security Manager"], answer: 1, explain: "A Link Layer az egyetlen hard real-time réteg; ez végzi a hirdetést, a keresést és a kapcsolatkezelést." },
      { level: "halado", q: "Melyik réteg végzi a protokoll-multiplexelést és a csomagok szétbontását, összeillesztését?", options: ["L2CAP", "SMP", "GATT", "LE PHY"], answer: 0, explain: "Az L2CAP a felsőbb rétegek protokolljait BLE csomagformátumra képezi le, és szétbontja, összeilleszti a csomagokat." },
      { level: "halado", q: "Mi a protokoll szerepe a BLE-ben?", options: ["Vízszintes réteg: az adatcseréhez szükséges szabványos építőkő", "Függőleges szelet: egy feladathoz előírja a rétegek használatát", "Gyártóspecifikus leírás egy konkrét felhasználási esethez", "A rádió hatótávját és adóteljesítményét rögzítő beállítás"], answer: 0, explain: "A protokoll vízszintes réteg (csomagformátum, routing, multiplexelés, kódolás); a függőleges szelet a profil." },
      { level: "halado", q: "Melyik két profilt definiálja maga a szabvány generikus profilként?", options: ["GAP és GATT", "ATT és SMP", "L2CAP és ATT", "GATT és SMP"], answer: 0, explain: "A generikus profilok a GAP és a GATT; az ATT, SMP és L2CAP protokollok." },
      { level: "halado", q: "Melyik GAP-szerep kezdeményez kapcsolatot, és kezelhet egyszerre több kapcsolatot?", options: ["Central", "Peripheral", "Broadcaster", "Observer"], answer: 0, explain: "A central link szintű master: figyeli a hirdetéseket, csatlakozást kezdeményez, és több kapcsolatot is kezelhet." },
      { level: "halado", q: "Mi jellemzi a GAP broadcast üzemmódját?", options: ["Egyirányú hirdetés, visszajelzés nélkül, legfeljebb 31 byte adattal", "Kétirányú adatcsere, nyugtázással, legfeljebb 27 byte adattal", "Kapcsolat alapú küldés a central felé, legfeljebb 31 byte adattal", "Kapcsolat nélküli hirdetés, amelyre az observer nyugtát küld, 31 byte adattal"], answer: 0, explain: "Broadcast: a broadcaster egyirányú adatküldése az observerek felé, visszajelzés nélkül, legfeljebb 31 byte felhasználói adattal." },
      { level: "halado", q: "Melyik üzemmódhoz tartozik a „fast reconnect” (gyors újracsatlakozás)?", options: ["Directed connectable", "Any connectable", "Limited discoverable", "General discoverable"], answer: 0, explain: "A directed connectable üzemmód a gyors újracsatlakozást szolgálja." },
      { level: "halado", q: "Mely felderíthető (discoverable) üzemmódú eszközöket találja meg a limited discovery eljárás?", options: ["Csak a limited discoverable üzemmódú eszközöket", "A limited és a general discoverable üzemmódúakat is", "Csak a general discoverable üzemmódú eszközöket", "A non-discoverable üzemmódú eszközöket is"], answer: 0, explain: "A limited discovery csak a limited discoverable eszközöket találja meg; a general discovery a limited és a general discoverable eszközöket is. A non-discoverable eszközt egyik eljárás sem találja meg."},
      { level: "intenziv", q: "Mekkora egy teljes UUID?", options: ["128 bit (16 byte)", "256 bit (32 byte)", "32 bit (4 byte)", "64 bit (8 byte)"], answer: 0, explain: "Az UUID 128 bites (16 byte-os) szám; a 16 és 32 bites formák csak rövidítések, amelyek 128 bitesre alakíthatók." },
      { level: "intenziv", q: "Miért definiál a Bluetooth 16 és 32 bites UUID-formátumot is?", options: ["Mert a 27 byte-os payloadban a 16 byte-os UUID túl sok lenne", "Mert a 128 bites UUID a Link Layer valós idejű működésével nem fér össze", "Mert a rövid UUID-k használatát az SMP titkosítása írja elő", "Mert a gyártóspecifikus profilok csak rövid azonosítót használnak"], answer: 0, explain: "Hatékonysági ok: a 27 byte-os payloadban a 16 byte túl sok lenne. A rövid formák szabványos 128 bites értékké alakíthatók." },
      { level: "intenziv", q: "Mi az attribútum handle-je?", options: ["Az attribútum egyedi, perzisztens azonosítója a szerveren", "Az attribútum típusát megadó, 128 bites UUID-érték", "Az attribútumhoz tartozó írási és olvasási jogosultságok", "Az attribútum értékének a hossza (value length)"], answer: 0, explain: "A handle az attribútum egyedi, perzisztens azonosítója a szerveren; a típust az UUID adja meg." },
      { level: "intenziv", q: "Mi a service a GATT attribútum-hierarchiájában?", options: ["Koncepcionálisan összetartozó attribútumok összessége", "Egyetlen adatérték és a hozzá tartozó metaadat tárolója", "A kapcsolat paramétereit tároló, írható leíró elem", "A kliens által küldött olvasási kérések sorozata"], answer: 0, explain: "A service összetartozó attribútumok összessége (≈ osztály); a metaadat + érték tárolója a characteristic." },
      { level: "intenziv", q: "A pulzusmérő-példában miért nem olvasható közvetlenül a HRM értéke?", options: ["Jogosultsága NONE, csak értesítéssel (notify) érhető el", "Csak titkosított kapcsolaton, hitelesítés után olvasható", "Az érték a service szintjén tárolódik, nem a karakterisztikában", "A szerver az értéket csak a master szerepű kliensnek engedi olvasni"], answer: 0, explain: "A HRM jogosultsága NONE, a deklarációban NOT (notify) áll: csak értesítés (Notify Only)." },
      { level: "intenziv", q: "Melyik állítás igaz a link szintű és az attribútumszintű szerepekre?", options: ["A master és a slave is lehet kliens, szerver vagy mindkettő", "A master kliens, a slave szerver szerepű", "Az attribútumszintű szerepet a Link Layer rögzíti a kapcsolatfelépítéskor", "A kliens szerep a scannerhez, a szerver szerep az advertiserhez kötött"], answer: 0, explain: "A két szerepkészlet független: a master és a slave is lehet kliens vagy szerver, vagy egyszerre mindkettő." },
      { level: "intenziv", q: "Mi jellemzi a Link Layer szintű mastert?", options: ["Kezdeményezi a kapcsolatot, és nagyobb az erőforrásigénye", "Hirdeti az elérhetőségét, és elfogadja a kapcsolódási kérést", "Kapcsolat nélkül, broadcast üzenetben küld hirdetéseket", "Figyeli a broadcast üzeneteket, kapcsolatot nem épít"], answer: 0, explain: "A master kezdeményezi a kapcsolatot, és magasabb az erőforrásigénye; a hirdető és kérést elfogadó fél a slave." }
    ],

    sources: [
      "Bluetooth és BLE (IOT-BLE.pdf), 2–20. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Szenzorhálózatok, IoT rendszerek – Második előadás (IoT-ea-02a), 41. dia (BLE oszlop); Első előadás (IoT-ea-01-v2), 21. dia; kivonat: docs/forras/NIXSI1IBNE.md",
      "Hallgatói ZH-jegyzet, 10. és 13. pont; kivonat: docs/forras/ZH-jegyzet.md"
    ]
  };
})();

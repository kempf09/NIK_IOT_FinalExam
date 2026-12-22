/* Tétel 07 – SPI (Serial Peripheral Interface)
 * Modul a docs/topic-module-spec.md szerint. Tiszta DOM + inline SVG, külső függőség nélkül.
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* Segédfüggvények (modulon belüliek, nem globálisak)                  */
  /* ------------------------------------------------------------------ */
  var SVGNS = "http://www.w3.org/2000/svg";

  function S(tag, attrs, parent, text) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function H(tag, style, parent, text) {
    var e = document.createElement(tag);
    if (style) e.style.cssText = style;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  var BTN_CSS = "min-height:44px;min-width:44px;padding:8px 12px;border-radius:10px;" +
    "border:1px solid var(--border);background:var(--surface);color:var(--text);" +
    "font:inherit;font-weight:600;cursor:pointer;flex:1 1 auto;touch-action:manipulation;";
  function button(parent, label, onClick) {
    var b = H("button", BTN_CSS, parent, label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function setOn(b, on) {
    b.style.background = on ? "var(--accent)" : "var(--surface)";
    b.style.color = on ? "var(--surface)" : "var(--text)";
    b.style.borderColor = on ? "var(--accent)" : "var(--border)";
    b.setAttribute("aria-pressed", on ? "true" : "false");
  }
  function flexRow(parent) {
    return H("div", "display:flex;flex-wrap:wrap;gap:8px;margin:8px 0;", parent);
  }
  function svgRoot(parent, w, h, label) {
    var s = S("svg", { viewBox: "0 0 " + w + " " + h, role: "img", "aria-label": label });
    s.style.cssText = "display:block;width:100%;height:auto;max-width:100%;font-family:inherit;";
    parent.appendChild(s);
    return s;
  }
  function statusBox(parent) {
    var d = H("div", "min-height:3em;padding:8px 10px;border:1px solid var(--border);border-radius:10px;" +
      "background:var(--bg);color:var(--text);font-size:.95rem;line-height:1.4;overflow-wrap:anywhere;", parent);
    d.setAttribute("aria-live", "polite");
    return d;
  }
  function hex2(v) { return "0x" + (v < 16 ? "0" : "") + v.toString(16).toUpperCase(); }
  function bin8(v) { var s = (v & 255).toString(2); while (s.length < 8) s = "0" + s; return s.slice(0, 4) + " " + s.slice(4); }
  function ease(f) { return f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2; }

  /* Közös animáció-/lejátszásvezérlő: requestAnimationFrame alapú tweenek és Play-ütemezés. */
  function makeRunner(opts) {
    var raf = 0, playing = false, nextAt = 0, tweens = [], dead = false;
    function loop(ts) {
      raf = 0;
      if (dead) return;
      var still = [];
      for (var i = 0; i < tweens.length; i++) {
        var tw = tweens[i];
        if (tw.t0 == null) tw.t0 = ts;
        var f = Math.min(1, (ts - tw.t0) / tw.dur);
        tw.update(ease(f));
        if (f < 1) still.push(tw);
      }
      tweens = still;
      if (playing && !tweens.length) {
        if (!nextAt) nextAt = ts + opts.interval;
        if (ts >= nextAt) {
          if (opts.canStep()) { opts.step(); nextAt = ts + opts.interval; }
          else setPlaying(false);
        }
      }
      if (tweens.length || playing) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && !dead) raf = requestAnimationFrame(loop); }
    function setPlaying(p) {
      playing = p; nextAt = 0;
      if (opts.onPlayState) opts.onPlayState(p);
      if (p) kick();
    }
    return {
      tween: function (dur, update) {
        if (!(dur > 0)) { update(1); return; }
        tweens.push({ dur: dur, update: update, t0: null }); kick();
      },
      finish: function () { var t = tweens; tweens = []; t.forEach(function (x) { x.update(1); }); },
      play: function () { setPlaying(true); },
      pause: function () { setPlaying(false); },
      isPlaying: function () { return playing; },
      destroy: function () { dead = true; playing = false; tweens = []; if (raf) cancelAnimationFrame(raf); raf = 0; }
    };
  }

  /* Lejátszás / Lépés / Elölről gombsor */
  function controls(parent, h) {
    var r = flexRow(parent);
    var bPlay = button(r, "Lejátszás", function () { h.onInteract(); h.togglePlay(); });
    var bStep = button(r, "Lépés", function () { h.onInteract(); h.step(); });
    var bReset = button(r, "Elölről", function () { h.onInteract(); h.reset(); });
    bPlay.setAttribute("aria-label", "Lejátszás vagy szünet");
    return {
      setPlaying: function (p) { bPlay.textContent = p ? "Szünet" : "Lejátszás"; setOn(bPlay, p); },
      bStep: bStep, bReset: bReset
    };
  }

  /* Bit-tokenek mozgatása útvonal-pontok mentén (polyline interpoláció). */
  function pathPoint(pts, f) {
    var lens = [], total = 0;
    for (var i = 1; i < pts.length; i++) {
      var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      lens.push(l); total += l;
    }
    if (total === 0) return pts[pts.length - 1];
    var d = f * total;
    for (var j = 0; j < lens.length; j++) {
      if (d <= lens[j] || j === lens.length - 1) {
        var g = lens[j] ? Math.min(1, d / lens[j]) : 1;
        return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * g, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * g];
      }
      d -= lens[j];
    }
    return pts[pts.length - 1];
  }

  function makeToken(layer, v, color, w, h) {
    var g = S("g", {}, layer);
    var r = S("rect", { rx: 4, ry: 4, "stroke-width": 2.5 }, g);
    r.style.cssText = "fill:var(--surface);stroke:" + color + ";";
    var t = S("text", { "text-anchor": "middle", "dominant-baseline": "central", "font-weight": 700 }, g, String(v));
    t.style.cssText = "fill:" + color + ";";
    var tok = { g: g, r: r, t: t, v: v, color: color };
    tok.place = function (x, y, ww, hh) {
      g.setAttribute("transform", "translate(" + x.toFixed(1) + "," + y.toFixed(1) + ")");
      r.setAttribute("x", (-ww / 2).toFixed(1)); r.setAttribute("y", (-hh / 2).toFixed(1));
      r.setAttribute("width", ww.toFixed(1)); r.setAttribute("height", hh.toFixed(1));
      t.setAttribute("font-size", Math.min(16, Math.max(10, ww * 0.6)).toFixed(1));
    };
    tok.place(0, 0, w, h);
    return tok;
  }

  function arrowHead(parent, x, y, dir, color) {
    // dir: "r","l","u","d"
    var p;
    if (dir === "r") p = [[x, y], [x - 8, y - 4.5], [x - 8, y + 4.5]];
    else if (dir === "l") p = [[x, y], [x + 8, y - 4.5], [x + 8, y + 4.5]];
    else if (dir === "d") p = [[x, y], [x - 4.5, y - 8], [x + 4.5, y - 8]];
    else p = [[x, y], [x - 4.5, y + 8], [x + 4.5, y + 8]];
    var e = S("polygon", { points: p.map(function (q) { return q.join(","); }).join(" ") }, parent);
    e.style.cssText = "fill:" + color + ";";
    return e;
  }

  /* ------------------------------------------------------------------ */
  /* Statikus SVG ábrák (HTML-stringként a szakaszokba)                  */
  /* ------------------------------------------------------------------ */
  var ST = 'style="stroke:var(--text);fill:none;stroke-width:2"';
  var BOX = 'style="fill:var(--surface);stroke:var(--text);stroke-width:2"';
  var TXT = 'style="fill:var(--text)"';
  var MUT = 'style="fill:var(--muted)"';
  function arr(x, y, dir) {
    var p;
    if (dir === "r") p = [x, y, x - 8, y - 4.5, x - 8, y + 4.5];
    else if (dir === "l") p = [x, y, x + 8, y - 4.5, x + 8, y + 4.5];
    else if (dir === "d") p = [x, y, x - 4.5, y - 8, x + 4.5, y - 8];
    else p = [x, y, x - 4.5, y + 8, x + 4.5, y + 8];
    return '<polygon points="' + p.join(",") + '" style="fill:var(--text)"/>';
  }
  function svgWrap(w, h, label, body) {
    return '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + label +
      '" style="display:block;width:100%;height:auto;max-width:640px;font-family:inherit" font-size="13">' + body + "</svg>";
  }

  // 1. ábra: master–slave összeköttetés, 4 jel + GND
  var FIG_SIGNALS = svgWrap(360, 210, "Master és slave összekötése: SCK, MOSI, MISO, SS és GND",
    '<rect x="8" y="16" width="104" height="182" rx="8" ' + BOX + "/>" +
    '<rect x="248" y="16" width="104" height="182" rx="8" ' + BOX + "/>" +
    '<text x="60" y="36" text-anchor="middle" font-weight="700" ' + TXT + ">Master</text>" +
    '<text x="60" y="52" text-anchor="middle" font-size="11" ' + MUT + ">(mikrovezérlő)</text>" +
    '<text x="300" y="36" text-anchor="middle" font-weight="700" ' + TXT + ">Slave</text>" +
    '<text x="300" y="52" text-anchor="middle" font-size="11" ' + MUT + ">(periféria)</text>" +
    [["SCK", 74, "r", "órajel"], ["MOSI", 106, "r", "adat M → S"], ["MISO", 138, "l", "adat S → M"], ["SS", 170, "r", "kiválasztás (aktív 0)"]].map(function (s) {
      var line = '<line x1="112" y1="' + s[1] + '" x2="248" y2="' + s[1] + '" ' + ST + "/>";
      var a = s[2] === "r" ? arr(247, s[1], "r") : arr(113, s[1], "l");
      var nm = s[0] === "SS" ? '<tspan text-decoration="overline">SS</tspan>' : s[0];
      return line + a +
        '<text x="104" y="' + (s[1] + 4) + '" text-anchor="end" ' + TXT + ">" + nm + "</text>" +
        '<text x="256" y="' + (s[1] + 4) + '" ' + TXT + ">" + nm + "</text>" +
        '<text x="180" y="' + (s[1] - 5) + '" text-anchor="middle" font-size="11" ' + MUT + ">" + s[3] + "</text>";
    }).join("") +
    '<line x1="112" y1="190" x2="248" y2="190" style="stroke:var(--muted);stroke-width:2;stroke-dasharray:5 4"/>' +
    '<text x="180" y="185" text-anchor="middle" font-size="11" ' + MUT + ">GND (közös föld)</text>");

  // 2. ábra: léptetőregiszter-gyűrű blokkvázlata
  function cells(x0, y, labels) {
    var s = "";
    for (var i = 0; i < 8; i++) {
      s += '<rect x="' + (x0 + i * 20) + '" y="' + y + '" width="20" height="30" ' + BOX + "/>" +
        '<text x="' + (x0 + i * 20 + 10) + '" y="' + (y + 20) + '" text-anchor="middle" font-size="12" ' + TXT + ">" + labels[i] + "</text>";
    }
    return s;
  }
  var FIG_RING = svgWrap(400, 214, "Blokkvázlat: a master és a slave 8 bites léptetőregisztere gyűrűvé kapcsolva",
    '<rect x="4" y="4" width="192" height="206" rx="8" style="fill:none;stroke:var(--muted);stroke-dasharray:6 4;stroke-width:1.5"/>' +
    '<rect x="204" y="4" width="192" height="206" rx="8" style="fill:none;stroke:var(--muted);stroke-dasharray:6 4;stroke-width:1.5"/>' +
    '<text x="12" y="20" font-weight="700" ' + TXT + ">MASTER</text>" +
    '<text x="212" y="20" font-weight="700" ' + TXT + ">SLAVE</text>" +
    '<rect x="20" y="28" width="120" height="24" rx="4" ' + BOX + "/>" +
    '<text x="80" y="44" text-anchor="middle" font-size="11" ' + TXT + ">SCK-generátor (f/N)</text>" +
    cells(20, 70, ["7", "6", "5", "4", "3", "2", "1", "0"]) +
    cells(220, 70, ["7", "6", "5", "4", "3", "2", "1", "0"]) +
    '<text x="20" y="66" font-size="10" ' + MUT + '>MSB</text><text x="180" y="66" font-size="10" text-anchor="end" ' + MUT + ">LSB</text>" +
    '<text x="220" y="66" font-size="10" ' + MUT + '>MSB</text><text x="380" y="66" font-size="10" text-anchor="end" ' + MUT + ">LSB</text>" +
    // MISO: slave MSB -> master LSB (közvetlenül)
    '<line x1="220" y1="85" x2="181" y2="85" ' + ST + "/>" + arr(181, 85, "l") +
    '<text x="200" y="80" text-anchor="middle" font-size="10" font-weight="700" ' + TXT + ">MISO</text>" +
    // MOSI: master MSB -> körbe -> slave LSB
    '<polyline points="20,85 11,85 11,122 391,122 391,85 381,85" ' + ST + "/>" + arr(381, 85, "l") +
    '<text x="200" y="117" text-anchor="middle" font-size="10" font-weight="700" ' + TXT + ">MOSI</text>" +
    // SCK
    '<polyline points="140,40 300,40 300,69" ' + ST + "/>" + arr(300, 69, "d") +
    '<line x1="70" y1="52" x2="70" y2="69" ' + ST + "/>" + arr(70, 69, "d") +
    '<text x="220" y="36" text-anchor="middle" font-size="10" font-weight="700" ' + TXT + ">SCK</text>" +
    // vételi pufferek
    '<rect x="20" y="140" width="160" height="24" rx="4" ' + BOX + "/>" +
    '<text x="100" y="156" text-anchor="middle" font-size="11" ' + TXT + ">adatregiszter / vételi puffer</text>" +
    '<rect x="220" y="140" width="160" height="24" rx="4" ' + BOX + "/>" +
    '<text x="300" y="156" text-anchor="middle" font-size="11" ' + TXT + ">adatregiszter / vételi puffer</text>" +
    '<line x1="150" y1="102" x2="150" y2="138" style="stroke:var(--muted);stroke-width:2"/>' +
    '<line x1="350" y1="102" x2="350" y2="138" style="stroke:var(--muted);stroke-width:2"/>' +
    '<text x="146" y="134" text-anchor="end" font-size="9" ' + MUT + ">8 bit párh.</text>" +
    // SS
    '<rect x="20" y="176" width="90" height="24" rx="4" ' + BOX + "/>" +
    '<text x="65" y="192" text-anchor="middle" font-size="11" ' + TXT + ">SS kimenet</text>" +
    '<rect x="290" y="176" width="90" height="24" rx="4" ' + BOX + "/>" +
    '<text x="335" y="192" text-anchor="middle" font-size="11" ' + TXT + ">vezérlés</text>" +
    '<line x1="110" y1="188" x2="289" y2="188" ' + ST + "/>" + arr(289, 188, "r") +
    '<text x="200" y="183" text-anchor="middle" font-size="10" font-weight="700" ' + TXT + '><tspan text-decoration="overline">SS</tspan></text>');

  // 3. ábra: független SS vonalak (közvetlen eszközkiválasztás). Az interaktív widget is ezt használja.
  function indepSvgBody() {
    var s = "";
    s += '<rect x="8" y="14" width="84" height="262" rx="8" ' + BOX + "/>" +
      '<text x="50" y="34" text-anchor="middle" font-weight="700" ' + TXT + ">Master</text>";
    var mp = [["SCK", 46], ["MOSI", 66], ["MISO", 86], ["SS1", 200], ["SS2", 222], ["SS3", 244]];
    mp.forEach(function (p) {
      s += '<text x="86" y="' + (p[1] + 4) + '" text-anchor="end" font-size="11" ' + TXT + ">" + p[0] + "</text>";
    });
    var tops = [14, 110, 206];
    var bx = [140, 160, 180];
    // buszok (közös vonalak)
    s += '<polyline data-w="sck" points="92,46 140,46 140,' + (tops[2] + 18) + '" ' + ST + "/>";
    s += '<polyline data-w="mosi" points="92,66 160,66 160,' + (tops[2] + 34) + '" ' + ST + "/>";
    s += '<polyline data-w="misobus" points="92,86 180,86 180,' + (tops[2] + 50) + '" ' + ST + "/>";
    s += '<text x="136" y="41" text-anchor="end" font-size="9" ' + MUT + ">SCK</text>";
    s += '<text x="136" y="61" text-anchor="end" font-size="9" ' + MUT + ">MOSI</text>";
    s += '<text x="136" y="81" text-anchor="end" font-size="9" ' + MUT + ">MISO</text>";
    tops.forEach(function (t, k) {
      var n = k + 1;
      s += '<rect data-slave="' + n + '" x="262" y="' + t + '" width="130" height="70" rx="8" ' + BOX + "/>";
      s += '<text x="378" y="' + (t + 22) + '" text-anchor="end" font-weight="700" ' + TXT + ">Slave " + n + "</text>";
      var pins = [["SCK", t + 18], ["MOSI", t + 34], ["MISO", t + 50], ["SS", t + 64]];
      pins.forEach(function (p) {
        var nm = p[0] === "SS" ? '<tspan text-decoration="overline">SS</tspan>' : p[0];
        s += '<text x="268" y="' + (p[1] + 4) + '" font-size="10" ' + TXT + ">" + nm + "</text>";
      });
      s += '<line x1="140" y1="' + (t + 18) + '" x2="262" y2="' + (t + 18) + '" ' + ST + "/>";
      s += '<circle cx="140" cy="' + (t + 18) + '" r="3" style="fill:var(--text)"/>';
      s += '<line x1="160" y1="' + (t + 34) + '" x2="262" y2="' + (t + 34) + '" ' + ST + "/>";
      s += '<circle cx="160" cy="' + (t + 34) + '" r="3" style="fill:var(--text)"/>';
      s += '<line data-w="miso' + n + '" x1="180" y1="' + (t + 50) + '" x2="262" y2="' + (t + 50) + '" ' + ST + "/>";
      s += '<circle cx="180" cy="' + (t + 50) + '" r="3" style="fill:var(--text)"/>';
      s += '<text data-z="' + n + '" x="302" y="' + (t + 54) + '" font-size="10" font-weight="700" ' + MUT + "></text>";
      var my = mp[3 + k][1], vx = 206 + k * 16, sy = t + 64;
      s += '<polyline data-w="ss' + n + '" points="92,' + my + " " + vx + "," + my + " " + vx + "," + sy + " 262," + sy + '" ' + ST + "/>";
      s += '<text data-l="' + n + '" x="' + (vx + 4) + '" y="' + (my - 4) + '" font-size="10" font-weight="700" ' + MUT + "></text>";
    });
    s += arr(262, tops[0] + 64, "r") + arr(262, tops[1] + 64, "r") + arr(262, tops[2] + 64, "r");
    return s;
  }
  var FIG_INDEP = svgWrap(400, 290, "Több slave független SS vonalakkal: közös SCK, MOSI, MISO, slave-enként külön SS", indepSvgBody());

  // 4. ábra: daisy-chain kapcsolás
  var FIG_DAISY = svgWrap(400, 200, "Daisy-chain: MOSI → 1. slave → 2. slave → 3. slave → MISO, közös SCK és SS",
    '<rect x="8" y="18" width="80" height="170" rx="8" ' + BOX + "/>" +
    '<text x="48" y="36" text-anchor="middle" font-weight="700" ' + TXT + ">Master</text>" +
    '<text x="82" y="62" text-anchor="end" font-size="11" ' + TXT + ">SCK</text>" +
    '<text x="82" y="84" text-anchor="end" font-size="11" ' + TXT + ">MOSI</text>" +
    '<text x="82" y="124" text-anchor="end" font-size="11" ' + TXT + '><tspan text-decoration="overline">SS</tspan></text>' +
    '<text x="82" y="164" text-anchor="end" font-size="11" ' + TXT + ">MISO</text>" +
    [120, 210, 300].map(function (x, k) {
      return '<rect x="' + x + '" y="60" width="62" height="80" rx="8" ' + BOX + "/>" +
        '<text x="' + (x + 31) + '" y="104" text-anchor="middle" font-weight="700" ' + TXT + ">" + (k + 1) + ".</text>" +
        '<text x="' + (x + 4) + '" y="78" font-size="9" ' + TXT + ">DIN</text>" +
        '<text x="' + (x + 58) + '" y="78" font-size="9" text-anchor="end" ' + TXT + ">DOUT</text>" +
        '<line x1="' + (x + 31) + '" y1="40" x2="' + (x + 31) + '" y2="60" ' + ST + "/>" + arr(x + 31, 60, "d") +
        '<circle cx="' + (x + 31) + '" cy="40" r="3" style="fill:var(--text)"/>' +
        '<line x1="' + (x + 31) + '" y1="150" x2="' + (x + 31) + '" y2="140" ' + ST + "/>" + arr(x + 31, 140, "u") +
        '<circle cx="' + (x + 31) + '" cy="150" r="3" style="fill:var(--text)"/>';
    }).join("") +
    '<polyline points="88,58 88,40 331,40" ' + ST + "/>" +
    '<polyline points="88,120 104,120 104,150 331,150" ' + ST + "/>" +
    '<line x1="88" y1="80" x2="120" y2="80" ' + ST + "/>" + arr(120, 80, "r") +
    '<line x1="182" y1="80" x2="210" y2="80" ' + ST + "/>" + arr(210, 80, "r") +
    '<line x1="272" y1="80" x2="300" y2="80" ' + ST + "/>" + arr(300, 80, "r") +
    '<polyline points="362,80 388,80 388,176 96,176 96,160 89,160" ' + ST + "/>" + arr(89, 160, "l") +
    '<text x="230" y="35" text-anchor="middle" font-size="10" ' + MUT + ">SCK (közös)</text>" +
    '<text x="230" y="164" text-anchor="middle" font-size="10" ' + MUT + ">SS (közös)</text>" +
    '<text x="240" y="191" text-anchor="middle" font-size="10" ' + MUT + ">utolsó DOUT → master MISO</text>");

  // 5. ábra: SPI egység egy MCU-ban (ATmega328P „SPI Block Diagram” alapján, egyszerűsítve)
  function bx(x, y, w, h, t1, t2) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" ' + BOX + "/>" +
      '<text x="' + (x + w / 2) + '" y="' + (y + (t2 ? h / 2 - 2 : h / 2 + 4)) + '" text-anchor="middle" font-size="11" ' + TXT + ">" + t1 + "</text>" +
      (t2 ? '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 11) + '" text-anchor="middle" font-size="9" ' + MUT + ">" + t2 + "</text>" : "");
  }
  function pin(x, y, name) {
    return '<rect x="' + (x - 22) + '" y="' + (y - 11) + '" width="44" height="22" rx="11" style="fill:var(--bg);stroke:var(--accent);stroke-width:2"/>' +
      '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" font-size="10" font-weight="700" ' + TXT + ">" + name + "</text>";
  }
  var FIG_MCU = svgWrap(420, 300, "Az SPI egység blokkvázlata egy mikrovezérlőben",
    '<rect x="2" y="4" width="352" height="292" rx="8" style="fill:none;stroke:var(--muted);stroke-dasharray:6 4;stroke-width:1.5"/>' +
    '<text x="12" y="20" font-weight="700" font-size="12" ' + TXT + ">MCU – SPI egység</text>" +
    bx(18, 30, 146, 40, "Órajelosztó / választó", "f_osc/2 … f_osc/128") +
    bx(18, 90, 146, 40, "SPCR (vezérlőregiszter)", "SPE, MSTR, CPOL, CPHA, DORD") +
    bx(18, 150, 146, 40, "SPSR (állapotregiszter)", "SPIF, WCOL, SPI2X") +
    bx(184, 30, 140, 40, "SPI vezérlőlogika", "léptetés, bitszámláló") +
    bx(184, 90, 140, 40, "Léptetőregiszter (8 bit)", "SPDR írása ide tölt") +
    bx(184, 150, 140, 40, "Olvasási puffer", "SPDR olvasása innen") +
    bx(184, 215, 140, 40, "Lábirány-logika", "SPE/MSTR: bemenetek felülbírálása") +
    '<line x1="164" y1="50" x2="183" y2="50" ' + ST + "/>" + arr(183, 50, "r") +
    '<polyline points="164,110 174,110 174,62 183,62" ' + ST + "/>" + arr(183, 62, "r") +
    '<polyline points="164,170 174,170 174,110" ' + ST + "/>" +
    '<line x1="254" y1="70" x2="254" y2="89" ' + ST + "/>" + arr(254, 89, "d") +
    '<line x1="254" y1="130" x2="254" y2="149" ' + ST + "/>" + arr(254, 149, "d") +
    '<text x="260" y="144" font-size="9" ' + MUT + ">8 bit után</text>" +
    '<polyline points="18,110 10,110 10,235 183,235" ' + ST + "/>" + arr(183, 235, "r") +
    '<text x="16" y="229" font-size="9" ' + MUT + ">MSTR, SPE</text>" +
    '<line x1="324" y1="50" x2="364" y2="50" ' + ST + "/>" +
    '<polyline points="324,110 342,110 342,96 364,96" ' + ST + "/>" +
    '<polyline points="342,110 342,128 364,128" ' + ST + "/>" +
    '<line x1="324" y1="235" x2="364" y2="235" ' + ST + "/>" +
    pin(388, 50, "SCK") + pin(388, 96, "MOSI") + pin(388, 128, "MISO") + pin(388, 235, "SS") +
    '<text x="12" y="264" font-size="9" ' + MUT + ">Lábirány: az SPE/MSTR csak a bemeneti lábakat állítja be automatikusan</text>" +
    '<text x="12" y="276" font-size="9" ' + MUT + ">(master: MISO; slave: MOSI, SCK, SS). A kimeneti lábakat (master: MOSI,</text>" +
    '<text x="12" y="288" font-size="9" ' + MUT + ">SCK; slave: MISO) a programnak kell kimenetre állítania (DDRB).</text>");

  /* ------------------------------------------------------------------ */
  /* 1. widget: léptetőregiszter-gyűrű                                   */
  /* ------------------------------------------------------------------ */
  function ringWidget(el, ctx) {
    ctx = ctx || {};
    var onInteract = function () { if (ctx.onInteract) ctx.onInteract(); };
    var RM = !!ctx.reducedMotion;
    var wrap = H("div", "max-width:100%;", el);

    var inRow = flexRow(wrap);
    function hexInput(label, val) {
      var lab = H("label", "display:flex;align-items:center;gap:6px;flex:1 1 140px;font-weight:600;", inRow);
      H("span", "", lab, label + " 0x");
      var i = H("input", "min-height:44px;width:4.2em;font:inherit;font-family:monospace;padding:6px 8px;border-radius:8px;" +
        "border:1px solid var(--border);background:var(--surface);color:var(--text);text-transform:uppercase;", lab);
      i.type = "text"; i.maxLength = 2; i.value = val; i.setAttribute("autocomplete", "off");
      i.setAttribute("spellcheck", "false"); i.setAttribute("aria-label", label + " (hexadecimális)");
      i.addEventListener("input", function () {
        if (/^[0-9a-fA-F]{1,2}$/.test(i.value)) { i.style.borderColor = "var(--border)"; onInteract(); reset(); }
        else i.style.borderColor = "var(--bad)";
      });
      return i;
    }
    var mIn = hexInput("Master", "A7");
    var sIn = hexInput("Slave", "3C");
    button(inRow, "Véletlen", function () {
      onInteract();
      mIn.value = hex2(Math.floor(Math.random() * 256)).slice(2);
      sIn.value = hex2(Math.floor(Math.random() * 256)).slice(2);
      reset();
    });

    var svg = svgRoot(wrap, 400, 250, "Master és slave léptetőregisztere gyűrűbe kapcsolva");
    var X0 = 60, CW = 36, YM = 68, YS = 188, YMOSI = 125, YMISO = 232;
    function cx(c) { return X0 + CW * c + CW / 2; }
    var stat = S("g", {}, svg);
    var tM = S("text", { x: X0, y: 22, "font-weight": 700, "font-size": 14 }, stat, "Master léptetőregiszter");
    tM.style.fill = "var(--text)";
    var tS = S("text", { x: X0, y: 150, "font-weight": 700, "font-size": 14 }, stat, "Slave léptetőregiszter");
    tS.style.fill = "var(--text)";
    var hexM = S("text", { x: X0 + 8 * CW, y: 22, "text-anchor": "end", "font-size": 14, "font-family": "monospace" }, stat, "");
    hexM.style.fill = "var(--text)";
    var hexS = S("text", { x: X0 + 8 * CW, y: 150, "text-anchor": "end", "font-size": 14, "font-family": "monospace" }, stat, "");
    hexS.style.fill = "var(--text)";
    [YM, YS].forEach(function (y) {
      for (var c = 0; c < 8; c++) {
        var r = S("rect", { x: X0 + CW * c, y: y - 18, width: CW, height: 36 }, stat);
        r.style.cssText = "fill:var(--bg);stroke:var(--border);stroke-width:1.5;";
        var t = S("text", { x: cx(c), y: y - 23, "text-anchor": "middle", "font-size": 10 }, stat, "b" + (7 - c));
        t.style.fill = "var(--muted)";
      }
    });
    function wire(d) { var p = S("path", { d: d, fill: "none", "stroke-width": 2.5 }, stat); p.style.stroke = "var(--muted)"; return p; }
    var wMOSI = wire("M60," + YM + " H30 V" + YMOSI + " H362 V" + YS + " H350");
    var wMISO = wire("M60," + YS + " H30 V" + YMISO + " H385 V" + YM + " H350");
    var aMOSI = arrowHead(stat, 349, YS, "l", "var(--muted)");
    var aMISO = arrowHead(stat, 349, YM, "l", "var(--muted)");
    var lMOSI = S("text", { x: 196, y: YMOSI - 6, "text-anchor": "middle", "font-size": 13, "font-weight": 700 }, stat, "MOSI");
    var lMISO = S("text", { x: 196, y: YMISO - 6, "text-anchor": "middle", "font-size": 13, "font-weight": 700 }, stat, "MISO");
    lMOSI.style.fill = "var(--text)"; lMISO.style.fill = "var(--text)";
    var layer = S("g", {}, svg);

    var status = statusBox(wrap);
    var ctl = controls(wrap, {
      onInteract: onInteract,
      togglePlay: function () {
        if (runner.isPlaying()) runner.pause();
        else { if (k >= 8) reset(); runner.play(); }
      },
      step: function () { runner.pause(); runner.finish(); step(); },
      reset: function () { runner.pause(); reset(); }
    });
    var runner = makeRunner({
      interval: 900,
      canStep: function () { return k < 8; },
      step: function () { step(); },
      onPlayState: function (p) { ctl.setPlaying(p); }
    });

    // Áramlási sorrend: p=0..7 master b0..b7 (b0 = jobb szélső cella), p=8..15 slave b0..b7.
    function slotXY(p) {
      return p < 8 ? [cx(7 - p), YM] : [cx(15 - p), YS];
    }
    function route(p) {
      var a = slotXY(p), b = slotXY((p + 1) % 16);
      if (p === 7) return [a, [30, YM], [30, YMOSI], [362, YMOSI], [362, YS], b];
      if (p === 15) return [a, [30, YS], [30, YMISO], [385, YMISO], [385, YM], b];
      return [a, b];
    }
    var tokens = [], k = 0, M0 = 0, S0 = 0;

    function regVal(base) { // base 0: master, 8: slave
      var v = 0;
      tokens.forEach(function (t) { if (t.p >= base && t.p < base + 8) v |= t.v << (t.p - base); });
      return v;
    }
    function setWires(active, mb, sb) {
      wMOSI.style.stroke = active ? "var(--sig1)" : "var(--muted)";
      wMISO.style.stroke = active ? "var(--sig2)" : "var(--muted)";
      aMOSI.style.fill = wMOSI.style.stroke; aMISO.style.fill = wMISO.style.stroke;
      lMOSI.textContent = active ? "MOSI = " + mb : "MOSI";
      lMISO.textContent = active ? "MISO = " + sb : "MISO";
    }
    function show() {
      var mv = regVal(0), sv = regVal(8);
      hexM.textContent = hex2(mv);
      hexS.textContent = hex2(sv);
      var txt = "SCK: " + k + " / 8 órajel. Master = " + hex2(mv) + " (" + bin8(mv) + "), slave = " + hex2(sv) + " (" + bin8(sv) + ").";
      if (k === 0) txt += " A master eredeti bitjei az egyik, a slave eredeti bitjei a másik színnel vannak keretezve.";
      if (k === 8) txt += " Kész: a két bájt kicserélődött (master ← " + hex2(S0) + ", slave ← " + hex2(M0) + ").";
      status.textContent = txt;
    }
    function reset() {
      runner.finish();
      while (layer.firstChild) layer.removeChild(layer.firstChild);
      M0 = parseInt(mIn.value, 16) || 0; S0 = parseInt(sIn.value, 16) || 0;
      tokens = [];
      for (var p = 0; p < 16; p++) {
        var src = p < 8 ? M0 : S0, bit = (src >> (p % 8)) & 1;
        var tok = makeToken(layer, bit, p < 8 ? "var(--sig1)" : "var(--sig2)", 30, 30);
        tok.p = p; var xy = slotXY(p); tok.place(xy[0], xy[1], 30, 30);
        tokens.push(tok);
      }
      k = 0; setWires(false); show();
    }
    function step() {
      if (k >= 8) return;
      var mb = 0, sb = 0;
      tokens.forEach(function (t) { if (t.p === 7) mb = t.v; if (t.p === 15) sb = t.v; });
      setWires(true, mb, sb);
      var moves = tokens.map(function (t) { var r = route(t.p); t.p = (t.p + 1) % 16; return { t: t, r: r }; });
      k++;
      runner.tween(RM ? 0 : 650, function (f) {
        moves.forEach(function (m) { var q = pathPoint(m.r, f); m.t.place(q[0], q[1], 30, 30); });
        if (f >= 1) { setWires(false); }
      });
      show();
      status.textContent = k + ". órajel: a master kiadta MSB-jét (" + mb + ") a MOSI-ra, a slave az MSB-jét (" + sb +
        ") a MISO-ra; mindkét regiszter balra lépett, és az LSB-be beírta a beérkezett bitet. " + status.textContent;
    }
    reset();
    if (RM) { for (var i = 0; i < 8; i++) step(); runner.finish(); show(); status.textContent = "Csökkentett mozgás: a végállapot látható. " + status.textContent + " Az „Elölről” gombbal kézzel léptethető."; }
    return function cleanup() { runner.destroy(); };
  }

  /* ------------------------------------------------------------------ */
  /* 2. widget: SPI idődiagram, választható CPOL/CPHA mód                */
  /* ------------------------------------------------------------------ */
  function timingWidget(el, ctx) {
    ctx = ctx || {};
    var onInteract = function () { if (ctx.onInteract) ctx.onInteract(); };
    var MOSI_B = 0xA6, MISO_B = 0x3B;
    var mode = 0, stepN = 0;
    var wrap = H("div", "max-width:100%;", el);
    var mRow = flexRow(wrap);
    var modeBtns = [0, 1, 2, 3].map(function (m) {
      var b = button(mRow, "Mód " + m, function () { onInteract(); runner.pause(); mode = m; stepN = 0; draw(); });
      b.style.flex = "1 1 60px";
      return b;
    });
    var info = H("div", "font-size:.95rem;margin:4px 0 6px;color:var(--text);", wrap);
    var svg = svgRoot(wrap, 460, 262, "SPI idődiagram: SS, SCK, MOSI, MISO");
    var legend = H("div", "font-size:.85rem;color:var(--muted);margin:4px 0;", wrap);
    legend.innerHTML = '<span style="color:var(--good);font-weight:700">│ zöld</span>: mintavételi él (a vevő ekkor olvassa be a bitet) · ' +
      '<span style="color:var(--warn);font-weight:700">│ narancs</span>: léptető él (az adó ekkor teszi ki a következő bitet) · ' +
      'szürke sáv: érvénytelen/nem definiált adat · szaggatott: nagyimpedanciás (Hi-Z).';
    var status = statusBox(wrap);
    var ctl = controls(wrap, {
      onInteract: onInteract,
      togglePlay: function () {
        if (runner.isPlaying()) runner.pause();
        else { if (stepN >= events().length) { stepN = 0; draw(); } runner.play(); }
      },
      step: function () { runner.pause(); doStep(); },
      reset: function () { runner.pause(); stepN = 0; draw(); }
    });
    var runner = makeRunner({
      interval: 750,
      canStep: function () { return stepN < events().length; },
      step: function () { doStep(); },
      onPlayState: function (p) { ctl.setPlaying(p); }
    });

    var L = 46, U = 21, T_END = 19.5;
    function X(t) { return L + t * U; }
    var ROWS = { SS: 34, SCK: 94, MOSI: 154, MISO: 214 }, HGT = 30;
    function cpol() { return mode >> 1; }
    function cpha() { return mode & 1; }
    function bitOf(byte, k) { return (byte >> (7 - k)) & 1; } // k=0: MSB

    // Események: SS↓ (t=1), 16 SCK él (t=2..17), SS↑ (t=18.5)
    function events() {
      var ev = [{ t: 1, kind: "ssdown" }];
      for (var j = 0; j < 16; j++) {
        var leading = j % 2 === 0;
        var sample = cpha() === 0 ? leading : !leading;
        var rising = leading ? cpol() === 0 : cpol() === 1;
        ev.push({ t: 2 + j, kind: sample ? "sample" : "shift", j: j, bit: Math.floor(j / 2), rising: rising, leading: leading });
      }
      ev.push({ t: 18.5, kind: "ssup" });
      return ev;
    }
    function dataSegs(byte, isMiso) {
      var segs = [];
      if (cpha() === 0) {
        segs.push({ a: 0, b: 1, ty: isMiso ? "z" : "x" });
        for (var k = 0; k < 8; k++) segs.push({ a: k === 0 ? 1 : 2 * k + 1, b: 2 * k + 3, ty: "bit", v: bitOf(byte, k), k: k });
        segs.push({ a: 17, b: 18.5, ty: "x" });
      } else {
        segs.push({ a: 0, b: 1, ty: isMiso ? "z" : "x" });
        segs.push({ a: 1, b: 2, ty: "x" });
        for (var k2 = 0; k2 < 8; k2++) segs.push({ a: 2 + 2 * k2, b: 4 + 2 * k2, ty: "bit", v: bitOf(byte, k2), k: k2 });
        segs.push({ a: 18, b: 18.5, ty: "x" });
      }
      segs.push({ a: 18.5, b: T_END, ty: isMiso ? "z" : "x" });
      return segs;
    }
    function line(x1, y1, x2, y2, css, parent) {
      var l = S("line", { x1: x1, y1: y1, x2: x2, y2: y2 }, parent || svg); l.style.cssText = css; return l;
    }
    function drawData(top, segs, color, label) {
      var prev = null;
      segs.forEach(function (s) {
        if (s.ty === "bit") {
          var y = s.v ? top : top + HGT;
          line(X(s.a), y, X(s.b), y, "stroke:" + color + ";stroke-width:2.5");
          if (prev && prev.ty === "bit" && prev.v !== s.v) line(X(s.a), top, X(s.a), top + HGT, "stroke:" + color + ";stroke-width:2.5");
          var t = S("text", { x: (X(s.a) + X(s.b)) / 2, y: top + HGT / 2 + 4, "text-anchor": "middle", "font-size": 13, "font-weight": 700 }, svg, String(s.v));
          t.style.cssText = "fill:var(--muted);paint-order:stroke;stroke:var(--surface);stroke-width:3px;";
        } else if (s.ty === "x") {
          var r = S("rect", { x: X(s.a), y: top, width: X(s.b) - X(s.a), height: HGT }, svg);
          r.style.cssText = "fill:var(--muted);opacity:.18";
        } else {
          line(X(s.a), top + HGT / 2, X(s.b), top + HGT / 2, "stroke:var(--muted);stroke-width:2;stroke-dasharray:4 4");
          if (s.b - s.a > 0.8) {
            var z = S("text", { x: (X(s.a) + X(s.b)) / 2, y: top + HGT / 2 - 4, "text-anchor": "middle", "font-size": 11 }, svg, "Z");
            z.style.fill = "var(--muted)";
          }
        }
        prev = s;
      });
      var lt = S("text", { x: 2, y: top + HGT / 2 + 5, "font-size": 13, "font-weight": 700 }, svg, label);
      lt.style.fill = "var(--text)";
    }

    function draw() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      modeBtns.forEach(function (b, i) { setOn(b, i === mode); });
      var ev = events();
      var sampleRise = cpol() === cpha() ? "felfutó" : "lefutó"; // mód 0,3: felfutó; mód 1,2: lefutó
      var shiftEdge = sampleRise === "felfutó" ? "lefutó" : "felfutó";
      info.innerHTML = "<strong>Mód " + mode + "</strong>: CPOL = " + cpol() + " (SCK nyugalmi szintje " + (cpol() ? "magas" : "alacsony") +
        "), CPHA = " + cpha() + " (mintavétel az " + (cpha() ? "2., hátsó" : "1., vezető") + " élen). Mintavétel: <strong>" + sampleRise +
        "</strong> él, léptetés: <strong>" + shiftEdge + "</strong> él.";

      // élek jelölése (halványan)
      ev.forEach(function (e, i) {
        if (e.kind === "sample" || e.kind === "shift") {
          var col = e.kind === "sample" ? "var(--good)" : "var(--warn)";
          line(X(e.t), ROWS.SCK - 6, X(e.t), ROWS.MISO + HGT + 4, "stroke:" + col + ";stroke-width:1.5;opacity:.35;stroke-dasharray:3 3");
          var n = S("text", { x: X(e.t), y: ROWS.SCK - 9, "text-anchor": "middle", "font-size": 10 }, svg, String(e.j + 1));
          n.style.fill = col;
        }
      });
      // SS
      var ssC = "stroke:var(--sig3);stroke-width:2.5;fill:none";
      var ssP = S("path", { d: "M" + X(0) + "," + ROWS.SS + " H" + X(1) + " V" + (ROWS.SS + HGT) + " H" + X(18.5) + " V" + ROWS.SS + " H" + X(T_END) }, svg);
      ssP.style.cssText = ssC;
      var ssl = S("text", { x: 2, y: ROWS.SS + HGT / 2 + 5, "font-size": 13, "font-weight": 700 }, svg);
      ssl.style.fill = "var(--text)";
      var tsp = S("tspan", { "text-decoration": "overline" }, ssl, "SS");
      void tsp;
      // SCK
      var idleY = cpol() ? ROWS.SCK : ROWS.SCK + HGT, actY = cpol() ? ROWS.SCK + HGT : ROWS.SCK;
      var d = "M" + X(0) + "," + idleY + " H" + X(2);
      for (var j = 0; j < 16; j++) { var y = j % 2 === 0 ? actY : idleY; d += " V" + y + " H" + X(j + 3 > 17 ? T_END : j + 3); }
      var sckP = S("path", { d: d }, svg);
      sckP.style.cssText = "stroke:var(--sig4);stroke-width:2.5;fill:none";
      var sl = S("text", { x: 2, y: ROWS.SCK + HGT / 2 + 5, "font-size": 13, "font-weight": 700 }, svg, "SCK");
      sl.style.fill = "var(--text)";
      drawData(ROWS.MOSI, dataSegs(MOSI_B, false), "var(--sig1)", "MOSI");
      drawData(ROWS.MISO, dataSegs(MISO_B, true), "var(--sig2)", "MISO");

      // aktuális lépés kiemelése
      var slaveGot = "", masterGot = "";
      var nSamples = 0;
      for (var i = 0; i < stepN; i++) if (ev[i].kind === "sample") nSamples++;
      for (var b = 0; b < 8; b++) {
        slaveGot += (b < nSamples ? bitOf(MOSI_B, b) : "·") + (b === 3 ? " " : "");
        masterGot += (b < nSamples ? bitOf(MISO_B, b) : "·") + (b === 3 ? " " : "");
      }
      var msg;
      if (stepN === 0) {
        msg = "Nyugalmi állapot: SS = 1, SCK a CPOL szerinti szinten (" + (cpol() ? "magas" : "alacsony") + "). Nyomd meg a Lépés gombot.";
      } else {
        var e = ev[stepN - 1];
        var col = e.kind === "sample" ? "var(--good)" : e.kind === "shift" ? "var(--warn)" : "var(--sig3)";
        line(X(e.t), ROWS.SS - 4, X(e.t), ROWS.MISO + HGT + 6, "stroke:" + col + ";stroke-width:3.5");
        var c = S("circle", { cx: X(e.t), cy: e.kind === "ssdown" || e.kind === "ssup" ? ROWS.SS + HGT / 2 : ROWS.SCK + HGT / 2, r: 6 }, svg);
        c.style.fill = col;
        if (e.kind === "ssdown") {
          msg = "SS ↓ (lefutó él): a slave ki van választva, a MISO kimenete meghajtott lesz. " +
            (cpha() === 0 ? "CPHA = 0: a master és a slave MÁR MOST kiteszi az első bitet (MSB) a MOSI-ra, ill. a MISO-ra, mert az 1. él már mintavételi él."
              : "CPHA = 1: az első bitet csak az 1. (vezető) SCK-él teszi ki, addig a vonalak értéke nem definiált.");
        } else if (e.kind === "ssup") {
          msg = "SS ↑ (felfutó él): a keret vége. A slave MISO-ja nagyimpedanciás lesz; sok eszköz ekkor hajtja végre a parancsot vagy veszi át (latch) az adatot.";
        } else {
          var edge = (e.rising ? "felfutó" : "lefutó") + " (" + (e.leading ? "vezető" : "hátsó") + ")";
          if (e.kind === "sample") {
            msg = (e.j + 1) + ". él, " + edge + ": MINTAVÉTEL – a slave beolvassa a MOSI-t (b" + (7 - e.bit) + " = " + bitOf(MOSI_B, e.bit) +
              "), a master a MISO-t (b" + (7 - e.bit) + " = " + bitOf(MISO_B, e.bit) + ").";
          } else {
            var nb = cpha() === 0 ? e.bit + 1 : e.bit;
            msg = (e.j + 1) + ". él, " + edge + ": LÉPTETÉS – " + (nb <= 7 ? "mindkét adó kiteszi a b" + (7 - nb) + " bitet a vonalára."
              : "nincs több bit; a vonal értéke innentől nem definiált.");
          }
        }
      }
      status.innerHTML = "";
      H("div", "margin-bottom:4px;", status, "Lépés " + stepN + " / " + ev.length + ": " + msg);
      H("div", "font-family:monospace;", status, "Slave vette (MOSI): " + slaveGot + (nSamples === 8 ? "  = " + hex2(MOSI_B) : ""));
      H("div", "font-family:monospace;", status, "Master vette (MISO): " + masterGot + (nSamples === 8 ? "  = " + hex2(MISO_B) : ""));
    }
    function doStep() { if (stepN < events().length) { stepN++; draw(); } }
    if (ctx.reducedMotion) stepN = events().length;
    draw();
    return function cleanup() { runner.destroy(); };
  }

  /* ------------------------------------------------------------------ */
  /* 3. widget: több slave – független SS vs. daisy-chain                */
  /* ------------------------------------------------------------------ */
  function multiSlaveWidget(el, ctx) {
    ctx = ctx || {};
    var onInteract = function () { if (ctx.onInteract) ctx.onInteract(); };
    var RM = !!ctx.reducedMotion;
    var wrap = H("div", "max-width:100%;", el);
    var tRow = flexRow(wrap);
    var bInd = button(tRow, "Független SS vonalak", function () { onInteract(); show("ind"); });
    var bDc = button(tRow, "Daisy-chain", function () { onInteract(); show("dc"); });
    var body = H("div", "", wrap);
    var sub = null;
    function show(which) {
      if (sub) sub();
      sub = null;
      while (body.firstChild) body.removeChild(body.firstChild);
      setOn(bInd, which === "ind"); setOn(bDc, which === "dc");
      sub = which === "ind" ? indepView(body) : daisyView(body);
    }

    function indepView(root) {
      var r = flexRow(root);
      var sel = [1];
      var btns = [1, 2, 3].map(function (n) {
        var b = button(r, "SS" + n + " = 0", function () { onInteract(); sel = [n]; paint(); });
        b.style.flex = "1 1 70px";
        return b;
      });
      var bErr = button(r, "Hiba: SS1 és SS2 is 0", function () { onInteract(); sel = [1, 2]; paint(); });
      bErr.style.flex = "1 1 150px";
      var holder = H("div", "", root);
      holder.innerHTML = svgWrap(400, 290, "Független SS vonalak, kiválasztható slave", indepSvgBody());
      var svg = holder.firstChild;
      svg.style.maxWidth = "100%";
      var st = statusBox(root);
      function q(a) { return svg.querySelector(a); }
      function paint() {
        var bad = sel.length > 1;
        btns.forEach(function (b, i) { setOn(b, !bad && sel[0] === i + 1); });
        setOn(bErr, bad);
        [1, 2, 3].forEach(function (n) {
          var on = sel.indexOf(n) >= 0;
          var ss = q('[data-w="ss' + n + '"]');
          ss.style.stroke = on ? "var(--accent)" : "var(--text)";
          ss.style.strokeWidth = on ? "4" : "2";
          var lab = q('[data-l="' + n + '"]');
          lab.textContent = on ? "0" : "1";
          lab.style.fill = on ? "var(--accent)" : "var(--muted)";
          var mi = q('[data-w="miso' + n + '"]');
          mi.style.stroke = on ? (bad ? "var(--bad)" : "var(--sig2)") : "var(--muted)";
          mi.style.strokeDasharray = on ? "none" : "5 4";
          mi.style.strokeWidth = on ? "4" : "2";
          var z = q('[data-z="' + n + '"]');
          z.textContent = on ? (bad ? "ütközés!" : "meghajtva") : "Hi-Z";
          z.style.fill = on ? (bad ? "var(--bad)" : "var(--sig2)") : "var(--muted)";
          var box = q('[data-slave="' + n + '"]');
          box.style.stroke = on ? (bad ? "var(--bad)" : "var(--accent)") : "var(--text)";
          box.style.strokeWidth = on ? "3.5" : "2";
        });
        var mb = q('[data-w="misobus"]');
        mb.style.stroke = bad ? "var(--bad)" : "var(--sig2)";
        mb.style.strokeWidth = "3";
        if (bad) {
          st.textContent = "HIBA – buszütközés (bus contention): két kiválasztott slave push-pull kimenete egyszerre hajtja a közös MISO vonalat. " +
            "Ha az egyik 1-et, a másik 0-t ad, a két kimenet között nagy áram folyik, a vonal szintje nem definiált. Ezért egyszerre mindig csak egy SS lehet aktív.";
        } else {
          st.textContent = "Slave " + sel[0] + " kiválasztva (SS" + sel[0] + " = 0). Az SCK és a MOSI minden slave-hez eljut, de csak a kiválasztott dolgozza fel; " +
            "a többi slave MISO kimenete nagyimpedanciás (Hi-Z), így nem zavarja a közös MISO vonalat. Vezetékek: 3 közös + 3 SS = 6 jelvezeték (+ GND); általánosan 3 + N.";
        }
      }
      paint();
      return function () {};
    }

    function daisyView(root) {
      var TX = [0xA1, 0xB2, 0xC3];        // a master ebben a sorrendben küldi
      var OLD = [0x1E, 0x2E, 0x3E];       // az 1., 2., 3. eszköz regiszterének kezdeti tartalma
      var txCol = ["var(--sig1)", "var(--sig2)", "var(--sig3)"];
      var svg = svgRoot(root, 400, 378, "Daisy-chain: 3 darab 8 bites eszköz, 24 órajel");
      H("div", "font-size:.85rem;color:var(--muted);margin:4px 0;", root,
        "Példa 8 bites eszközökkel (pl. 74HC595): 3 × 8 = 24 órajel. Az SCK és az SS minden eszközre közösen csatlakozik (az ábrán nincs külön rajzolva). Színek: a master három küldött bájtja; szürke: az eszközök régi tartalma.");
      var st = statusBox(root);
      var ctl = controls(root, {
        onInteract: onInteract,
        togglePlay: function () {
          if (runner.isPlaying()) runner.pause();
          else { if (phase >= 26) reset(); runner.play(); }
        },
        step: function () { runner.pause(); runner.finish(); step(); },
        reset: function () { runner.pause(); reset(); }
      });
      var runner = makeRunner({
        interval: 420,
        canStep: function () { return phase < 26; },
        step: function () { step(); },
        onPlayState: function (p) { ctl.setPlaying(p); }
      });
      // Geometria
      var TXY = 42, DY = [112, 192, 272], RXY = 350, SW = 14, DW = 36, DX0 = 60, TX0 = 40;
      var g = S("g", {}, svg);
      function tx(x, y, s, sz, col, anchor, bold) {
        var t = S("text", { x: x, y: y, "font-size": sz || 12, "text-anchor": anchor || "start" }, g, s);
        t.style.fill = col || "var(--text)"; if (bold) t.setAttribute("font-weight", 700); return t;
      }
      var labTX = tx(TX0, 22, "Master küldő sor → MOSI (balról indul)", 12, "var(--text)", "start", true);
      var labRX = tx(TX0, RXY - 20, "Master fogadó sor ← MISO", 12, "var(--text)", "start", true);
      void labTX;
      var labD = DY.map(function (y, i) { return tx(DX0, y - 22, (i + 1) + ". eszköz", 12, "var(--text)", "start", true); });
      var ssLab = tx(392, 22, "SS = 1", 12, "var(--sig3)", "end", true);
      for (var i = 0; i < 24; i++) {
        [TXY, RXY].forEach(function (y) {
          var r = S("rect", { x: TX0 + i * SW, y: y - 11, width: SW, height: 22 }, g);
          r.style.cssText = "fill:var(--bg);stroke:var(--border);stroke-width:1;";
        });
      }
      [0, 8, 16, 24].forEach(function (b) {
        [TXY, RXY].forEach(function (y) { var l = S("line", { x1: TX0 + b * SW, y1: y - 14, x2: TX0 + b * SW, y2: y + 14 }, g); l.style.cssText = "stroke:var(--text);stroke-width:2"; });
      });
      DY.forEach(function (y) {
        for (var c = 0; c < 8; c++) {
          var r = S("rect", { x: DX0 + c * DW, y: y - 15, width: DW, height: 30 }, g);
          r.style.cssText = "fill:var(--bg);stroke:var(--border);stroke-width:1.5;";
        }
      });
      var devBoxes = DY.map(function (y) {
        var r = S("rect", { x: DX0 - 3, y: y - 18, width: 8 * DW + 6, height: 36, rx: 4 }, g);
        r.style.cssText = "fill:none;stroke:var(--text);stroke-width:1.5;"; return r;
      });
      function wire(pts) {
        var p = S("polyline", { points: pts.map(function (q) { return q.join(","); }).join(" ") }, g);
        p.style.cssText = "fill:none;stroke:var(--muted);stroke-width:2"; return p;
      }
      var wires = [
        [[TX0, TXY], [24, TXY], [24, 74], [372, 74], [372, DY[0]], [DX0 + 8 * DW, DY[0]]],
        [[DX0, DY[0]], [24, DY[0]], [24, 154], [372, 154], [372, DY[1]], [DX0 + 8 * DW, DY[1]]],
        [[DX0, DY[1]], [24, DY[1]], [24, 234], [372, 234], [372, DY[2]], [DX0 + 8 * DW, DY[2]]],
        [[DX0, DY[2]], [24, DY[2]], [24, 314], [392, 314], [392, RXY], [TX0 + 24 * SW, RXY]]
      ];
      var wEls = wires.map(wire);
      wires.forEach(function (w) { var e = w[w.length - 1]; arrowHead(g, e[0] + 1, e[1], "l", "var(--muted)"); });
      tx(200, 70, "MOSI → 1. DIN", 10, "var(--muted)", "middle");
      tx(200, 150, "1. DOUT → 2. DIN", 10, "var(--muted)", "middle");
      tx(200, 230, "2. DOUT → 3. DIN", 10, "var(--muted)", "middle");
      tx(200, 310, "3. DOUT → MISO", 10, "var(--muted)", "middle");
      var layer = S("g", {}, svg);

      // Lánc-pozíciók áramlási sorrendben: p=0..23 küldő sor (p=23 a bal szélső = következő kimenő bit),
      // 24..31: 1. eszköz (24 = jobb szélső/LSB), 32..39: 2., 40..47: 3., 48..71: fogadó sor (71 = bal szélső).
      function slot(p) {
        if (p < 24) return [TX0 + (23 - p) * SW + SW / 2, TXY, SW, 22];
        if (p < 48) { var d = Math.floor((p - 24) / 8), c = 7 - ((p - 24) % 8); return [DX0 + c * DW + DW / 2, DY[d], 30, 28]; }
        return [TX0 + (71 - p) * SW + SW / 2, RXY, SW, 22];
      }
      function route(p) {
        var a = slot(p), b = slot(p + 1), wi = -1;
        if (p === 23) wi = 0; else if (p === 31) wi = 1; else if (p === 39) wi = 2; else if (p === 47) wi = 3;
        if (wi < 0) return { pts: [a, b], a: a, b: b, w: -1 };
        var w = wires[wi];
        return { pts: [a].concat(w.slice(1, w.length - 1)).concat([b]), a: a, b: b, w: wi };
      }
      var toks = [], phase = 0, clocks = 0;
      function contents(dev) { // dev 0..2: eszköz, 3: rx (24 bit)
        var base = 24 + dev * 8, v = 0;
        toks.forEach(function (t) { if (t.p >= base && t.p < base + 8) v |= t.v << (t.p - base); });
        return v;
      }
      function rxBytes() {
        var out = [];
        for (var b = 0; b < 3; b++) {
          var v = 0, cnt = 0;
          toks.forEach(function (t) { var pos = 71 - t.p; if (t.p >= 48 && pos >= b * 8 && pos < b * 8 + 8) { cnt++; v |= t.v << (7 - (pos - b * 8)); } });
          out.push(cnt === 8 ? hex2(v) : cnt ? "…" : "–");
        }
        return out;
      }
      function oldName(v) { var i = OLD.indexOf(v); return i >= 0 ? "a(z) " + (i + 1) + ". eszköz régi tartalma" : ""; }
      function txName(v) { var i = TX.indexOf(v); return i >= 0 ? (i + 1) + ". küldött bájt" : ""; }
      function update() {
        DY.forEach(function (y, d) {
          var v = contents(d);
          labD[d].textContent = (d + 1) + ". eszköz: " + hex2(v) + (clocks === 24 ? " (" + (txName(v) || oldName(v)) + ")" : "");
        });
        var rx = rxBytes();
        labRX.textContent = "Master fogadó sor ← MISO: " + rx.join(" ");
        ssLab.textContent = phase >= 1 && phase < 26 ? "SS = 0" : "SS = 1";
        var msg;
        if (phase === 0) msg = "Kiinduló állapot. A master a " + TX.map(hex2).join(", ") + " bájtokat küldi ebben a sorrendben (balról indul, MSB először). " +
          "Az eszközök regiszterében most " + OLD.map(hex2).join(", ") + " van (pl. előző mérési eredmény).";
        else if (phase === 1) msg = "SS ↓: mindhárom eszköz egyszerre ki van választva (közös SS). A három 8 bites eszközből álló lánc egyetlen 3 × 8 = 24 bites léptetőregiszterként viselkedik.";
        else if (phase < 26 && clocks < 24) msg = "SCK " + clocks + " / 24: minden órajelre minden bit egy pozícióval továbblép a láncban.";
        else if (phase === 25) msg = "24 órajel kész. Az 1. küldött bájt (" + hex2(TX[0]) + ") a lánc VÉGÉRE, a 3. eszközbe jutott; az utolsóként küldött (" + hex2(TX[2]) +
          ") az 1. eszközben van. A master a régi tartalmakat kapta meg: először a 3. eszközét (" + hex2(OLD[2]) + "), utoljára az 1.-ét (" + hex2(OLD[0]) + "). Következő lépés: SS ↑.";
        else msg = "SS ↑: az eszközök a felfutó élre átveszik (latch) a regiszterük tartalmát (pl. kimeneti regiszterbe). 1. eszköz = " + hex2(TX[2]) +
          ", 2. = " + hex2(TX[1]) + ", 3. = " + hex2(TX[0]) + "; a master vette: " + rxBytes().join(", ") + ".";
        st.textContent = msg;
        devBoxes.forEach(function (b) { b.style.stroke = phase === 26 ? "var(--good)" : phase >= 1 ? "var(--sig3)" : "var(--text)"; b.style.strokeWidth = phase === 26 ? "3" : "1.5"; });
      }
      function reset() {
        runner.finish();
        while (layer.firstChild) layer.removeChild(layer.firstChild);
        toks = [];
        for (var b = 0; b < 3; b++) for (var k = 0; k < 8; k++) {
          // küldő sor: a 0. bájt MSB-je a bal szélen (p=23)
          var p = 23 - (b * 8 + k), v = (TX[b] >> (7 - k)) & 1;
          var t = makeToken(layer, v, txCol[b], SW, 22); t.p = p; toks.push(t);
        }
        for (var d = 0; d < 3; d++) for (var bit = 0; bit < 8; bit++) {
          var t2 = makeToken(layer, (OLD[d] >> bit) & 1, "var(--muted)", 30, 28); t2.p = 24 + d * 8 + bit; toks.push(t2);
        }
        toks.forEach(function (t) { var s = slot(t.p); t.place(s[0], s[1], s[2], s[3]); });
        phase = 0; clocks = 0;
        wEls.forEach(function (w) { w.style.stroke = "var(--muted)"; });
        update();
      }
      function step() {
        if (phase >= 26) return;
        phase++;
        if (phase >= 2 && phase <= 25) {
          clocks++;
          var moves = toks.map(function (t) { var r = route(t.p); t.p++; return r; });
          var used = {};
          moves.forEach(function (m) { if (m.w >= 0) used[m.w] = 1; });
          wEls.forEach(function (w, i) { w.style.stroke = used[i] ? "var(--accent)" : "var(--muted)"; });
          var list = toks.slice();
          runner.tween(RM ? 0 : 300, function (f) {
            list.forEach(function (t, i) {
              var m = moves[i], q = pathPoint(m.pts, f);
              t.place(q[0], q[1], m.a[2] + (m.b[2] - m.a[2]) * f, m.a[3] + (m.b[3] - m.a[3]) * f);
            });
          });
        } else {
          wEls.forEach(function (w) { w.style.stroke = "var(--muted)"; });
        }
        update();
      }
      reset();
      if (RM) { while (phase < 26) step(); runner.finish(); st.textContent = "Csökkentett mozgás: a végállapot látható. " + st.textContent; }
      return function () { runner.destroy(); };
    }

    show("ind");
    return function cleanup() { if (sub) sub(); sub = null; };
  }

  /* ------------------------------------------------------------------ */
  /* A modul                                                             */
  /* ------------------------------------------------------------------ */
  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["07"] = {
    id: "07",
    sections: [
      {
        id: "spi-alapelv",
        title: "Az SPI működési elve",
        html:
          "<p>Az <strong>SPI</strong> (Serial Peripheral Interface, soros perifériainterfész) <strong>szinkron, soros, full-duplex</strong> " +
          "kommunikációs interfész, amelyet rövid, jellemzően <em>egy áramköri lapon belüli</em> kapcsolatokra használnak a mikrovezérlő és perifériái " +
          "(szenzorok, A/D és D/A átalakítók, soros flash memóriák, SD-kártya, kijelzővezérlők, léptetőregiszterek) között. " +
          "A Motorola vezette be az 1980-as években a mikrovezérlőiben (pl. 68HC11 család).</p>" +
          "<p>Az SPI-nek <strong>nincs hivatalos, szabványügyi testület által kiadott szabványa</strong>: de facto szabvány. A jelek neve, a 4 órajel-mód, " +
          "a szóhossz és a bitsorrend eszközönként eltérhet, ezért mindig az adott eszköz saját paraméterei a mérvadók.</p>" +
          "<h4>A működés lényege egy mondatban</h4>" +
          "<p>A masterben és a slave-ben is van egy <strong>léptetőregiszter</strong> (shift register). A két regiszter a MOSI és MISO vonalakon " +
          "<strong>gyűrűvé</strong> van kötve, és a master által előállított <strong>órajel</strong> (SCK) minden periódusában mindkettő egy bitet kiléptet " +
          "és egy bitet beléptet. 8 órajel után a master és a slave regiszterének tartalma <strong>kicserélődik</strong>: az adás és a vétel ugyanaz a művelet.</p>" +
          "<h4>Fizikai jellemzők</h4>" +
          "<ul>" +
          "<li><strong>Egyirányú vonalak</strong>, mindegyiknek egyszerre pontosan egy aktív meghajtója van (a MISO-n a slave-ek háromállapotú kimenetei közül mindig csak a kiválasztotté aktív); a kimenetek <strong>push-pull</strong> (totem-pole) kialakításúak, ezért a jelátvitelhez nem kell felhúzó ellenállás, az élek gyorsak. (Ajánlott viszont felhúzó ellenállás az SS vonalakon, hogy reset alatt egyik slave se legyen kiválasztva, és opcionálisan egy gyenge felhúzás a MISO-n, hogy ne lebegjen, amikor egyik slave sem hajtja.)</li>" +
          "<li>A logikai szintek az eszközök tápfeszültségéhez kötött CMOS-szintek (pl. 3,3 V vagy 5 V); az SPI maga nem ír elő feszültséget.</li>" +
          "<li>Egyvégű (single-ended), földre vonatkoztatott jelek, nincs lezárás és nincs differenciális átvitel → rövid távolság (lapon belül, legfeljebb néhányszor 10 cm " +
          "kábellel – ez gyakorlati tapasztalat, nem előírt határ).</li>" +
          "<li>Tipikus órajel: néhány MHz-től több tíz MHz-ig; a protokoll nem korlátozza, a határt az eszközök és a vezetékezés szabják " +
          "(pl. ATmega328P masterként legfeljebb f<sub>CPU</sub>/2, azaz 16 MHz-es órával 8 MHz; a soros NOR flashek gyakran 50–100 MHz felett is működnek).</li>" +
          "</ul>",
        keyPoints: [
          "SPI = szinkron, soros, full-duplex, master–slave interfész; Motorola, 1980-as évek; nincs formális szabvány (de facto).",
          "Lényege: két léptetőregiszter gyűrűbe kötve, az SCK minden periódusában 1 bit ki és 1 bit be.",
          "Push-pull, egyirányú vonalak, nincs felhúzó ellenállás → gyors, de rövid (lapon belüli) kapcsolat."
        ]
      },
      {
        id: "szinkron-master-slave",
        title: "Szinkron soros átvitel és a master–slave kapcsolat",
        html:
          "<h4>Szinkron kontra aszinkron soros átvitel</h4>" +
          "<p><strong>Szinkron</strong> (synchronous) átvitelnél az adat mellett egy <strong>külön órajel-vezeték</strong> is van: a vevő akkor veszi a bitet, " +
          "amikor az órajel megfelelő éle megérkezik. <strong>Aszinkron</strong> (asynchronous) átvitelnél (pl. UART) nincs közös órajel: mindkét fél előre egyeztetett " +
          "adatsebességgel (baud rate) dolgozik a saját órájával, és a keret elején lévő start bit lefutó éléhez szinkronizál.</p>" +
          "<table><thead><tr><th></th><th>SPI (szinkron)</th><th>UART (aszinkron)</th></tr></thead><tbody>" +
          "<tr><td>Időzítés forrása</td><td>a master által adott SCK</td><td>mindkét fél saját órajele</td></tr>" +
          "<tr><td>Sebesség-egyeztetés</td><td>nem kell; a slave azt a sebességet követi, amit kap (a maximumig)</td><td>azonos baud rate kell (tipikusan néhány % tűrés)</td></tr>" +
          "<tr><td>Keretezés</td><td>SS vonal; nincs start/stop bit</td><td>start bit, (paritás), stop bit</td></tr>" +
          "<tr><td>Hasznos adatarány</td><td>8 adatbit / 8 órajel (a bájtok közti szüneteken kívül)</td><td>8N1 esetén 8 adatbit / 10 bitidő</td></tr>" +
          "</tbody></table>" +
          "<p>Mivel az időzítést az SCK élei hordozzák, az órajelnek <strong>nem kell pontosnak vagy egyenletesnek</strong> lennie: a master akár szüneteltetheti is a bájtok " +
          "között, a slave-nek nincs szüksége saját pontos oszcillátorra. Csak az eszköz által megengedett maximális frekvenciát és a beállási/tartási időket (setup/hold) kell betartani.</p>" +
          "<h4>Master–slave kapcsolat</h4>" +
          "<ul>" +
          "<li>A <strong>master</strong> (tipikusan a mikrovezérlő) kezdeményez <strong>minden</strong> átvitelt: kiválasztja a slave-et (SS), előállítja az órajelet (SCK), " +
          "és meghatározza, hány bitet léptet.</li>" +
          "<li>A <strong>slave</strong> passzív: csak akkor ad és vesz, ha ki van választva és órajelet kap. <strong>Magától nem tud kommunikációt kezdeményezni</strong>; ha jeleznie kell " +
          "(pl. „új mérési adat kész”), ahhoz <em>külön</em> megszakításvonal kell (IRQ, DRDY), vagy a masternek periodikusan le kell kérdeznie (polling).</li>" +
          "<li>A slave <strong>nem tudja lassítani</strong> a mastert (nincs órajelnyújtás/clock stretching, mint az I²C-nél): a master SCK-osztóját a leglassabb kiszolgált eszközhöz kell beállítani.</li>" +
          "<li>Egy buszon gyakorlatilag <strong>egy master</strong> van. Több master elvben lehetséges (egyes SPI-modulok érzékelik, ha master üzemmódban " +
          "az SS bemenetüket lehúzzák – <em>mode fault</em>, MODF –, és slave módba váltanak), de szabványos arbitráció nincs, ezért ritka.</li>" +
          "</ul>",
        keyPoints: [
          "Szinkron: külön órajelvezeték, nem kell baud rate egyeztetés és pontos oszcillátor a slave-ben.",
          "A master indít minden átvitelt, adja az SCK-t és az SS-t; a slave nem kezdeményezhet (ehhez külön IRQ/DRDY vonal kell).",
          "Nincs órajelnyújtás: a master sebességét a slave maximális SCK frekvenciájához kell igazítani."
        ]
      },
      {
        id: "spi-jelek",
        title: "Az interfész felépítése: MOSI, MISO, SCK, SS",
        html:
          "<figure>" + FIG_SIGNALS + "<figcaption>1. ábra. Egy master és egy slave összekötése: 4 jelvezeték és a közös föld.</figcaption></figure>" +
          "<table><thead><tr><th>Jel</th><th>Irány</th><th>Szerep</th><th>Más / újabb nevek</th></tr></thead><tbody>" +
          "<tr><td><strong>SCK</strong> (Serial Clock)</td><td>master → slave</td><td>Órajel. Csak az átvitel alatt pulzál, egyébként a CPOL szerinti nyugalmi szinten áll. Minden bithez egy periódus tartozik.</td><td>SCLK, CLK</td></tr>" +
          "<tr><td><strong>MOSI</strong> (Master Out, Slave In)</td><td>master → slave</td><td>A master adatkimenete, a slave adatbemenete.</td><td>COPI, SDO a masteren / SDI a slave-en, SI, DIN</td></tr>" +
          "<tr><td><strong>MISO</strong> (Master In, Slave Out)</td><td>slave → master</td><td>A slave adatkimenete. Ha a slave nincs kiválasztva, a MISO kimenete <strong>nagyimpedanciás</strong> (Hi-Z, tri-state), így több slave osztozhat rajta.</td><td>CIPO, SDO a slave-en / SDI a masteren, SO, DOUT</td></tr>" +
          "<tr><td><strong>SS</strong> (Slave Select)</td><td>master → slave</td><td>Eszközkiválasztás, <strong>aktív alacsony</strong>: logikai 0 = kiválasztva. Keretezi az átvitelt.</td><td>CS (Chip Select), nCS, CSN, CE; jelölése felülvonás vagy „n” előtag</td></tr>" +
          "</tbody></table>" +
          "<h4>Az SS (CS) szerepe részletesen</h4>" +
          "<ul>" +
          "<li><strong>Kiválasztás</strong>: csak a kiválasztott slave figyel az SCK-ra és a MOSI-ra, és csak az hajtja a MISO-t.</li>" +
          "<li><strong>Keretezés</strong> (framing): az SS lefutó éle jelzi a tranzakció kezdetét (a slave bitszámlálója alaphelyzetbe áll, az első bájt parancsként értelmeződik), " +
          "a felfutó éle a végét. Sok eszköz a parancsot az SS felfutó élére hajtja végre vagy ekkor veszi át (latch) az adatot (pl. DAC kimenet frissítése, 74HC595-nél a tároló regiszter).</li>" +
          "<li><strong>Aktív alacsony</strong>: a gyakorlatban így egy felhúzó ellenállás alapállapotban (pl. a master resetje alatt, amikor a lábai még bemenetek) " +
          "„nem kiválasztott” állapotban tartja a slave-et.</li>" +
          "<li>CPHA = 0 módban a slave az SS lefutó élére teszi ki az első bitet (lásd az órajel-módoknál).</li>" +
          "</ul>" +
          "<h4>Elnevezések</h4>" +
          "<p>A klasszikus MOSI/MISO nevek a Motorolától származnak. 2020-ban a nyílt forrású hardverek közössége javasolta a " +
          "<strong>controller/peripheral</strong> szóhasználatot: <strong>COPI</strong> (Controller Out, Peripheral In) = MOSI, <strong>CIPO</strong> (Controller In, Peripheral Out) = MISO, " +
          "valamint a CS megnevezést. Az <strong>SDO/SDI</strong> (Serial Data Out/In) elnevezés az adott eszköz <em>saját</em> nézőpontjából értendő: " +
          "a master SDO-ja a slave SDI-jére csatlakozik (keresztkötés, mint UART-nál a TX→RX), ezért figyelni kell, hogy éppen melyik oldal nevét látjuk.</p>" +
          "<p>Vezetékszám: 4 jelvezeték + GND. Egyetlen slave esetén az SS-t néha fixen 0-ra kötik (3 vezeték), de sok eszköz igényli az SS élét a keret szinkronizálásához, " +
          "ezért ez nem mindig lehetséges. Létezik <strong>3 vezetékes</strong> változat is, ahol a MOSI és a MISO egy kétirányú, félduplex adatvonal (SDIO).</p>",
        keyPoints: [
          "SCK: órajel (master adja); MOSI: master → slave adat; MISO: slave → master adat; SS: kiválasztás, aktív alacsony.",
          "Nem kiválasztott slave MISO-ja nagyimpedanciás (Hi-Z), ezért osztozhatnak rajta.",
          "SS lefutó éle = keret kezdete, felfutó éle = keret vége (sok eszköz ekkor hajtja végre a parancsot).",
          "Újabb nevek: COPI = MOSI, CIPO = MISO, CS = SS; SDO/SDI mindig az adott eszköz saját nézőpontjából."
        ]
      },
      {
        id: "leptetoregiszter-gyuru",
        title: "Full-duplex átvitel: a léptetőregiszter-gyűrű",
        html:
          "<figure>" + FIG_RING + "<figcaption>2. ábra. Blokkvázlat: a master SCK-generátora mindkét léptetőregisztert lépteti. A master MSB-je a MOSI-n a slave LSB-jébe, " +
          "a slave MSB-je a MISO-n a master LSB-jébe lép (MSB-first, balra léptetés).</figcaption></figure>" +
          "<p>Mindkét oldalon egy 8 bites <strong>léptetőregiszter</strong> (shift register) van. A master kimenete (MSB) a MOSI-n át a slave bemenetére (LSB), a slave kimenete (MSB) " +
          "a MISO-n át a master bemenetére (LSB) csatlakozik. A két 8 bites regiszter így egy <strong>elosztott 16 bites léptetőregisztert</strong> alkot, amelyben a bitek körbejárnak" +
          ".</p>" +
          "<h4>Egy órajelperiódus</h4>" +
          "<ol>" +
          "<li><strong>Léptető (kiadó) él</strong>: mindkét fél kiteszi a regisztere legfelső bitjét (MSB) a saját kimenetére – a master a MOSI-ra, a slave a MISO-ra.</li>" +
          "<li><strong>Mintavételi él</strong>: mindkét fél beolvassa a bemenetén lévő bitet, a regiszter eggyel balra lép, a beolvasott bit az LSB-be kerül.</li>" +
          "</ol>" +
          "<p>Melyik él a léptető és melyik a mintavételi, azt a CPOL/CPHA mód adja meg (lásd később). <strong>8 órajel után</strong> a master regiszterében a slave eredeti bájtja, " +
          "a slave regiszterében a master eredeti bájtja van: a bájtok helyet cseréltek. MSB-first sorrendben k órajel után (0 ≤ k ≤ 8):</p>" +
          "<p><code>master = ((M &lt;&lt; k) | (S &gt;&gt; (8 − k))) &amp; 0xFF</code>, &nbsp; <code>slave = ((S &lt;&lt; k) | (M &gt;&gt; (8 − k))) &amp; 0xFF</code>, " +
          "ahol M és S a kezdeti tartalom.</p>" +
          "<h4>Következmények</h4>" +
          "<ul>" +
          "<li>Az SPI <strong>eredendően full-duplex</strong>: nem lehet úgy adni, hogy közben ne vennénk, és nem lehet úgy venni, hogy közben ne adnánk. " +
          "Ha csak olvasni akarunk, a master <strong>dummy bájtot</strong> (pl. 0x00 vagy 0xFF) küld; ha csak írni, a vett bájtot eldobja.</li>" +
          "<li>A regiszter mellett általában egy <strong>adatregiszter / vételi puffer</strong> is van: a 8. bit után a vett bájt ide másolódik, és beáll a „kész” jelzőbit " +
          "(pl. AVR-en SPIF), ami megszakítást is kérhet. Az ATmega328P SPI-je adás irányban egyszeresen, vétel irányban kétszeresen pufferelt.</li>" +
          "<li>LSB-first beállításnál ugyanez történik tükrözve: jobbra léptetés, az LSB megy ki először.</li>" +
          "</ul>" +
          "<p>Az alábbi animációban a két regiszter gyűrűként van rajzolva. Írd át a bájtokat, és léptesd órajelenként: figyeld, ahogy a master (első szín) bitjei a MOSI-n át a slave-be, " +
          "a slave (második szín) bitjei a MISO-n át a masterbe vándorolnak.</p>",
        widget: ringWidget,
        keyPoints: [
          "Master és slave 8 bites léptetőregisztere a MOSI/MISO-n át elosztott 16 bites (gyűrűbe zárt) regisztert alkot.",
          "Órajelenként: MSB ki a kimenetre, a bemenet bitje be az LSB-be; 8 órajel után a két bájt kicserélődik.",
          "Csak olvasáshoz is küldeni kell (dummy bájt); csak íráskor a vett bájtot eldobjuk.",
          "A 8. bit után a vett bájt a vételi pufferbe kerül, és jelzőbit/megszakítás jelzi a végét (pl. AVR: SPIF)."
        ]
      },
      {
        id: "kuldes-fogadas",
        title: "Az adatküldés és adatfogadás menete",
        html:
          "<h4>A master oldal lépései</h4>" +
          "<ol>" +
          "<li><strong>Konfiguráció</strong>: master üzemmód, CPOL/CPHA mód, bitsorrend (MSB/LSB first), SCK-frekvencia (az órajel osztásával; ≤ a slave maximuma).</li>" +
          "<li><strong>SS ← 0</strong>: a kiválasztott slave SS vonalát lehúzza (gyakran egy GPIO-lábbal, szoftveresen).</li>" +
          "<li><strong>Írás az adatregiszterbe</strong>: master módban ez <em>indítja</em> az átvitelt – a hardver 8 SCK-periódust generál, közben kilépteti a bájtot és belépteti a választ.</li>" +
          "<li><strong>Várakozás</strong> az átvitel végére: jelzőbit lekérdezése (polling), megszakítás, vagy nagy adatmennyiségnél DMA.</li>" +
          "<li><strong>A vett bájt kiolvasása</strong> az adatregiszterből (akkor is, ha nincs rá szükség – sok perifériánál különben túlcsordulás, <em>overrun</em> jelzés keletkezik).</li>" +
          "<li>További bájtok: a 3–5. lépés ismétlése; az SS a teljes tranzakció alatt alacsony marad.</li>" +
          "<li><strong>SS ← 1</strong>: a tranzakció vége.</li>" +
          "</ol>" +
          "<figure>" + FIG_MCU + "<figcaption>5. ábra. Az SPI hardveregység egy mikrovezérlőben (pl. AVR), egyszerűsítve.</figcaption></figure>" +
          "<p>Példa (AVR, ATmega328P regiszterekkel): egy bájt cseréje.</p>" +
          "<pre><code>void spi_master_init(void) {\n" +
          "    DDRB |= (1 &lt;&lt; PB3) | (1 &lt;&lt; PB5) | (1 &lt;&lt; PB2); // MOSI, SCK, SS: kimenet (a programnak kell beállítania)\n" +
          "    SPCR = (1 &lt;&lt; SPE) | (1 &lt;&lt; MSTR) | (1 &lt;&lt; SPR0);  // engedélyezés, master, f_osc/16, 0. mód\n" +
          "}   // a MISO (PB4) bemenetté válik automatikusan\n\n" +
          "uint8_t spi_transfer(uint8_t out) {\n" +
          "    SPDR = out;                      // írás = az átvitel indítása (master módban)\n" +
          "    while (!(SPSR &amp; (1 &lt;&lt; SPIF))) ;  // várakozás a 8 órajel végére\n" +
          "    return SPDR;                     // a vett bájt (SPIF is törlődik)\n" +
          "}</code></pre>" +
          "<p>Itt az SPCR regiszterben állítható: SPE (engedélyezés), MSTR (master), CPOL, CPHA, DORD (1 = LSB first), SPR1:0 (+ SPSR.SPI2X) az órajelosztó: " +
          "f<sub>osc</sub>/2, /4, /8, /16, /32, /64, /128. Ha master módban az SS láb bemenetként van beállítva és valaki lehúzza, az AVR slave módba vált (MSTR törlődik) – ezért az SS lábat masterként érdemes kimenetnek állítani.</p>" +
          "<h4>A slave oldal</h4>" +
          "<ol>" +
          "<li><strong>SS ← 0</strong> (a master húzza le): a slave kiválasztva, a MISO kimeneti meghajtója bekapcsol.</li>" +
          "<li>A kapott SCK éleire a slave léptetőregisztere bitenként beolvassa a MOSI-t és kiadja a MISO-ra az előre betöltött bájtot.</li>" +
          "<li>8 bit után a vett bájt az adatregiszterbe (vételi pufferbe) kerül, beáll a jelzőbit (pl. AVR: SPIF), megszakítás kérhető.</li>" +
          "<li>A slave szoftvere kiolvassa a vett bájtot az adatregiszterből.</li>" +
          "<li>Betölti a következő válaszbájtot az adatregiszterbe, még a következő bájt első órajele előtt.</li>" +
          "<li><strong>SS ← 1</strong>: a tranzakció vége, a slave elengedi a MISO-t (nagyimpedanciás lesz).</li>" +
          "</ol>" +
          "<ul>" +
          "<li>A slave nem ad órajelet: a küldendő bájtot <strong>előre</strong> be kell írnia az adatregiszterbe, mielőtt a master az első élt kiadja.</li>" +
          "<li>Ezért a slave a parancsra <strong>legkorábban a következő bájtban</strong> tud válaszolni: az első bájt alatt még nem tudja, mit kérnek tőle. " +
          "Az első bájt alatt a MISO-n érkező érték tipikusan érdektelen (vagy állapotbájt).</li>" +
          "</ul>" +
          "<h4>Tipikus tranzakció: regiszterolvasás egy szenzorból</h4>" +
          "<p>A Bosch BME280 SPI-módjában az első bájt a regisztercím, amelynek 7. bitje R/W jelző (1 = olvasás, 0 = írás). A chip-ID regiszter címe 0xD0, értéke 0x60:</p>" +
          "<table><thead><tr><th>Bájt</th><th>MOSI (master küld)</th><th>MISO (master kap)</th></tr></thead><tbody>" +
          "<tr><td>SS ↓</td><td colspan=\"2\">tranzakció kezdete</td></tr>" +
          "<tr><td>1.</td><td>0xD0 (a regisztercím alsó 7 bitje; bit7 = 1 → olvasás)</td><td>érdektelen</td></tr>" +
          "<tr><td>2.</td><td>0x00 (dummy)</td><td><strong>0x60</strong> (chip-ID)</td></tr>" +
          "<tr><td>SS ↑</td><td colspan=\"2\">tranzakció vége</td></tr>" +
          "</tbody></table>" +
          "<p>Írásnál a 7. bit 0: pl. a 0xF4 (ctrl_meas) regiszter írása a 0x74 címbájttal, majd az adatbájttal történik. Több bájt egymás után is olvasható, ha az SS alacsony marad " +
          "(a cím automatikusan növekszik). Hasonlóan a soros NOR flashek (pl. Winbond W25Q) olvasása: 0x03 (Read Data) parancs + 24 bites cím, majd amíg az SS alacsony és az órajel jár, " +
          "a flash folyamatosan adja az egymást követő bájtokat.</p>",
        keyPoints: [
          "SS ← 0 → írás az adatregiszterbe (ez indít) → várakozás (jelzőbit/IRQ/DMA) → vett bájt kiolvasása → … → SS ← 1.",
          "Olvasáshoz a master dummy bájtot küld; a slave válasza legkorábban a következő bájtban jön.",
          "Tipikus protokoll a fizikai réteg felett: parancs/cím bájt (R/W bittel), majd adatbájtok, az egész egy SS-keretben.",
          "Szóhossz tipikusan 8 bit, de sok vezérlő 16 bitet vagy tetszőleges hosszt is támogat; az SPI nem rögzíti."
        ]
      },
      {
        id: "cpol-cpha",
        title: "Órajel-polaritás és -fázis: a 4 SPI mód",
        html:
          "<p>Két beállítás határozza meg az időzítést; a masternek és a slave-nek <strong>azonos</strong> módot kell használnia:</p>" +
          "<ul>" +
          "<li><strong>CPOL</strong> (Clock Polarity): az SCK nyugalmi szintje. CPOL = 0: nyugalomban alacsony (az első, ún. vezető él felfutó); CPOL = 1: nyugalomban magas (a vezető él lefutó). Más szóhasználattal: a vezető él = az órajel <em>első</em> éle, a hátsó él = a <em>második</em> éle egy perióduson belül (felfutó vagy lefutó, CPOL-tól függően).</li>" +
          "<li><strong>CPHA</strong> (Clock Phase): melyik élen van a mintavétel. CPHA = 0: mintavétel a <em>vezető</em> (1.) élen, léptetés a hátsó élen – az első bitnek már az első él előtt, " +
          "az SS lefutásakor a vonalon kell lennie. CPHA = 1: léptetés a vezető élen, mintavétel a <em>hátsó</em> (2.) élen.</li>" +
          "</ul>" +
          "<table><thead><tr><th>Mód</th><th>CPOL</th><th>CPHA</th><th>SCK nyugalomban</th><th>Mintavétel</th><th>Léptetés (kiadás)</th></tr></thead><tbody>" +
          "<tr><td>0</td><td>0</td><td>0</td><td>alacsony</td><td>felfutó él</td><td>lefutó él</td></tr>" +
          "<tr><td>1</td><td>0</td><td>1</td><td>alacsony</td><td>lefutó él</td><td>felfutó él</td></tr>" +
          "<tr><td>2</td><td>1</td><td>0</td><td>magas</td><td>lefutó él</td><td>felfutó él</td></tr>" +
          "<tr><td>3</td><td>1</td><td>1</td><td>magas</td><td>felfutó él</td><td>lefutó él</td></tr>" +
          "</tbody></table>" +
          "<ul>" +
          "<li>Az adat mindig az egyik élen változik és az <strong>ellenkező</strong> élen van mintavételezve, így a vonalnak fél periódus ideje van beállni (setup), " +
          "és fél periódusig stabil marad (hold).</li>" +
          "<li>A leggyakoribb a <strong>0. és a 3. mód</strong>: mindkettőben felfutó élen történik a mintavétel, ezért sok eszköz (pl. soros flashek, BME280) mindkettőt támogatja.</li>" +
          "<li>Bitsorrend: tipikusan <strong>MSB first</strong>; sok vezérlőn LSB first is beállítható.</li>" +
          "<li>Rossz mód esetén tipikus tünet, hogy a vett értékek egy bittel el vannak csúszva (pl. kétszeres/fele érték) vagy értelmetlenek – ez gyakorlati tapasztalat.</li>" +
          "<li>Figyelem, gyártói eltérések: a Microchip PIC MSSP modulja CKP (= CPOL) és CKE bitet használ, ahol CKE = NOT CPHA. Mindig a CPOL/CPHA értékeket egyeztessük, ne csak a mód számát.</li>" +
          "<li>Az eredeti, Motorola-féle SPI-slave-eknél CPHA = 0 módban az SS-t minden bájt között fel kell engedni (mert az első bit kiadását az SS lefutó éle indítja); CPHA = 1 módban az SS több bájton át alacsonyan maradhat.</li>" +
          "</ul>" +
          "<p>Az idődiagramon válassz módot, és lépkedj élről élre: a zöld élek a mintavételi, a narancsok a léptető élek. " +
          "A példában a master 0xA6-ot küld, a slave 0x3B-t (MSB first).</p>",
        widget: timingWidget,
        keyPoints: [
          "CPOL = SCK nyugalmi szintje; CPHA = 0: mintavétel a vezető (első) élen, CPHA = 1: a hátsó (második) élen.",
          "Mód 0 (0,0) és mód 3 (1,1): mintavétel felfutó élen; mód 1 és mód 2: lefutó élen.",
          "CPHA = 0 esetén az első bit már az SS lefutásakor a vonalon van.",
          "Master és slave módjának egyeznie kell; MSB first a szokásos."
        ]
      },
      {
        id: "tobb-slave",
        title: "Több slave: közvetlen eszközkiválasztás és daisy-chain",
        html:
          "<h4>1. Független SS vonalak (közvetlen eszközkiválasztás)</h4>" +
          "<figure>" + FIG_INDEP + "<figcaption>3. ábra. Közös SCK, MOSI és MISO; minden slave-nek saját SS vonala van.</figcaption></figure>" +
          "<ul>" +
          "<li>Az SCK, a MOSI és a MISO minden slave-re párhuzamosan csatlakozik; minden slave-nek <strong>saját SS</strong> vonala van a mastertől.</li>" +
          "<li>Egyszerre <strong>csak egy</strong> SS lehet aktív. A nem kiválasztott slave-ek MISO-ja nagyimpedanciás; ha egy eszköz ezt nem tudja, külső háromállapotú puffer kell elé. " +
          "Két egyszerre kiválasztott slave a MISO-n <strong>buszütközést</strong> (bus contention) okoz.</li>" +
          "<li>Jelvezetékek száma: <strong>3 + N</strong> (N slave esetén), plusz GND. Sok slave-nél az SS-eket dekóderrel lehet előállítani (pl. 74HC138: 3 bemenet → 8 aktív alacsony kimenet).</li>" +
          "<li>Előny: minden slave külön, késleltetés nélkül elérhető, és eltérő módot/sebességet használhat (a master a kiválasztás előtt átállítja). Hátrány: a master lábszáma és a huzalozás N-nel nő.</li>" +
          "</ul>" +
          "<h4>2. Daisy-chain (láncba fűzés)</h4>" +
          "<figure>" + FIG_DAISY + "<figcaption>4. ábra. Daisy-chain: az egyes eszközök kimenete (DOUT/MISO) a következő bemenetére (DIN/MOSI) csatlakozik; az SCK és az SS közös.</figcaption></figure>" +
          "<ul>" +
          "<li>A master MOSI-ja az 1. eszköz bemenetére, az 1. eszköz kimenete a 2. bemenetére … megy, az utolsó eszköz kimenete a master MISO-jára. Az SCK és az SS <strong>közös</strong>.</li>" +
          "<li>A lánc egyetlen nagy léptetőregiszterként viselkedik, amelynek hossza az eszközök regiszterhosszainak <strong>összege</strong>: N azonos eszköznél N × (eszközönkénti regiszterhossz). 8 bites eszközöknél (pl. 74HC595) ez N × 8 bit, a MAX7219/7221-nél (16 bites keret) N × 16 bit. A master az SS alacsony állapota alatt ennyi órajelet ad (3 db 8 bites eszköznél 24-et).</li>" +
          "<li>Az <strong>elsőként küldött bájt a lánc végére</strong> (a MISO-hoz legközelebbi eszközbe) kerül, az utolsóként küldött az elsőbe. " +
          "A master közben az eszközök régi tartalmát kapja: elsőként az utolsó eszközét.</li>" +
          "<li>Az eszközök az <strong>SS felfutó élére</strong> veszik át (latch) a regiszterük tartalmát – addig a bitek csak „átfolynak” rajtuk.</li>" +
          "<li>Csak olyan eszközzel működik, amely a kiléptetett biteket a kimenetén továbbadja (pl. 74HC595: Q<sub>H</sub>′ soros kimenet és RCLK tárolóórajel; MAX7219/7221 LED-meghajtó: DOUT láb, " +
          "LOAD/CS felfutó élre tárol, a lánc más tagjai a No-Op regiszterrel kerülhetők meg). Megjegyzés: a MAX7219 LOAD lába valójában tárolójel (latch), nem valódi chipválasztás – az adat a LOAD szintjétől függetlenül beléptetődik; a MAX7221 CS lába viszont kapuzza az órajelet. Minden eszköznek ugyanazt a módot kell használnia.</li>" +
          "<li>Előny: N-től függetlenül 4 jelvezeték; a lánc tetszőlegesen bővíthető. Hátrány: egyetlen eszköz eléréséhez is az egész láncot végig kell léptetni (a teljes lánchossznyi bitet), " +
          "a késleltetés N-nel nő, egy hibás eszköz az egész láncot megszakítja.</li>" +
          "</ul>" +
          "<p>Váltogass a két kapcsolás között. Független SS-nél válaszd ki a slave-et (és nézd meg, mi történik két aktív SS-nél); daisy-chainnél futtasd végig a 24 órajelet, és figyeld, melyik bájt hova kerül.</p>",
        widget: multiSlaveWidget,
        keyPoints: [
          "Független SS: közös SCK/MOSI/MISO, slave-enként külön SS → 3 + N vezeték; egyszerre csak egy SS aktív, a többi MISO Hi-Z.",
          "Daisy-chain: DOUT → következő DIN, közös SS és SCK → a lánc egy nagy léptetőregiszter, hossza = az eszközök regiszterhosszainak összege (8 bites eszközöknél N × 8, MAX7219-nél N × 16).",
          "Daisy-chainben az elsőként küldött bájt az utolsó eszközbe kerül; az adat az SS felfutó élén tárolódik.",
          "Daisy-chain csak az ezt támogató eszközökkel (pl. 74HC595, MAX7219) működik."
        ]
      },
      {
        id: "elonyok-hatranyok",
        title: "Előnyök, hátrányok, összevetés",
        html:
          "<table><thead><tr><th>Előnyök</th><th>Hátrányok</th></tr></thead><tbody>" +
          "<tr><td>Nagy sebesség (több tíz MHz), push-pull kimenetek, nincs felhúzó ellenállás okozta lassú él</td><td><strong>Nincs címzés</strong>: minden slave-hez külön SS kell → sok vezeték (3 + N)</td></tr>" +
          "<tr><td>Valódi full-duplex, nincs protokoll-többlet (start/stop bit, cím, nyugtázás)</td><td><strong>Nincs nyugtázás</strong> (ACK): a master nem tudja, létezik-e a slave és megkapta-e az adatot (egy nem csatlakoztatott eszköz helyén a MISO-n pl. végig 0xFF vagy 0x00 olvasható – ez a vonal állapotától függ)</td></tr>" +
          "<tr><td>Egyszerű hardver (léptetőregiszter), a slave-nek nem kell pontos órajel</td><td>Nincs beépített hibaellenőrzés (paritás, CRC) – egyes eszközök sajátot definiálnak (pl. SD-kártya SPI módban CRC7/CRC16)</td></tr>" +
          "<tr><td>Tetszőleges szóhossz, rugalmas protokoll a fizikai réteg felett</td><td>Nincs folyamatvezérlés, a slave nem lassíthat, és nem kezdeményezhet (külön IRQ vonal kell)</td></tr>" +
          "<tr><td>Egyirányú vonalak → könnyű szintillesztés, galvanikus leválasztás</td><td>Rövid távolság; nincs formális szabvány → mód-, szóhossz- és elnevezésbeli eltérések</td></tr>" +
          "</tbody></table>" +
          "<h4>Összevetés</h4>" +
          "<table><thead><tr><th></th><th>SPI</th><th>I²C</th><th>UART</th></tr></thead><tbody>" +
          "<tr><td>Vezetékek</td><td>SCK, MOSI, MISO + slave-enként SS</td><td>SDA, SCL (2)</td><td>TX, RX (2)</td></tr>" +
          "<tr><td>Órajel</td><td>szinkron (master adja)</td><td>szinkron (master adja)</td><td>aszinkron</td></tr>" +
          "<tr><td>Duplex</td><td>full</td><td>half</td><td>full</td></tr>" +
          "<tr><td>Címzés</td><td>nincs (SS vonal)</td><td>7/10 bites cím</td><td>nincs (pont-pont)</td></tr>" +
          "<tr><td>Nyugtázás</td><td>nincs</td><td>ACK/NACK minden bájt után</td><td>nincs</td></tr>" +
          "<tr><td>Kimenet</td><td>push-pull</td><td>open-drain + felhúzó ellenállás</td><td>push-pull</td></tr>" +
          "<tr><td>Tipikus sebesség</td><td>MHz – több tíz MHz</td><td>100 kbit/s, 400 kbit/s, 1 Mbit/s (3,4 Mbit/s High-speed)</td><td>9600 bit/s – kb. 1 Mbit/s</td></tr>" +
          "</tbody></table>" +
          "<h4>Változatok (kitekintés)</h4>" +
          "<ul>" +
          "<li><strong>3 vezetékes SPI</strong>: egy kétirányú adatvonal (félduplex).</li>" +
          "<li><strong>Dual / Quad SPI</strong> (QSPI): 2 ill. 4 adatvonal (IO0–IO3), tipikusan félduplex, főleg soros flash memóriákhoz – órajelenként 2 ill. 4 bit.</li>" +
          "</ul>",
        keyPoints: [
          "Előny: gyors, full-duplex, egyszerű, nincs protokoll-többlet, push-pull élek.",
          "Hátrány: nincs címzés (sok SS vezeték), nincs nyugtázás és hibaellenőrzés, egy master, rövid távolság, nincs formális szabvány.",
          "I²C-vel szemben: több vezeték, de sokkal gyorsabb és full-duplex; az I²C címez és nyugtáz."
        ]
      }
    ],

    cards: [
      { q: "Mit jelent az SPI rövidítés, és milyen típusú átvitel?", a: "Serial Peripheral Interface: szinkron, soros, full-duplex, master–slave interfész, rövid (lapon belüli) kapcsolatokra." },
      { q: "Ki vezette be az SPI-t, és van-e hivatalos szabványa?", a: "A Motorola, az 1980-as években (pl. 68HC11). Nincs formális szabvány, de facto szabvány; a részletek eszközönként eltérhetnek." },
      { q: "Mi a szinkron soros átvitel lényege?", a: "Az adat mellett külön órajelvezeték van; a vevő az órajel élére mintavételez, így nem kell baud rate egyeztetés és pontos órajel a vevőben." },
      { q: "Ki adja az órajelet SPI-ben?", a: "Mindig a master. A slave csak a kapott SCK-t használja." },
      { q: "Mi a MOSI és a MISO szerepe?", a: "MOSI (master out, slave in): a master adatkimenete. MISO (master in, slave out): a slave adatkimenete a master felé." },
      { q: "Mit jelent, hogy az SS aktív alacsony?", a: "A slave akkor van kiválasztva, ha az SS logikai 0 (alacsony). Jelölése: felülvonás, n előtag (nCS) vagy CS#." },
      { q: "Mit csinál a nem kiválasztott slave MISO kimenete?", a: "Nagyimpedanciás (Hi-Z, tri-state) állapotba kerül, így nem zavarja a közös MISO vonalat." },
      { q: "Mi a COPI, CIPO, SDO, SDI?", a: "COPI (controller out, peripheral in) = MOSI, CIPO (controller in, peripheral out) = MISO – a 2020-ban javasolt új elnevezés. SDO/SDI: az adott eszköz saját kimenete/bemenete; master SDO → slave SDI." },
      { q: "Hogyan alkot gyűrűt a master és a slave léptetőregisztere?", a: "Master MSB → MOSI → slave LSB; slave MSB → MISO → master LSB. A két 8 bites regiszter egy elosztott 16 bites léptetőregisztert alkot, amelyben a bitek körbejárnak." },
      { q: "Mi van a regiszterekben 8 órajel után?", a: "A master regiszterében a slave eredeti bájtja, a slave regiszterében a master eredeti bájtja – kicserélődtek." },
      { q: "Hogyan olvas a master egy bájtot a slave-ből?", a: "Küld egy dummy bájtot (pl. 0x00 vagy 0xFF), és a közben beléptetett bájtot olvassa ki – küldés nélkül nincs órajel, így vétel sem." },
      { q: "Mi indítja az átvitelt egy tipikus master SPI-perifériánál (pl. AVR)?", a: "Az adatregiszterbe (SPDR) írás; ezután a hardver 8 SCK-periódust ad, a végét a SPIF jelzőbit (és megszakítás) jelzi." },
      { q: "Miért válaszol a slave legkorábban a második bájtban?", a: "Mert a küldendő bájtot az első órajelél előtt be kell töltenie; az első (parancs) bájt alatt még nem tudja, mit kérnek tőle." },
      { q: "Mit állít a CPOL?", a: "Az SCK nyugalmi szintjét: CPOL = 0 → alacsony, CPOL = 1 → magas." },
      { q: "Mit állít a CPHA?", a: "A mintavételi élet: CPHA = 0 → a vezető (az órajel első) élén mintavétel, a hátsón (második) léptetés; CPHA = 1 → a vezető (első) élen léptetés, a hátsó (második) élen mintavétel. Hogy ez felfutó vagy lefutó él, a CPOL dönti el." },
      { q: "Mely módokban történik a mintavétel felfutó élen?", a: "Mód 0 (CPOL 0, CPHA 0) és mód 3 (CPOL 1, CPHA 1). Mód 1 és 2: lefutó élen." },
      { q: "CPHA = 0 esetén mikor kerül az első bit a vonalra?", a: "Már az SS lefutó élére, az első SCK él előtt, mert az első él már mintavételi él." },
      { q: "Mi a tipikus bitsorrend SPI-ben?", a: "MSB first; sok vezérlőben LSB first is választható (pl. AVR: DORD bit)." },
      { q: "Hány jelvezeték kell N slave-hez független SS vonalakkal?", a: "3 + N (SCK, MOSI, MISO közös + N darab SS), plusz GND." },
      { q: "Mi történik, ha két slave SS-e egyszerre aktív?", a: "Mindkettő hajtja a MISO-t: buszütközés (bus contention), nem definiált szint, nagy áram ellentétes értékeknél." },
      { q: "Hogyan kell bekötni egy daisy-chaint?", a: "MOSI → 1. DIN, 1. DOUT → 2. DIN, …, utolsó DOUT → MISO; az SCK és az SS minden eszközre közös." },
      { q: "Hány órajel kell egy 3 eszközös, 8 bites daisy-chain teljes frissítéséhez?", a: "3 × 8 = 24 órajel, egyetlen SS-kereten belül. Általában: az eszközök regiszterhosszainak összege (pl. 3 db MAX7219, 16 bites keret: 48)." },
      { q: "Daisy-chainben hova kerül az elsőként küldött bájt?", a: "A lánc végére, a MISO-hoz kötött utolsó eszközbe; az utolsóként küldött bájt az első eszközbe kerül." },
      { q: "Mikor veszik át az adatot a daisy-chain eszközei?", a: "Az SS/latch jel (pl. 74HC595: RCLK, MAX7219: LOAD) felfutó élén; addig a bitek csak átléptetődnek. A MAX7219 LOAD-ja csak tárolójel: az adat tőle függetlenül beléptetődik (a MAX7221 CS-e kapuzza az órajelet)." },
      { q: "Az SPI három fő hátránya?", a: "Nincs címzés (sok SS vezeték), nincs nyugtázás (és hibaellenőrzés), rövid távolság / egy master." },
      { q: "Tud-e a slave lassítani vagy kommunikációt kezdeményezni?", a: "Nem: nincs órajelnyújtás, és csak a master indít. Jelzéshez külön megszakításvonal (IRQ/DRDY) kell." },
      { q: "Mi a Quad SPI?", a: "SPI-változat 4 kétirányú adatvonallal (IO0–IO3), órajelenként 4 bit, tipikusan félduplex; főleg soros flash memóriákhoz." }
    ],

    quiz: [
      { q: "Melyik eszköz állítja elő az SCK órajelet?", options: ["A kiválasztott slave", "A master", "Mindig az a fél, amelyik éppen küld", "Külső kvarcoszcillátor, közösen"], answer: 1,
        explain: "SPI-ben mindig a master adja az órajelet; a slave sem kezdeményezni, sem az órajelet befolyásolni nem tud." },
      { q: "Mit jelent az SS (CS) jel aktív alacsony volta?", options: ["A slave 1-es szintnél van kiválasztva", "A slave 0-s (alacsony) szintnél van kiválasztva", "Az SS csak lefutó élt érzékel, szintet nem", "Az SS alacsony szintje a master resetjét jelenti"], answer: 1,
        explain: "Aktív alacsony: logikai 0 = kiválasztva. Ezért jelölik felülvonással vagy n előtaggal (nCS)." },
      { q: "A master 0xA7-et, a slave 0x3C-t tartalmaz. Mi van a masterben 8 órajel után (MSB first)?", options: ["0xA7", "0x3C", "0x00", "0xA7 XOR 0x3C"], answer: 1,
        explain: "A két léptetőregiszter gyűrűt alkot; 8 órajel alatt a bájtok kicserélődnek, a masterbe a slave eredeti bájtja kerül." },
      { q: "Ugyanebben a példában (M = 0xA7, S = 0x3C, MSB first) mi van a master regiszterében 3 órajel után?", options: ["0x39", "0x3C", "0xE1", "0x38"], answer: 0,
        explain: "(M << 3) & 0xFF = 0x38, és a slave felső 3 bitje (001) lép be alulra: 0x38 | 0x01 = 0x39." },
      { q: "Hogyan olvas be a master egy bájtot a slave-ből?", options: ["Csak az SS-t húzza le, és a slave magától küld", "Olvasási parancsot küld egy külön READ vonalon", "Elküld egy (akár dummy) bájtot; a beléptetett bájt a válasz", "Megvárja a slave által generált órajelet és azzal olvas"], answer: 2,
        explain: "Az SPI eredendően full-duplex: órajel csak küldés közben van, ezért olvasáshoz is küldeni kell (pl. 0x00/0xFF dummy bájtot)." },
      { q: "CPOL = 1, CPHA = 0 (mód 2). Melyik élen történik a mintavétel?", options: ["Felfutó él", "Lefutó él", "Mindkét él", "Az SS lefutó élén"], answer: 1,
        explain: "CPOL = 1: nyugalomban magas, így a vezető él lefutó. CPHA = 0: a vezető élen van a mintavétel → lefutó él." },
      { q: "Mi a közös a 0. és a 3. SPI módban?", options: ["Az SCK nyugalmi szintje", "Mindkettőben felfutó élen van a mintavétel", "Mindkettőben a hátsó élen van a mintavétel", "Mindkettő LSB-first"], answer: 1,
        explain: "Mód 0: CPOL 0, vezető (felfutó) él mintavétel. Mód 3: CPOL 1, hátsó (felfutó) él mintavétel. Ezért sok eszköz mindkettőt támogatja." },
      { q: "CPHA = 0 módban mikor jelenik meg az első adatbit a MISO-n?", options: ["Az első SCK felfutó élén, az SS lehúzása után", "Az SS lefutó élére, még az első SCK él előtt", "A második SCK élen, az első bit mintavétele után", "Az SS felfutó élén, az átvitel lezárásakor"], answer: 1,
        explain: "CPHA = 0-nál az első él már mintavételi él, ezért az első bitnek előtte, az SS aktiválásakor kell a vonalon lennie." },
      { q: "Mit csinál egy nem kiválasztott slave a MISO kimenetével?", options: ["Logikai 1-et ad ki, jelezve, hogy nincs kiválasztva", "Logikai 0-t ad ki, jelezve a szabad állapotot", "Nagyimpedanciás (Hi-Z) állapotba kapcsolja", "Ismétli a MOSI-n kapott adatot a master felé"], answer: 2,
        explain: "A közös MISO vonalon csak a kiválasztott slave hajthat; a többi kimenete háromállapotú (Hi-Z)." },
      { q: "Független SS vonalakkal 5 slave-et kötünk egy masterre. Hány jelvezeték kell (GND nélkül)?", options: ["4", "5", "8", "20"], answer: 2,
        explain: "3 közös vonal (SCK, MOSI, MISO) + 5 SS = 8." },
      { q: "Mi történik, ha független SS-es kapcsolásban egyszerre két SS aktív?", options: ["A két slave felváltva válaszol, bitenként váltakozva", "Buszütközés a MISO-n: két push-pull kimenet hajtja a vonalat", "A master automatikusan arbitrál, és a kisebb sorszámú nyer", "Semmi sem történik, mert a MISO kimenetek open-drain típusúak"], answer: 1,
        explain: "Az SPI kimenetek push-pull kialakításúak, ellentétes szinteknél nagy áram folyik és a szint nem definiált; ezért mindig csak egy SS lehet aktív." },
      { q: "Daisy-chainben a master sorban az A, B, C bájtokat küldi 3 eszköznek. Hova kerül az A?", options: ["Az 1. eszközbe (a MOSI-hoz kötöttbe)", "A 2. eszközbe", "A 3. eszközbe (a MISO-hoz kötött, utolsóba)", "Mindhárom eszközbe"], answer: 2,
        explain: "A lánc egy nagy léptetőregiszter; az elsőként beléptetett bájtot a további 16 órajel a lánc végéig tolja." },
      { q: "Hány SCK-órajel kell 4 darab, egyenként 8 bites eszközből álló daisy-chain teljes írásához?", options: ["8", "16", "32", "4"], answer: 2,
        explain: "A lánc 4 × 8 = 32 bites léptetőregiszterként viselkedik, ezért 32 órajel kell egy SS-kereten belül." },
      { q: "Daisy-chain kapcsolásban mikor veszik át az eszközök az új adatot?", options: ["Minden 8. órajel után, bájthatáron", "Az SS felfutó élén, a keret végén", "Az SS lefutó élén, a keret elején", "Azonnal, bitenként, ahogy beérkeznek"], answer: 1,
        explain: "Az eszközök (pl. 74HC595 RCLK, MAX7219 LOAD) a keret végén, az SS/latch felfutó élén tárolják a regiszterük tartalmát." },
      { q: "Melyik NEM jellemzője az SPI-nek?", options: ["Full-duplex átvitel két külön adatvonalon", "Push-pull kimenetek a MOSI és MISO vonalon", "Beépített eszközcímzés és ACK nyugtázás", "A master által generált órajel az SCK-n"], answer: 2,
        explain: "Az SPI-ben nincs címzés (helyette SS vonal) és nincs nyugtázás; ezek az I²C jellemzői." },
      { q: "Hogyan jelezheti egy SPI slave, hogy új adata van?", options: ["Lehúzza az SS-t, ezzel jelezve a masternek az adatot", "Maga elindítja az SCK órajelet, és elküldi az adatot", "Külön IRQ/DRDY vonallal, vagy a master lekérdezi", "Egy ACK bitet küld a master felé a bájt végén"], answer: 2,
        explain: "A slave nem kezdeményezhet átvitelt; ehhez külön jelzővonal kell, vagy a masternek periodikusan le kell kérdeznie (polling)." },
      { q: "BME280-ból SPI-n olvassuk a 0xD0 chip-ID regisztert. Melyik bájtban érkezik az ID (0x60) a MISO-n?", options: ["Az elsőben, a cím küldése közben", "A másodikban, a dummy bájt küldése közben", "Az SS felfutó élén", "Külön keretben, a következő SS-ciklusban"], answer: 1,
        explain: "Az első bájt alatt a slave még csak megkapja a címet; a választ a következő bájtban adja, miközben a master dummy bájtot küld." },
      { q: "Mi a COPI megfelelője a klasszikus elnevezésben?", options: ["MISO", "MOSI", "SCK", "SS"], answer: 1,
        explain: "COPI = Controller Out, Peripheral In = MOSI (a 2020-ban javasolt új elnevezés). CIPO = MISO." }
    ],

    sources: [
      "Motorola: M68HC11 Reference Manual (M68HC11RM/AD), Serial Peripheral Interface fejezet (CPOL/CPHA, MODF)",
      "Freescale/NXP: SPI Block Guide (S12SPIV3) – „distributed 16-bit register”, CPOL/CPHA időzítés, SS kezelése",
      "Analog Devices, P. Dhaker: Introduction to SPI Interface, Analog Dialogue 52-09 (2018) – módok, több slave, daisy-chain",
      "Microchip: ATmega328P adatlap, SPI fejezet (SPCR, SPSR, SPDR, SPIF, DORD, órajelosztók, SS láb master módban)",
      "Bosch Sensortec: BME280 adatlap – SPI interfész (R/W bit a címbájt 7. bitjén, 0. és 3. mód, chip-ID 0xD0 = 0x60)",
      "Maxim Integrated: MAX7219/MAX7221 adatlap – DOUT, kaszkádolás, LOAD/CS, No-Op regiszter",
      "Nexperia/TI: 74HC595 adatlap – soros kimenet (QH′/Q7S), tárolóregiszter-órajel (RCLK/STCP)",
      "Winbond: W25Q sorozatú soros NOR flash adatlap – Read Data (03h) parancs",
      "OSHWA: A Resolution to Redefine SPI Signal Names (2020) – SDO/SDI, COPI/CIPO, CS",
      "Microchip: PIC MSSP modul dokumentáció – CKP/CKE bitek"
    ]
  };
})();

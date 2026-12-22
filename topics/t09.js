/* Tétel 09 – Digitális kimenetek, logikai szintek, szintillesztés
 * Modul a docs/topic-module-spec.md szerint. Tiszta DOM + inline SVG, külső függőség nélkül.
 */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ */
  /* SVG-szöveg segédfüggvények (statikus ábrákhoz és widgetekhez)       */
  /* ------------------------------------------------------------------ */
  function col(c) { return c ? "var(--" + c + ")" : "currentColor"; }
  function P(a) { var s = []; for (var i = 0; i < a.length; i += 2) s.push(a[i] + "," + a[i + 1]); return s.join(" "); }
  function ln(a, c, w, cls, dash) {
    return '<polyline points="' + P(a) + '" fill="none" stroke-linecap="round" stroke-linejoin="round" style="stroke:' +
      col(c) + ";stroke-width:" + (w || 2) + (dash ? ";stroke-dasharray:" + dash : "") + '"' + (cls ? ' class="' + cls + '"' : "") + "/>";
  }
  function poly(a, c) { return '<polygon points="' + P(a) + '" style="fill:' + col(c) + ';stroke:none"/>'; }
  function tx(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.a || "start") + '" style="fill:' + col(o.c) +
      ";font-size:" + (o.s || 11) + "px" + (o.b ? ";font-weight:700" : "") + '">' + s + "</text>";
  }
  function dot(x, y, c) { return '<circle cx="' + x + '" cy="' + y + '" r="3" style="fill:' + col(c) + '"/>'; }
  function rectF(x, y, w, h, c, op, stroke) {
    return '<rect x="' + x + '" y="' + y + '" width="' + Math.max(0, w) + '" height="' + Math.max(0, h) + '" style="fill:' + col(c) +
      ";fill-opacity:" + (op == null ? 1 : op) + (stroke ? ";stroke:" + col(stroke) + ";stroke-width:1.5" : "") + '"/>';
  }
  function box(x, y, w, h) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" style="fill:var(--surface);stroke:var(--border);stroke-width:2"/>';
  }
  function head(x, y, dx, dy, c, sz) {
    sz = sz || 7;
    var L = Math.sqrt(dx * dx + dy * dy); dx /= L; dy /= L;
    var bx = x - dx * sz, by = y - dy * sz, nx = -dy * sz * 0.45, ny = dx * sz * 0.45;
    return poly([x, y, bx + nx, by + ny, bx - nx, by - ny], c);
  }
  function gnd(x, y, c) { return ln([x - 10, y, x + 10, y], c) + ln([x - 6, y + 4, x + 6, y + 4], c) + ln([x - 2, y + 8, x + 2, y + 8], c); }
  function rail(x, y, label, c) { return ln([x - 10, y, x + 10, y], c, 2.5) + tx(x, y - 5, label, { a: "middle", s: 11 }); }
  function resV(x, y1, y2, label, c) {
    var m = (y1 + y2) / 2;
    return ln([x, y1, x, m - 12], c) + '<rect x="' + (x - 6) + '" y="' + (m - 12) + '" width="12" height="24" style="fill:var(--surface);stroke:' +
      col(c) + ';stroke-width:2"/>' + ln([x, m + 12, x, y2], c) + (label ? tx(x + 10, m + 4, label, { s: 10 }) : "");
  }
  function resH(x1, x2, y, label, c) {
    var m = (x1 + x2) / 2;
    return ln([x1, y, m - 12, y], c) + '<rect x="' + (m - 12) + '" y="' + (y - 6) + '" width="24" height="12" style="fill:var(--surface);stroke:' +
      col(c) + ';stroke-width:2"/>' + ln([m + 12, y, x2, y], c) + (label ? tx(m, y - 10, label, { a: "middle", s: 10 }) : "");
  }
  /* NPN: bázis balra (cx-30), kollektor fent (cy-30), emitter lent (cy+30) */
  function npn(cx, cy, c) {
    return ln([cx - 30, cy, cx - 10, cy], c) + ln([cx - 10, cy - 14, cx - 10, cy + 14], c, 3) +
      ln([cx - 10, cy - 6, cx, cy - 16, cx, cy - 30], c) + ln([cx - 10, cy + 6, cx, cy + 16, cx, cy + 30], c) + head(cx - 1, cy + 15, 10, 10, c);
  }
  /* MOSFET (növekményes): gate balra (cx-30). N: drain fent, source lent. P (p=true): source fent, drain lent. */
  function mos(cx, cy, c, p) {
    var s = ln([cx - 14, cy - 14, cx - 14, cy + 14], c, 2) +
      ln([cx - 8, cy - 16, cx - 8, cy - 8], c, 3) + ln([cx - 8, cy - 4, cx - 8, cy + 4], c, 3) + ln([cx - 8, cy + 8, cx - 8, cy + 16], c, 3) +
      ln([cx - 8, cy - 12, cx, cy - 12, cx, cy - 30], c) + ln([cx - 8, cy + 12, cx, cy + 12, cx, cy + 30], c);
    if (!p) {
      s += ln([cx - 30, cy, cx - 14, cy], c) + ln([cx - 4, cy, cx, cy, cx, cy + 12], c) + head(cx - 8, cy, -1, 0, c, 6);
    } else {
      s += ln([cx - 30, cy, cx - 21, cy], c) + '<circle cx="' + (cx - 17.5) + '" cy="' + cy + '" r="3.5" style="fill:var(--surface);stroke:' + col(c) +
        ';stroke-width:1.5"/>' + ln([cx - 8, cy, cx, cy, cx, cy - 12], c) + head(cx, cy, 1, 0, c, 6);
    }
    return s;
  }
  /* Dióda anódtól (x1,y1) katódig (x2,y2); z=true: Zener */
  function diode(x1, y1, x2, y2, c, z) {
    var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy); dx /= L; dy /= L;
    var nx = -dy, ny = dx, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    var ax = mx - 6 * dx, ay = my - 6 * dy, kx = mx + 6 * dx, ky = my + 6 * dy;
    var s = ln([x1, y1, ax, ay], c) + ln([kx, ky, x2, y2], c) +
      poly([ax + 7 * nx, ay + 7 * ny, ax - 7 * nx, ay - 7 * ny, kx, ky], c) +
      ln([kx + 7 * nx, ky + 7 * ny, kx - 7 * nx, ky - 7 * ny], c, 2.5);
    if (z) s += ln([kx + 7 * nx, ky + 7 * ny, kx + 7 * nx - 4 * dx, ky + 7 * ny - 4 * dy], c, 2.5) +
      ln([kx - 7 * nx, ky - 7 * ny, kx - 7 * nx + 4 * dx, ky - 7 * ny + 4 * dy], c, 2.5);
    return s;
  }
  function svgWrap(w, h, label, body, maxw) {
    return '<svg viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + label + '" style="display:block;width:100%;height:auto;max-width:' +
      (maxw || 560) + 'px;font-family:inherit">' + body + "</svg>";
  }
  function fmt(v, d) { return v.toFixed(d == null ? 2 : d).replace(".", ","); }

  /* ------------------------------------------------------------------ */
  /* Widget-segédek (DOM)                                                */
  /* ------------------------------------------------------------------ */
  var CSS =
    ".t09{color:var(--text);min-width:0}" +
    ".t09 .t09-row{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}" +
    ".t09 .t09-btn{margin:0;min-height:44px;min-width:44px;padding:8px 10px;border-radius:10px;border:1px solid var(--border);" +
    "background:var(--surface);color:var(--text);font:inherit;font-size:14px;font-weight:600;cursor:pointer;flex:1 1 auto;touch-action:manipulation;white-space:normal}" +
    ".t09 .t09-btn[aria-pressed=\"true\"]{background:var(--accent);border-color:var(--accent);color:var(--surface)}" +
    ".t09 .t09-out{background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:8px 10px;margin:8px 0;font-size:14px;line-height:1.45;overflow-wrap:anywhere}" +
    ".t09 .t09-out p{margin:4px 0}" +
    ".t09 .t09-good{color:var(--good);font-weight:700}.t09 .t09-bad{color:var(--bad);font-weight:700}.t09 .t09-warn{color:var(--warn);font-weight:700}" +
    ".t09 label{display:flex;flex-direction:column;gap:2px;font-size:13px;color:var(--muted);flex:1 1 130px;min-width:0}" +
    ".t09 select{min-height:44px;border-radius:10px;border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;font-size:14px;padding:6px 8px;width:100%;min-width:0;max-width:100%}" +
    ".t09 input[type=range]{width:100%;min-height:44px;margin:0;accent-color:var(--accent)}" +
    ".t09 .t09-flow{stroke-dasharray:6 6;animation:t09flow .7s linear infinite}" +
    "@keyframes t09flow{to{stroke-dashoffset:-12}}" +
    ".t09.t09-still .t09-flow{animation:none}" +
    ".t09 svg{display:block;width:100%;height:auto;max-width:100%}";

  function mount(host, ctx) {
    var st = document.createElement("style");
    st.textContent = CSS;
    host.appendChild(st);
    var root = document.createElement("div");
    root.className = "t09" + (ctx && ctx.reducedMotion ? " t09-still" : "");
    host.appendChild(root);
    return root;
  }
  function E(tag, cls, parent, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function btn(parent, label, onClick) {
    var b = E("button", "t09-btn", parent, label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }
  function pressed(b, on) { b.setAttribute("aria-pressed", on ? "true" : "false"); }
  function selectBox(parent, labelText, options, value, onChange) {
    var l = E("label", "", parent, labelText);
    var s = E("select", "", l);
    options.forEach(function (o) {
      var op = E("option", "", s, o[1]);
      op.value = String(o[0]);
      if (String(o[0]) === String(value)) op.selected = true;
    });
    s.addEventListener("change", function () { onChange(s.value); });
    return s;
  }
  function interact(ctx) { return (ctx && typeof ctx.onInteract === "function") ? ctx.onInteract : function () {}; }

  /* ================================================================== */
  /* 1. WIDGET: kimeneti fokozat felfedező                               */
  /* ================================================================== */
  function wOutputStage(host, ctx) {
    var root = mount(host, ctx), hit = interact(ctx);
    var st = { type: "pp", a: 1, oe: 1, d2: 0, pu: 1, vpu: 5, dev2: 0 };
    var types = [["pp", "Totem-pole"], ["ts", "Tri-state"], ["oc", "Open-collector"], ["od", "Open-drain"]];
    var r1 = E("div", "t09-row", root);
    var tb = types.map(function (t) { return btn(r1, t[1], function () { st.type = t[0]; act(); }); });
    var r2 = E("div", "t09-row", root);
    var bA = btn(r2, "", function () { st.a ^= 1; act(); });
    var bOE = btn(r2, "", function () { st.oe ^= 1; act(); });
    var bD2 = btn(r2, "", function () { st.d2 = (st.d2 + 1) % 3; act(); });
    var bPU = btn(r2, "", function () { st.pu ^= 1; act(); });
    var bV = btn(r2, "", function () { st.vpu = st.vpu === 5 ? 12 : (st.vpu === 12 ? 3.3 : 5); act(); });
    var bDev = btn(r2, "", function () { st.dev2 ^= 1; act(); });
    var fig = E("div", "", root);
    var out = E("div", "t09-out", root);
    out.setAttribute("aria-live", "polite");

    function act() { hit(); render(); }
    function show(b, on) { b.style.display = on ? "" : "none"; }

    function render() {
      var t = st.type, isPP = t === "pp" || t === "ts", s = "", msg = "";
      tb.forEach(function (b, i) { pressed(b, types[i][0] === t); });
      bA.textContent = "A bemenet: " + (st.a ? "1 (H)" : "0 (L)"); pressed(bA, st.a === 1);
      show(bOE, t === "ts"); bOE.textContent = "OE: " + (st.oe ? "engedélyezve" : "tiltva"); pressed(bOE, st.oe === 1);
      show(bD2, t === "ts"); bD2.textContent = "2. meghajtó: " + ["tiltva (Hi-Z)", "H-t hajt", "L-t hajt"][st.d2]; pressed(bD2, st.d2 > 0);
      show(bPU, !isPP); bPU.textContent = "Felhúzó ellenállás: " + (st.pu ? "van" : "nincs"); pressed(bPU, st.pu === 1);
      show(bV, !isPP && st.pu); bV.textContent = "Felhúzás: Vpu = " + fmt(st.vpu, st.vpu === 3.3 ? 1 : 0) + " V";
      show(bDev, !isPP); bDev.textContent = "2. eszköz: " + (st.dev2 ? "lehúz" : "elenged"); pressed(bDev, st.dev2 === 1);

      // vezérlő logika doboz
      s += box(12, 62, 92, 146) + tx(58, 130, "Vezérlő", { a: "middle", s: 12 }) + tx(58, 146, "logika", { a: "middle", s: 12 });
      s += tx(58, 52, "A = " + st.a, { a: "middle", s: 13, b: true });
      if (t === "ts") s += tx(58, 228, "OE = " + st.oe, { a: "middle", s: 13, b: true });

      var level, lineC;
      if (isPP) {
        var en = t === "pp" || st.oe === 1;
        var pOn = en && st.a === 1, nOn = en && st.a === 0;
        var gP = en ? (st.a ? "L" : "H") : "H", gN = en ? (st.a ? "L" : "H") : "L";
        var d2en = t === "ts" && st.d2 > 0, d2H = st.d2 === 1;
        var clash = en && d2en && ((st.a === 1) !== d2H);
        if (clash) level = "X"; else if (en) level = st.a ? "H" : "L"; else if (d2en) level = d2H ? "H" : "L"; else level = "Z";
        lineC = level === "X" ? "bad" : level === "H" ? "sig1" : level === "L" ? "sig2" : "muted";
        s += rail(200, 22, "VDD") + ln([200, 22, 200, 55]) + mos(200, 85, pOn ? "good" : "muted", true) +
          ln([200, 115, 200, 165]) + mos(200, 195, nOn ? "good" : "muted", false) + ln([200, 225, 200, 238]) + gnd(200, 238);
        s += ln([104, 85, 170, 85]) + ln([104, 195, 170, 195]);
        s += tx(137, 78, "G = " + gP, { a: "middle", s: 11 }) + tx(137, 188, "G = " + gN, { a: "middle", s: 11 });
        s += tx(226, 72, "P-FET", { s: 11, c: pOn ? "good" : "muted", b: pOn }) + tx(226, 86, pOn ? "vezet" : "zárt", { s: 11, c: pOn ? "good" : "muted" });
        s += tx(226, 212, "N-FET", { s: 11, c: nOn ? "good" : "muted", b: nOn }) + tx(226, 226, nOn ? "vezet" : "zárt", { s: 11, c: nOn ? "good" : "muted" });
        s += ln([200, 140, 392, 140], lineC, 3, "", level === "Z" ? "5 5" : "") + dot(200, 140);
        if (t === "ts") {
          s += box(300, 172, 92, 56) + tx(346, 192, "2. meghajtó", { a: "middle", s: 11 }) +
            tx(346, 212, ["Hi-Z", "H-t hajt", "L-t hajt"][st.d2], { a: "middle", s: 12, b: true });
          s += ln([346, 140, 346, 172], st.d2 ? lineC : "muted", 2, "", st.d2 ? "" : "4 4") + dot(346, 140);
        }
        // áramutak
        if (clash) {
          s += st.a === 1 ? ln([208, 26, 208, 134, 340, 134, 340, 170], "bad", 3, "t09-flow") : ln([352, 170, 352, 146, 208, 146, 208, 234], "bad", 3, "t09-flow");
        } else if (pOn) {
          s += ln([208, 26, 208, 134, 380, 134], "warn", 3, "t09-flow");
        } else if (nOn) {
          s += ln([380, 146, 208, 146, 208, 234], "warn", 3, "t09-flow");
        }
        if (clash) {
          msg = "<p><span class='t09-bad'>BUSZÜTKÖZÉS (bus contention)!</span> Két engedélyezett meghajtó ellentétes szintet hajt: a tápból az egyik felső és a másik alsó tranzisztoron át kis ellenállású út alakul ki a föld felé. Nagy áram, határozatlan buszszint, melegedés, akár károsodás.</p>";
        } else if (en && level === "H") {
          msg = "<p><b>Y = H ≈ VDD.</b> A felső (P-csatornás) tranzisztor vezet, az alsó zárt. A kimenet <em>forrásáramot</em> (source, IOH) ad a terhelésbe.</p>";
        } else if (en) {
          msg = "<p><b>Y = L ≈ 0 V.</b> Az alsó (N-csatornás) tranzisztor vezet, a felső zárt. A kimenet <em>nyelőáramot</em> (sink, IOL) vezet a föld felé.</p>";
        } else if (d2en) {
          msg = "<p><b>Busz = " + level + ", a 2. meghajtó hajtja.</b> A mi kimenetünk Hi-Z (mindkét tranzisztor zárt), így nem zavar. Ez a buszmegosztás lényege: egyszerre csak egy meghajtó engedélyezett.</p>";
        } else {
          msg = "<p><b>Y = Hi-Z (nagyimpedanciás állapot).</b> OE tiltva: mindkét kimeneti tranzisztor zárt, a kimenet gyakorlatilag le van választva (csak µA-es szivárgási áram). Mivel senki sem hajtja, a busz <span class='t09-warn'>lebeg</span>: felhúzó/lehúzó ellenállás vagy bus-hold kell.</p>";
        }
        if (t === "pp") msg += "<p style='color:var(--muted)'>Stacionárius állapotban mindig pontosan egy tranzisztor vezet → kis kimeneti ellenállás mindkét szinten. (Egyszerűsített CMOS ellenütemű fokozat, neminvertáló pufferként; TTL-ben ugyanezt két bipoláris tranzisztor, Q3 és Q4 végzi.)</p>";
        if (t === "ts" && en && d2en && !clash) msg += "<p class='t09-warn'>Két engedélyezett meghajtó most éppen azonos szintet ad, ezért nincs áramütközés, de ez is szabálysértés: ha valamelyik vált, buszütközés lesz.</p>";
      } else {
        var tOn = st.a === 0, low = tOn || st.dev2 === 1;
        level = low ? "L" : (st.pu ? "H" : "Z");
        lineC = level === "H" ? "sig1" : level === "L" ? "sig2" : "muted";
        s += ln([104, 195, 170, 195]) + tx(137, 188, (t === "oc" ? "B = " : "G = ") + (tOn ? "H" : "L"), { a: "middle", s: 11 });
        s += (t === "oc" ? npn(200, 195, tOn ? "good" : "muted") : mos(200, 195, tOn ? "good" : "muted", false));
        s += tx(212, 250, (t === "oc" ? "NPN" : "N-FET") + (tOn ? ": vezet" : ": zárt"), { s: 11, c: tOn ? "good" : "muted", b: tOn });
        s += ln([200, 165, 200, 140]) + ln([200, 225, 200, 232]) + gnd(200, 232);
        if (st.pu) {
          s += rail(266, 22, "Vpu = " + fmt(st.vpu, st.vpu === 3.3 ? 1 : 0) + " V") + resV(266, 22, 140, "Rp") + dot(266, 140);
        } else {
          s += tx(266, 60, "nincs", { a: "middle", s: 11, c: "muted" }) + tx(266, 74, "felhúzó", { a: "middle", s: 11, c: "muted" });
        }
        s += mos(330, 195, st.dev2 ? "good" : "muted", false) + ln([330, 165, 330, 140]) + dot(330, 140) + ln([330, 225, 330, 232]) + gnd(330, 232);
        s += tx(296, 190, "2.", { a: "end", s: 12, b: true }) + ln([292, 195, 300, 195]);
        s += ln([200, 140, 392, 140], lineC, 3, "", level === "Z" ? "5 5" : "") + dot(200, 140);
        if (low && st.pu) {
          if (tOn) s += ln([272, 26, 272, 146, 208, 146, 208, 228], "warn", 3, "t09-flow");
          if (st.dev2) s += ln([272, 26, 272, 146, 338, 146, 338, 228], "warn", 3, "t09-flow");
        }
        var vs = fmt(st.vpu, st.vpu === 3.3 ? 1 : 0) + " V";
        if (tOn) {
          msg = "<p><b>Y = L.</b> A saját kimeneti tranzisztor vezet és nyeli a felhúzó áramát (" + (t === "oc" ? "OC: VOL ≈ UCE(sat), néhány tized V" : "OD: VOL = IOL · RDS(on)") + ")." +
            (st.pu ? " L állapotban statikus áram folyik: I ≈ Vpu / Rp." : "") + "</p>";
        } else if (st.dev2) {
          msg = "<p><b>Y = L, mert a 2. eszköz lehúzza.</b> A mi kimenetünk elenged, a vonal mégis L: <em>wired-AND</em> – a vonal csak akkor H, ha mindenki elenged. Rövidzár nincs, az áramot Rp korlátozza.</p>";
        } else if (st.pu) {
          msg = "<p><b>Y = H = Vpu = " + vs + ".</b> Minden kimenet elenged (a tranzisztorok zártak), a H szintet a felhúzó ellenállás adja. A felfutó él passzív: sebességét Rp · C határozza meg.</p>";
        } else {
          msg = "<p><b>Y = <span class='t09-warn'>határozatlan (lebeg)</span>.</b> Felhúzó nélkül a zárt tranzisztor nem állít elő H szintet: a kimenet Hi-Z, a vevő bemenete a tiltott tartományba sodródhat.</p>";
        }
        if (st.pu && st.vpu !== 5) {
          msg += "<p style='color:var(--muted)'>Eltérő tápra húzás (az IC tápja itt 5 V): a H szint = Vpu = " + vs + ". " +
            (st.vpu > 5 ? "Csak akkor szabad, ha a kimeneti tranzisztor bírja (pl. 7406/7407: 30 V); a VCC felé védődiódás CMOS-lábat VCC fölé húzni tilos."
              : "Így egy 5 V-os IC OC/OD kimenete közvetlenül 3,3 V-os logikát hajthat (lefelé illesztés).") + "</p>";
        }
      }
      var lvlTxt = level === "Z" ? "Hi-Z" : level === "X" ? "ütközés!" : level;
      s += tx(392, 130, "Y = " + lvlTxt, { a: "end", s: 14, b: true, c: lineC === "muted" ? "warn" : lineC });
      fig.innerHTML = svgWrap(400, 262, "Kimeneti fokozat kapcsolási vázlata", s, 640);
      out.innerHTML = msg;
    }
    render();
    return function cleanup() { root.innerHTML = ""; };
  }

  /* ================================================================== */
  /* 2. WIDGET: feszültségszint-vonalzó                                  */
  /* ================================================================== */
  var FAM = [
    { k: "ttl", n: "Standard TTL (7400), 5 V", vcc: 5, vomax: 3.9, voh: 2.4, vol: 0.4, vih: 2.0, vil: 0.8, vin: 5, vabs: 5.5,
      c: "IOH = −0,4 mA, IOL = 16 mA; bemenet: üzemi 0 … VCC, abs. max. 5,5 V" },
    { k: "ls", n: "74LS (TTL), 5 V", vcc: 5, vomax: 3.9, voh: 2.7, vol: 0.5, vih: 2.0, vil: 0.8, vin: 5, vabs: 7,
      c: "IOH = −0,4 mA, IOL = 8 mA; bemenet: üzemi 0 … VCC, abs. max. 7 V" },
    { k: "hc", n: "74HC (CMOS), VCC = 4,5 V", vcc: 4.5, voh: 3.98, vol: 0.26, vih: 3.15, vil: 1.35, vin: 4.5, vabs: 5.0,
      c: "|IO| = 4 mA, 25 °C; bemenet: üzemi 0 … VCC, abs. max. VCC + 0,5 V (nem üzemi határ)" },
    { k: "hct", n: "74HCT (CMOS, TTL-bemenet), VCC = 4,5 V", vcc: 4.5, voh: 3.98, vol: 0.26, vih: 2.0, vil: 0.8, vin: 4.5, vabs: 5.0,
      c: "|IO| = 4 mA, 25 °C; bemenet: üzemi 0 … VCC, abs. max. VCC + 0,5 V (nem üzemi határ)" },
    { k: "lvttl", n: "LVTTL 3,3 V", vcc: 3.3, voh: 2.4, vol: 0.4, vih: 2.0, vil: 0.8, vin: 3.6,
      c: "|IO| = 2 mA; bemenet: VIH max. = VDD + 0,3 V (üzemi érték)" },
    { k: "lvcmos", n: "LVCMOS 3,3 V", vcc: 3.3, voh: 3.1, vol: 0.2, vih: 2.0, vil: 0.8, vin: 3.6,
      c: "|IO| = 100 µA, VOH = VDD − 0,2 V; bemenet: VIH max. = VDD + 0,3 V (üzemi érték)" },
    { k: "lvc", n: "74LVC, VCC = 3,3 V (5 V-tűrő bemenet)", vcc: 3.3, voh: 3.1, vol: 0.2, vih: 2.0, vil: 0.8, vin: 5.5, vabs: 6.5,
      c: "|IO| = 100 µA, VOH = VCC − 0,2 V; 5 V-tűrő bemenet: üzemi 0 … 5,5 V a VCC-től függetlenül, abs. max. 6,5 V" }
  ];
  function fam(k) { for (var i = 0; i < FAM.length; i++) if (FAM[i].k === k) return FAM[i]; return FAM[0]; }

  function wLevelRuler(host, ctx) {
    var root = mount(host, ctx), hit = interact(ctx);
    var st = { d: "ttl", r: "hc" };
    var row = E("div", "t09-row", root);
    var opts = FAM.map(function (f) { return [f.k, f.n]; });
    var sd = selectBox(row, "Meghajtó (kimenet)", opts, st.d, function (v) { st.d = v; hit(); render(); });
    var sr = selectBox(row, "Vevő (bemenet)", opts, st.r, function (v) { st.r = v; hit(); render(); });
    var ex = E("div", "t09-row", root);
    [["TTL → 74HC", "ttl", "hc"], ["74HC → 74LS", "hc", "ls"], ["LVCMOS → 74HC", "lvcmos", "hc"], ["LVCMOS → 74HCT", "lvcmos", "hct"],
      ["74HC → LVCMOS", "hc", "lvcmos"], ["74HC → 74LVC", "hc", "lvc"]].forEach(function (e) {
      btn(ex, e[0], function () { st.d = e[1]; st.r = e[2]; sd.value = e[1]; sr.value = e[2]; hit(); render(); });
    });
    var fig = E("div", "", root), out = E("div", "t09-out", root);
    out.setAttribute("aria-live", "polite");

    function Y(v) { return 272 - Math.max(0, Math.min(v, 5.5)) * 44; }
    function render() {
      var d = fam(st.d), r = fam(st.r), s = "";
      var dx = 58, rx = 252, w = 84;
      for (var v = 0; v <= 5; v++) s += ln([44, Y(v), 350, Y(v)], "border", 1) + tx(40, Y(v) + 4, v + " V", { a: "end", s: 10, c: "muted" });
      s += tx(dx + w / 2, 14, "Meghajtó", { a: "middle", s: 12, b: true }) + tx(rx + w / 2, 14, "Vevő", { a: "middle", s: 12, b: true });
      // meghajtó oszlop
      s += rectF(dx, Y(d.vcc), w, Y(d.voh) - Y(d.vcc), "sig1", 0.35) + rectF(dx, Y(d.voh), w, Y(d.vol) - Y(d.voh), "muted", 0.12) +
        rectF(dx, Y(d.vol), w, Y(0) - Y(d.vol), "sig2", 0.35);
      s += tx(dx + w / 2, (Y(d.vcc) + Y(d.voh)) / 2 + 4, "H", { a: "middle", s: 12, b: true, c: "sig1" });
      s += tx(dx + w / 2, (Y(d.voh) + Y(d.vol)) / 2 + 4, "nem garantált", { a: "middle", s: 10, c: "muted" });
      s += ln([dx, Y(d.voh), dx + w, Y(d.voh)], "sig1", 2) + ln([dx, Y(d.vol), dx + w, Y(d.vol)], "sig2", 2) + ln([dx, Y(d.vcc), dx + w, Y(d.vcc)], "text", 1, "", "3 3");
      s += tx(dx + 3, Y(d.voh) - 3, "VOH " + fmt(d.voh), { s: 10 }) + tx(dx + 3, Y(d.vol) - 3, "VOL " + fmt(d.vol), { s: 10 }) +
        tx(dx + w - 2, Y(d.vcc) - 3, "max ≈ " + fmt(d.vcc, 1), { a: "end", s: 9, c: "muted" });
      // vevő oszlop
      var top = Math.min(r.vin, 5.5);
      s += rectF(rx, Y(top), w, Y(r.vih) - Y(top), "sig1", 0.35) + rectF(rx, Y(r.vih), w, Y(r.vil) - Y(r.vih), "warn", 0.3) +
        rectF(rx, Y(r.vil), w, Y(0) - Y(r.vil), "sig2", 0.35);
      if (r.vin < 5.5) s += rectF(rx, Y(5.5), w, Y(r.vin) - Y(5.5), "bad", 0.25) + tx(rx + w / 2, (Y(5.5) + Y(r.vabs && r.vabs < 5.5 ? r.vabs : r.vin)) / 2 + 4, "üzemen kívül", { a: "middle", s: 10, c: "bad", b: true });
      if (r.vabs && r.vabs < 5.5) s += ln([rx, Y(r.vabs), rx + w, Y(r.vabs)], "bad", 1.5, "", "4 3") + tx(rx + w / 2, Y(r.vabs) + 13, "abs. max " + fmt(r.vabs, 1), { a: "middle", s: 10, c: "bad" });
      s += tx(rx + w / 2, (Y(r.vih) + Y(r.vil)) / 2 + 4, "tiltott", { a: "middle", s: 11, c: "warn", b: true });
      s += ln([rx, Y(r.vih), rx + w, Y(r.vih)], "sig1", 2) + ln([rx, Y(r.vil), rx + w, Y(r.vil)], "sig2", 2);
      s += tx(rx + 3, Y(r.vih) - 3, "VIH " + fmt(r.vih), { s: 10 }) + tx(rx + 3, Y(r.vil) + 12, "VIL " + fmt(r.vil), { s: 10 });
      // zajtávolságok
      var nmh = d.voh - r.vih, nml = r.vil - d.vol, vomax = d.vomax || d.vcc, tol = vomax <= r.vin + 1e-9, tolAbs = !tol && r.vabs && vomax <= r.vabs + 1e-9;
      s += ln([dx + w, Y(d.voh), 196, Y(d.voh)], "sig1", 1, "", "3 3") + ln([170, Y(r.vih), rx, Y(r.vih)], "sig1", 1, "", "3 3");
      s += ln([dx + w, Y(d.vol), 222, Y(d.vol)], "sig2", 1, "", "3 3") + ln([196, Y(r.vil), rx, Y(r.vil)], "sig2", 1, "", "3 3");
      s += ln([176, Y(r.vih), 176, Y(d.voh)], nmh >= 0 ? "good" : "bad", 3) + tx(172, (Y(r.vih) + Y(d.voh)) / 2 + 4, "NMH", { a: "end", s: 10, b: true, c: nmh >= 0 ? "good" : "bad" });
      s += ln([216, Y(d.vol), 216, Y(r.vil)], nml >= 0 ? "good" : "bad", 3) + tx(212, (Y(d.vol) + Y(r.vil)) / 2 + 4, "NML", { a: "end", s: 10, b: true, c: nml >= 0 ? "good" : "bad" });
      fig.innerHTML = svgWrap(360, 280, "Kimeneti és bemeneti feszültségtartományok", s, 560);

      function ok(b) { return b ? "<span class='t09-good'>OK</span>" : "<span class='t09-bad'>HIBA</span>"; }
      var lv = nmh >= 0 && nml >= 0, html = "";
      html += "<p><b>Meghajtó:</b> " + d.n + " – VOH ≥ " + fmt(d.voh) + " V, VOL ≤ " + fmt(d.vol) + " V <span style='color:var(--muted)'>(" + d.c + ")</span></p>";
      html += "<p><b>Vevő:</b> " + r.n + " – VIH = " + fmt(r.vih) + " V, VIL = " + fmt(r.vil) + " V <span style='color:var(--muted)'>(" + r.c + ")</span></p>";
      html += "<p>NMH = VOH − VIH = " + fmt(d.voh) + " − " + fmt(r.vih) + " = <b>" + (nmh >= 0 ? "+" : "") + fmt(nmh) + " V</b> " + ok(nmh >= 0) + "</p>";
      html += "<p>NML = VIL − VOL = " + fmt(r.vil) + " − " + fmt(d.vol) + " = <b>" + (nml >= 0 ? "+" : "") + fmt(nml) + " V</b> " + ok(nml >= 0) + "</p>";
      html += "<p>Feszültségtűrés: a meghajtó kimenete legfeljebb ≈ " + fmt(vomax, 1) + " V " + (d.vomax ? "(TTL totem-pole, legrosszabb eset: a H szint ≈ VCC − 2·U<sub>BE</sub>, 5,25 V-os tápnál ≈ 3,9 V; nem éri el a tápot) " : "(legrosszabb esetben a saját tápja) ") + (tol ? "≤" : ">") +
        " a vevő ajánlott üzemi bemeneti tartományának felső határa (" + fmt(r.vin, 1) + " V) " + (tolAbs ? "<span class='t09-warn'>FIGYELEM</span>" : ok(tol)) + "</p>" +
        (r.vabs ? "<p style='color:var(--muted)'>A vevő abszolút maximuma (károsodási határ, nem üzemi érték): " + fmt(r.vabs, 1) + " V.</p>" : "");
      if (lv && tol) {
        html += "<p class='t09-good'>KOMPATIBILIS (feszültségszintek alapján). A kisebbik zajtávolság: " + fmt(Math.min(nmh, nml)) + " V. Az áramterhelhetőséget (fan-out) külön ellenőrizni kell.</p>";
      } else if (lv && tolAbs) {
        html += "<p class='t09-warn'>FELTÉTELESEN KOMPATIBILIS: a szintek rendben vannak, és azonos tápról (pl. mindkét IC 5 V-ról) a feszültségtűrés is teljesül. Ha a vevő tápja alacsonyabb, a meghajtó H szintje az ajánlott üzemi tartomány fölé eshet.</p>";
      } else {
        html += "<p class='t09-bad'>NEM KOMPATIBILIS.</p>";
        if (nmh < 0) html += "<p>A H szint nem éri el VIH-t → TTL-bemenetű (HCT/AHCT) vevő, felhúzó ellenállás vagy felfelé illesztő (tranzisztoros, OD + felhúzó, szintillesztő IC).</p>";
        if (nml < 0) html += "<p>Az L szint magasabb, mint VIL → más család vagy szintillesztő.</p>";
        if (tolAbs && !lv) html += "<p>A H szint az ajánlott üzemi tartomány fölé eshet, de az abs. max. alatt marad: károsodás nem várható, a működés viszont csak az üzemi tartományban garantált. Azonos tápról (pl. mindkét IC 5 V-ról) ez nem fordul elő.</p>";
        if (!tol && !tolAbs) html += "<p>A vevő bemenete túlfeszültséget kaphat (a védődióda a VCC felé vezetne) → 5 V-tűrő bemenet (pl. 74LVC), feszültségosztó, Zener + soros ellenállás vagy szintillesztő.</p>";
      }
      out.innerHTML = html;
    }
    render();
    return function cleanup() { root.innerHTML = ""; };
  }

  /* ================================================================== */
  /* 3. WIDGET: Schmitt-trigger demó                                     */
  /* ================================================================== */
  function wSchmitt(host, ctx) {
    var root = mount(host, ctx), hit = interact(ctx);
    var N = 300, X0 = 44, X1 = 354, DX = (X1 - X0) / N, raf = 0, last = 0, acc = 0;
    var seed = 20240917, noise = [];
    for (var i = 0; i <= N; i++) { // determinisztikus álvéletlen zaj (mulberry32)
      seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      noise.push((((t ^ (t >>> 14)) >>> 0) / 4294967296) * 2 - 1);
    }
    var st = { amp: 0.3, hys: 1.0, cur: ctx && ctx.reducedMotion ? N : 0, playing: !(ctx && ctx.reducedMotion) };
    var r1 = E("div", "t09-row", root);
    var lA = E("label", "", r1), lH = E("label", "", r1);
    var iA = E("input", "", lA); iA.type = "range"; iA.min = "0"; iA.max = "0.6"; iA.step = "0.05"; iA.value = String(st.amp);
    var iH = E("input", "", lH); iH.type = "range"; iH.min = "0"; iH.max = "1.6"; iH.step = "0.1"; iH.value = String(st.hys);
    var tA = document.createTextNode(""), tH = document.createTextNode("");
    lA.insertBefore(tA, iA); lH.insertBefore(tH, iH);
    iA.addEventListener("input", function () { st.amp = parseFloat(iA.value); hit(); draw(); });
    iH.addEventListener("input", function () { st.hys = parseFloat(iH.value); hit(); draw(); });
    var r2 = E("div", "t09-row", root);
    var bP = btn(r2, "", function () { if (st.cur >= N) st.cur = 0; st.playing = !st.playing; hit(); sync(); });
    btn(r2, "Lépés ▸", function () { st.playing = false; st.cur = Math.min(N, st.cur + 10); hit(); sync(); });
    btn(r2, "Újra", function () { st.playing = false; st.cur = 0; hit(); sync(); });
    var fig = E("div", "", root), out = E("div", "t09-out", root);

    function vin(k) { return 2.5 - 2.0 * Math.cos(2 * Math.PI * 1.5 * k / N) + st.amp * noise[k]; }
    function draw() {
      tA.nodeValue = "Zaj amplitúdója: ±" + fmt(st.amp) + " V (p-p " + fmt(2 * st.amp) + " V)";
      tH.nodeValue = "Hiszterézis ΔVT: " + fmt(st.hys) + " V";
      var vtp = 2.5 + st.hys / 2, vtm = 2.5 - st.hys / 2;
      var Yi = function (v) { return 128 - v * 22; };
      var s = "";
      s += rectF(X0, 18, X1 - X0, 112, "surface", 1, "border");
      s += tx(4, 24, "Vbe", { s: 11, b: true }) + tx(4, 172, "Komp.", { s: 11, b: true }) + tx(4, 228, "Schmitt", { s: 10, b: true });
      s += tx(40, Yi(5) + 4, "5 V", { a: "end", s: 9, c: "muted" }) + tx(40, Yi(0) + 4, "0", { a: "end", s: 9, c: "muted" });
      s += ln([X0, Yi(2.5), X1, Yi(2.5)], "sig3", 1.5, "", "6 4") + tx(X1 - 2, Yi(2.5) - 3, "VT = 2,5", { a: "end", s: 9, c: "sig3" });
      if (st.hys > 0) {
        s += ln([X0, Yi(vtp), X1, Yi(vtp)], "sig4", 1.5, "", "2 3") + ln([X0, Yi(vtm), X1, Yi(vtm)], "sig4", 1.5, "", "2 3");
        s += tx(X0 + 2, Yi(vtp) - 3, "VT+ = " + fmt(vtp, 2), { s: 9, c: "sig4" }) + tx(X0 + 2, Yi(vtm) + 10, "VT− = " + fmt(vtm, 2), { s: 9, c: "sig4" });
      }
      var pin = [], pc = [], ps = [], c = 0, sc = 0, nC = 0, nS = 0, yc = function (b) { return b ? 152 : 182; }, ys = function (b) { return b ? 208 : 238; };
      for (var k = 0; k <= st.cur; k++) {
        var v = vin(k), x = X0 + k * DX;
        pin.push(x, Math.max(18, Math.min(130, Yi(v))));
        var nc = v > 2.5 ? 1 : 0, ns = sc;
        if (v > vtp) ns = 1; else if (v < vtm) ns = 0;
        if (k === 0) { c = nc; sc = ns; pc.push(x, yc(c)); ps.push(x, ys(sc)); continue; }
        if (nc !== c) { pc.push(x, yc(c), x, yc(nc)); c = nc; nC++; }
        if (ns !== sc) { ps.push(x, ys(sc), x, ys(ns)); sc = ns; nS++; }
      }
      var xe = X0 + st.cur * DX;
      pc.push(xe, yc(c)); ps.push(xe, ys(sc));
      s += ln([X0, 146, X0, 188], "border", 1) + tx(X0 - 4, 156, "H", { a: "end", s: 9, c: "muted" }) + tx(X0 - 4, 186, "L", { a: "end", s: 9, c: "muted" });
      s += ln([X0, 202, X0, 244], "border", 1) + tx(X0 - 4, 212, "H", { a: "end", s: 9, c: "muted" }) + tx(X0 - 4, 242, "L", { a: "end", s: 9, c: "muted" });
      if (pin.length >= 4) s += ln(pin, "sig1", 1.5);
      if (pc.length >= 4) s += ln(pc, nC > 3 ? "bad" : "sig2", 2);
      if (ps.length >= 4) s += ln(ps, nS > 3 ? "bad" : "good", 2.5);
      s += ln([xe, 14, xe, 246], "muted", 1, "", "2 3");
      fig.innerHTML = svgWrap(360, 250, "Zajos, lassú bemenet és a két kimenet", s, 640);
      var pp = 2 * st.amp;
      out.innerHTML = "<p>Kimeneti váltások eddig – komparátor (hiszterézis nélkül): <b>" + nC + "</b>, Schmitt-trigger: <b>" + nS + "</b> (a teljes ablakban ideálisan 3).</p>" +
        (st.hys === 0 ? "<p class='t09-warn'>ΔVT = 0: a Schmitt-trigger egyszerű komparátorrá válik, ugyanúgy pereg.</p>"
          : st.hys > pp ? "<p class='t09-good'>ΔVT = " + fmt(st.hys) + " V > a zaj p-p értéke (" + fmt(pp) + " V): küszöbönként egyetlen, tiszta váltás.</p>"
            : "<p class='t09-warn'>ΔVT = " + fmt(st.hys) + " V ≤ a zaj p-p értéke (" + fmt(pp) + " V): a Schmitt-trigger is pereghet.</p>") +
        "<p style='color:var(--muted)'>Szemléltető értékek (VCC = 5 V, neminvertáló bemenet). Valódi IC-nél VT+ és VT− nem pontos érték, hanem min./max. határok közötti tartomány.</p>";
      pressed(bP, st.playing);
      bP.textContent = st.playing ? "Szünet ❚❚" : "Lejátszás ▶";
    }
    function loop(ts) {
      raf = 0;
      if (!st.playing) return;
      if (!last) last = ts;
      acc += ts - last; last = ts;
      var adv = Math.floor(acc / 20);
      if (adv > 0) { acc -= adv * 20; st.cur = Math.min(N, st.cur + adv); if (st.cur >= N) st.playing = false; draw(); }
      if (st.playing) raf = requestAnimationFrame(loop);
    }
    function sync() { draw(); if (st.playing && !raf) { last = 0; acc = 0; raf = requestAnimationFrame(loop); } }
    sync();
    return function cleanup() { st.playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; root.innerHTML = ""; };
  }

  /* ================================================================== */
  /* 4. WIDGET: feszültségosztó-kalkulátor                               */
  /* ================================================================== */
  function wDivider(host, ctx) {
    var root = mount(host, ctx), hit = interact(ctx);
    var RV = [0.1, 0.22, 0.47, 1, 1.5, 1.8, 2.2, 3.3, 4.7, 10, 15, 18, 20, 22, 33, 47, 100, 200];
    function rName(k) { return k < 1 ? fmt(k * 1000, 0) + " Ω" : (k % 1 === 0 ? k : fmt(k, 1)) + " kΩ"; }
    var st = { vin: 5, r1: 10, r2: 20, rl: 0, cin: 10 };
    var row = E("div", "t09-row", root);
    var sV = selectBox(row, "Vin (meghajtó H szintje)", [[3.3, "3,3 V"], [5, "5 V"], [9, "9 V"], [12, "12 V"]], st.vin, function (v) { st.vin = +v; hit(); render(); });
    var s1 = selectBox(row, "R1 (soros)", RV.map(function (k) { return [k, rName(k)]; }), st.r1, function (v) { st.r1 = +v; hit(); render(); });
    var s2 = selectBox(row, "R2 (a föld felé)", RV.map(function (k) { return [k, rName(k)]; }), st.r2, function (v) { st.r2 = +v; hit(); render(); });
    var row2 = E("div", "t09-row", root);
    var sL = selectBox(row2, "Terhelés RL (a föld felé)", [[0, "nincs (∞)"], [100, "100 kΩ"], [47, "47 kΩ"], [22, "22 kΩ"], [10, "10 kΩ"], [4.7, "4,7 kΩ"]], st.rl, function (v) { st.rl = +v; hit(); render(); });
    var sC = selectBox(row2, "Bemeneti + vezeték kapacitás", [[5, "5 pF"], [10, "10 pF"], [20, "20 pF"], [50, "50 pF"], [100, "100 pF"]], st.cin, function (v) { st.cin = +v; hit(); render(); });
    var pr = E("div", "t09-row", root);
    [["1k / 2k", 1, 2], ["1,8k / 3,3k", 1.8, 3.3], ["10k / 20k", 10, 20], ["100k / 200k", 100, 200], ["4,7k / 4,7k", 4.7, 4.7]].forEach(function (p) {
      btn(pr, p[0], function () { st.r1 = p[1]; st.r2 = p[2]; st.vin = 5; s1.value = String(p[1]); s2.value = String(p[2]); sV.value = "5"; hit(); render(); });
    });
    var fig = E("div", "", root), out = E("div", "t09-out", root);
    out.setAttribute("aria-live", "polite");
    var VIH = 2.0, VMAX = 3.6;

    function render() {
      var R1 = st.r1 * 1e3, R2 = st.r2 * 1e3, RL = st.rl ? st.rl * 1e3 : Infinity, C = st.cin * 1e-12;
      var R2e = isFinite(RL) ? R2 * RL / (R2 + RL) : R2;
      var k0 = R2 / (R1 + R2), k = R2e / (R1 + R2e);
      var v0 = st.vin * k0, v = st.vin * k, I = st.vin / (R1 + R2e), Rth = R1 * R2e / (R1 + R2e), tau = Rth * C, tr = 2.197 * tau;
      var drop = (v0 - v) / v0;
      // ábra
      var s = "";
      s += box(6, 30, 62, 40) + tx(37, 48, "meghajtó", { a: "middle", s: 10 }) + tx(37, 62, fmt(st.vin, st.vin % 1 ? 1 : 0) + " V", { a: "middle", s: 11, b: true });
      s += ln([68, 50, 120, 50]) + resV(120, 50, 110, "R1 " + rName(st.r1)) + dot(120, 110) + resV(120, 110, 170, "R2 " + rName(st.r2)) + gnd(120, 170);
      s += ln([120, 110, 250, 110], "sig1", 2.5);
      if (st.rl) s += dot(176, 110) + resV(176, 110, 170, "RL") + gnd(176, 170);
      s += dot(222, 110) + ln([222, 110, 222, 136]) + ln([212, 136, 232, 136], "", 2.5) + ln([212, 142, 232, 142], "", 2.5) + ln([222, 142, 222, 170]) + gnd(222, 170) + tx(236, 160, "C", { s: 10 });
      s += poly([250, 96, 250, 124, 274, 110], "muted") + tx(262, 140, "vevő", { a: "middle", s: 10 }) + tx(262, 152, "3,3 V", { a: "middle", s: 10 });
      s += tx(185, 102, "Vout = " + fmt(v) + " V", { a: "middle", s: 12, b: true, c: "sig1" });
      // feszültségsáv
      var bx = 300, YB = function (x) { return 172 - Math.min(x, 6) / 6 * 150; };
      s += rectF(bx, YB(6), 26, YB(0) - YB(6), "surface", 1, "border");
      s += rectF(bx, YB(6), 26, YB(VMAX) - YB(6), "bad", 0.25) + rectF(bx, YB(VMAX), 26, YB(VIH) - YB(VMAX), "good", 0.3) + rectF(bx, YB(VIH), 26, YB(0) - YB(VIH), "warn", 0.15);
      s += tx(bx + 13, YB(6) - 4, "6 V", { a: "middle", s: 9, c: "muted" });
      s += ln([bx - 6, YB(VMAX), bx + 32, YB(VMAX)], "bad", 1.5) + tx(bx + 34, YB(VMAX) + 4, "3,6", { s: 9, c: "bad" });
      s += ln([bx - 6, YB(VIH), bx + 32, YB(VIH)], "sig1", 1.5) + tx(bx + 34, YB(VIH) + 4, "2,0", { s: 9, c: "sig1" });
      s += head(bx, YB(v), 1, 0, "text", 9) + ln([bx - 14, YB(v), bx - 2, YB(v)], "text", 2);
      fig.innerHTML = svgWrap(360, 182, "Feszültségosztós szintillesztő", s, 600);
      // eredmények
      var h = "";
      h += "<p><b>Vout (H)</b> = Vin · R2' / (R1 + R2') = " + fmt(st.vin, st.vin % 1 ? 1 : 0) + " · " + fmt(k, 3) + " = <b>" + fmt(v) + " V</b>" +
        (st.rl ? " (terhelés nélkül " + fmt(v0) + " V; R2' = R2 ∥ RL)" : "") + "</p>";
      h += "<p>L szint: a meghajtó VOL-ja is k-szorosára osztódik, pl. 0,4 V → " + fmt(0.4 * k) + " V (≤ VIL = 0,8 V).</p>";
      h += "<p>Statikus áram H állapotban: I = " + (I >= 1e-3 ? fmt(I * 1e3) + " mA" : fmt(I * 1e6, 0) + " µA") + " (ezt a meghajtónak kell adnia).</p>";
      h += "<p>Thevenin-ellenállás R1 ∥ R2' = " + (Rth >= 1e3 ? fmt(Rth / 1e3) + " kΩ" : fmt(Rth, 0) + " Ω") + ", τ = R·C = " + fmt(tau * 1e9, 1) + " ns, tr(10–90 %) ≈ 2,2·τ = " +
        (tr >= 1e-6 ? fmt(tr * 1e6) + " µs" : fmt(tr * 1e9, 0) + " ns") + " → durva ökölszabály szerint legfeljebb ≈ " + (1 / (10 * tr) >= 1e6 ? fmt(1 / (10 * tr) / 1e6, 1) + " MHz" : fmt(1 / (10 * tr) / 1e3, 0) + " kHz") +
        " jelfrekvencia (f ≈ 1/(10·tr)).</p>";
      var warn = [];
      if (v > VMAX) warn.push("<span class='t09-bad'>Vout > 3,6 V (VDD + 0,3 V): túllépi a 3,3 V-os bemenet megengedett feszültségét!</span>");
      if (v < VIH) warn.push("<span class='t09-bad'>Vout < VIH = 2,0 V: a vevő nem ismeri fel garantáltan a H szintet!</span>");
      else if (v < VIH + 0.4 && v <= VMAX) warn.push("<span class='t09-warn'>Kicsi H-zajtávolság (" + fmt(v - VIH) + " V).</span>");
      if (drop > 0.05) warn.push("<span class='t09-warn'>A terhelés " + fmt(drop * 100, 0) + " %-kal csökkenti a kimenetet – az osztó terhelésérzékeny.</span>");
      if (I > 4e-3) warn.push("<span class='t09-warn'>Nagy statikus áram (> 4 mA): a meghajtó VOH-ja leeshet (pl. 74HC: 4 mA-re specifikált), és nő a fogyasztás.</span>");
      if (tr > 1e-6) warn.push("<span class='t09-warn'>Lassú él (tr > 1 µs): gyors jelekhez (SPI, gyors UART) alkalmatlan.</span>");
      if (!warn.length) warn.push("<span class='t09-good'>Megfelelő: 2,0 V ≤ Vout ≤ 3,6 V, a terhelés hatása és az áram is kicsi.</span>");
      h += "<p>" + warn.join("<br>") + "</p>";
      h += "<p style='color:var(--muted)'>Vevő: 3,3 V-os LVCMOS bemenet (VIH = 2,0 V, max. VDD + 0,3 = 3,6 V). Ideális modell: a vevő bemeneti árama elhanyagolható, a meghajtó kimeneti ellenállását nem számoljuk.</p>";
      out.innerHTML = h;
    }
    render();
    return function cleanup() { root.innerHTML = ""; };
  }

  /* ================================================================== */
  /* 5. WIDGET: kétirányú MOSFET-es szintillesztő (BSS138, AN10441)      */
  /* ================================================================== */
  function wBidir(host, ctx) {
    var root = mount(host, ctx), hit = interact(ctx);
    var SN = {
      idle: { vs: 3.3, vd: 5.0, ch: 0, di: 0, cap: "1. eset – senki sem húz le",
        txt: "VS = 3,3 V (Rp1 húzza fel), VG = 3,3 V → VGS = 0 V < Vth → a FET zárt. A testdióda záróirányú (VD = 5 V > VS). A két oldal el van választva, mindkettő H a saját tápján." },
      lv: { vs: 0, vd: 0, ch: 1, di: 0, cap: "2. eset – az alacsony oldal húz le",
        txt: "VS ≈ 0 V → VGS ≈ 3,3 V > Vth → a csatorna vezet, és a magas oldalt is lehúzza (VD ≈ VS + I·RDS(on)). Mindkét felhúzó árama az alacsony oldali eszközön folyik a föld felé." },
      hv1: { vs: 0.6, vd: 0, ch: 0, di: 1, cap: "3. eset, a) fázis – a magas oldal húz le",
        txt: "VD ≈ 0 V. A testdióda (anód: S, katód: D) nyitóirányba kerül, és a source-ot ≈ 0,6 V-ra húzza le (Rp1 árama a diódán át folyik)." },
      hv2: { vs: 0, vd: 0, ch: 1, di: 0, cap: "3. eset, b) fázis – a csatorna is kinyit",
        txt: "VGS ≈ 3,3 − 0,6 = 2,7 V > Vth → a csatorna bekapcsol, és rövidre zárja a diódát: VS ≈ VD ≈ 0 V. Mindkét oldal L." },
      both: { vs: 0, vd: 0, ch: 1, di: 0, cap: "Mindkét oldal lehúz",
        txt: "Mindkét vonal L; a FET vezet (VGS ≈ 3,3 V)." },
      rel: { vs: 2.0, vd: 2.0, ch: 1, di: 0, cap: "Elengedés – felfutás (pillanatkép)",
        txt: "A felhúzók töltik a vonalak kapacitását. Amíg VS < VG − Vth (≈ 3,3 − 1,3 = 2 V), a FET vezet, és a két oldal együtt emelkedik; utána lezár, és mindkét vonal a saját tápjáig húzódik (3,3 V, ill. 5 V)." }
    };
    var st = { lv: 0, hv: 0, seq: ["idle"], i: 0, playing: !(ctx && ctx.reducedMotion) }, timer = 0;
    var r1 = E("div", "t09-row", root);
    var bL = btn(r1, "", function () { change(st.lv ^ 1, st.hv); });
    var bH = btn(r1, "", function () { change(st.lv, st.hv ^ 1); });
    var r2 = E("div", "t09-row", root);
    var bP = btn(r2, "", function () { st.playing = !st.playing; hit(); schedule(); draw(); });
    var bS = btn(r2, "Következő fázis ▸", function () { if (st.i < st.seq.length - 1) st.i++; hit(); schedule(); draw(); });
    btn(r2, "Alaphelyzet", function () { st.lv = 0; st.hv = 0; st.seq = ["idle"]; st.i = 0; hit(); schedule(); draw(); });
    var fig = E("div", "", root), out = E("div", "t09-out", root);
    out.setAttribute("aria-live", "polite");

    function change(lv, hv) {
      var wasNone = !st.lv && !st.hv, wasBoth = st.lv && st.hv;
      st.lv = lv; st.hv = hv;
      if (!lv && !hv) st.seq = wasNone ? ["idle"] : ["rel", "idle"];
      else if (lv && hv) st.seq = ["both"];
      else if (lv) st.seq = ["lv"];
      else st.seq = (wasBoth ? ["hv2"] : ["hv1", "hv2"]);
      st.i = 0;
      hit(); schedule(); draw();
    }
    function schedule() {
      if (timer) { clearTimeout(timer); timer = 0; }
      if (st.playing && st.i < st.seq.length - 1) timer = setTimeout(function () { timer = 0; st.i++; draw(); schedule(); }, 1600);
    }
    function vc(v) { return v > 1.5 ? "sig1" : "sig2"; }
    function draw() {
      var k = st.seq[st.i], S = SN[k], s = "";
      bL.textContent = "Alacsony oldal (3,3 V): " + (st.lv ? "lehúz" : "elenged"); pressed(bL, !!st.lv);
      bH.textContent = "Magas oldal (5 V): " + (st.hv ? "lehúz" : "elenged"); pressed(bH, !!st.hv);
      bP.textContent = st.playing ? "Automatikus léptetés: be" : "Automatikus léptetés: ki"; pressed(bP, st.playing);
      bS.disabled = st.i >= st.seq.length - 1;
      var cL = vc(S.vs), cH = vc(S.vd);
      // tápok, felhúzók
      s += ln([40, 40, 180, 40], "", 2.5) + tx(42, 32, "VDD1 = 3,3 V", { s: 11, b: true });
      s += ln([240, 40, 344, 40], "", 2.5) + tx(342, 32, "VDD2 = 5 V", { a: "end", s: 11, b: true });
      s += resV(84, 40, 150, "Rp1") + resV(282, 40, 150, "Rp2");
      // vonalak
      s += ln([20, 150, 160, 150], cL, 3) + ln([200, 150, 344, 150], cH, 3) + dot(84, 150) + dot(282, 150);
      s += tx(22, 142, "SDA1 (LV)", { s: 10, c: cL, b: true }) + tx(342, 142, "SDA2 (HV)", { a: "end", s: 10, c: cH, b: true });
      // MOSFET (vízszintes): S = (160,150), D = (200,150), gate felül
      var chc = S.ch ? "good" : "muted";
      s += ln([180, 40, 180, 118]) + ln([156, 118, 204, 118], "", 2.5) + tx(186, 92, "G", { s: 11, b: true });
      s += ln([155, 128, 167, 128], chc, 3.5) + ln([174, 128, 186, 128], chc, 3.5) + ln([193, 128, 205, 128], chc, 3.5);
      s += ln([160, 128, 160, 150], cL, 2) + ln([200, 128, 200, 150], cH, 2) + ln([160, 140, 180, 140, 180, 134]) + head(180, 130, 0, -1, "", 6);
      s += tx(150, 146, "S", { a: "end", s: 11, b: true }) + tx(210, 146, "D", { s: 11, b: true }) + tx(214, 112, "BSS138", { s: 10, c: "muted" });
      // testdióda: anód S, katód D
      var dc = S.di ? "warn" : "muted";
      s += ln([160, 150, 160, 186, 166, 186], dc) + diode(166, 186, 194, 186, dc) + ln([194, 186, 200, 186, 200, 150], dc);
      s += tx(180, 206, "testdióda", { a: "middle", s: 10, c: dc, b: !!S.di });
      // eszközök (kapcsoló a föld felé)
      function sw(x, on) {
        return ln([x, 150, x, 176]) + dot(x, 176) + ln(on ? [x, 176, x, 202] : [x, 176, x + 13, 199], on ? "warn" : "", 2.5) + dot(x, 202) + ln([x, 202, x, 214]) + gnd(x, 214);
      }
      s += sw(40, st.lv) + sw(326, st.hv);
      s += tx(52, 196, "LV eszköz", { s: 10, c: "muted" }) + tx(314, 196, "HV eszköz", { a: "end", s: 10, c: "muted" });
      // áramutak
      if (k === "lv" || k === "both") s += ln([288, 44, 288, 156, 206, 156], "warn", 2.5, "t09-flow") + ln([90, 44, 90, 156, 46, 156, 46, 210], "warn", 2.5, "t09-flow") +
        ln([200, 133, 160, 133], "warn", 2.5, "t09-flow") + ln([154, 156, 46, 156], "warn", 2.5, "t09-flow");
      if (k === "hv1") s += ln([90, 44, 90, 156, 154, 156, 154, 192, 206, 192, 206, 156, 320, 156, 320, 210], "warn", 2.5, "t09-flow") + ln([288, 44, 288, 156, 320, 156], "warn", 2.5, "t09-flow");
      if (k === "hv2") s += ln([90, 44, 90, 156, 160, 156], "warn", 2.5, "t09-flow") + ln([160, 133, 200, 133], "warn", 2.5, "t09-flow") + ln([206, 156, 320, 156, 320, 210], "warn", 2.5, "t09-flow") + ln([288, 44, 288, 156, 320, 156], "warn", 2.5, "t09-flow");
      if (k === "rel") s += ln([90, 44, 90, 144], "warn", 2, "t09-flow") + ln([288, 44, 288, 144], "warn", 2, "t09-flow");
      // feszültség-feliratok
      s += tx(100, 172, "VS = " + (S.vs ? (k === "rel" ? "≈ " : "") + fmt(S.vs, 1) : "≈ 0") + " V", { s: 11, b: true, c: cL });
      s += tx(268, 172, "VD = " + (S.vd ? (k === "rel" ? "≈ " : "") + fmt(S.vd, 1) : "≈ 0") + " V", { a: "end", s: 11, b: true, c: cH });
      fig.innerHTML = svgWrap(360, 230, "Kétirányú MOSFET-es szintillesztő", s, 620);
      var vgs = 3.3 - S.vs;
      out.innerHTML = "<p><b>" + S.cap + "</b> <span style='color:var(--muted)'>(" + (st.i + 1) + "/" + st.seq.length + ". fázis)</span></p>" +
        "<p>VG = 3,3 V · VS = " + fmt(S.vs, 1) + " V · VD = " + fmt(S.vd, 1) + " V · VGS = " + fmt(vgs, 1) + " V → csatorna: " +
        (S.ch ? "<span class='t09-good'>vezet</span>" : "<span style='color:var(--muted)'>zárt</span>") + " · testdióda: " +
        (S.di ? "<span class='t09-warn'>nyitóirányban vezet</span>" : "nem vezet") + "</p><p>" + S.txt + "</p>" +
        "<p style='color:var(--muted)'>Szemléltető értékek: ideális lehúzás (0 V), diódanyitás ≈ 0,6 V, BSS138 Vth ≈ 1,3 V (tipikus; a gyártói tartomány: 0,8–1,5 V).</p>";
    }
    draw();
    return function cleanup() { st.playing = false; if (timer) clearTimeout(timer); timer = 0; root.innerHTML = ""; };
  }

  /* ------------------------------------------------------------------ */
  /* Statikus ábrák                                                      */
  /* ------------------------------------------------------------------ */
  var FIG_TTL = (function () {
    var s = "";
    s += ln([60, 20, 260, 20], "", 2.5) + tx(30, 24, "VCC", { s: 11, b: true });
    s += resV(110, 20, 90, "1,6 kΩ") + ln([110, 90, 190, 90]) + dot(110, 90);
    s += npn(140, 120) + ln([110, 90, 140, 90]);
    s += tx(148, 134, "Q2", { s: 11, b: true }) + tx(84, 112, "Q1-től", { a: "end", s: 10, c: "muted" }) + ln([86, 120, 110, 120]);
    s += ln([140, 150, 140, 180, 170, 180, 170, 210, 190, 210]) + dot(140, 180) + resV(140, 180, 262, "1 kΩ") + gnd(140, 262);
    s += npn(220, 90) + tx(250, 94, "Q3", { s: 11, b: true });
    s += resV(220, 20, 60, "130 Ω");
    s += diode(220, 120, 220, 152) + tx(232, 140, "D", { s: 11, b: true });
    s += ln([220, 152, 220, 160]) + dot(220, 160) + ln([220, 160, 300, 160]) + tx(304, 164, "Y", { s: 12, b: true });
    s += npn(220, 210) + ln([220, 180, 220, 160]) + tx(250, 214, "Q4", { s: 11, b: true }) + ln([220, 240, 220, 262]) + gnd(220, 262);
    return svgWrap(330, 275, "TTL totem-pole kimeneti fokozat", s, 420);
  })();

  var FIG_BUS = (function () {
    var s = "";
    s += ln([20, 40, 344, 40], "sig1", 3) + tx(22, 30, "közös adatbusz (1 bit)", { s: 11, b: true, c: "sig1" });
    [[80, 1], [170, 0], [260, 0]].forEach(function (d, i) {
      var cx = d[0], c = d[1] ? "good" : "muted";
      s += ln([cx, 88, cx, 40], d[1] ? "sig1" : "muted", 2, "", d[1] ? "" : "4 4") + dot(cx, 40);
      s += poly([cx - 18, 120, cx + 18, 120, cx, 88], "surface") + ln([cx - 18, 120, cx + 18, 120, cx, 88, cx - 18, 120], c, 2);
      s += ln([cx, 120, cx, 140]) + tx(cx, 154, "D" + (i + 1), { a: "middle", s: 11 });
      s += ln([cx - 36, 104, cx - 15.5, 104]) + '<circle cx="' + (cx - 12.5) + '" cy="104" r="3" style="fill:var(--surface);stroke:currentColor;stroke-width:1.5"/>';
      s += tx(cx - 38, 100, "/OE" + (i + 1), { a: "end", s: 10 }) + tx(cx - 38, 116, d[1] ? "= L" : "= H", { a: "end", s: 10, c: c, b: true });
      s += tx(cx + 8, 76, d[1] ? "aktív" : "Hi-Z", { s: 10, c: c, b: true });
    });
    s += ln([320, 40, 320, 70]) + dot(320, 40) + poly([302, 70, 338, 70, 320, 100], "surface") + ln([302, 70, 338, 70, 320, 100, 302, 70], "", 2) + ln([320, 100, 320, 120]) + tx(320, 134, "vevő", { a: "middle", s: 10 });
    return svgWrap(360, 165, "Tri-state meghajtók közös buszon", s, 520);
  })();

  var FIG_WAND = (function () {
    var s = "";
    s += rail(60, 18, "Vpu") + resV(60, 18, 80, "Rp") + ln([60, 80, 344, 80], "sig1", 3) + dot(60, 80);
    s += tx(342, 72, "Y = Y1 · Y2 · Y3", { a: "end", s: 11, b: true, c: "sig1" });
    [130, 210, 290].forEach(function (cx, i) {
      s += ln([cx, 95, cx, 80]) + dot(cx, 80) + mos(cx, 125, "", false) + ln([cx, 155, cx, 162]) + gnd(cx, 162);
      s += tx(cx - 32, 121, (i + 1) + ". kimenet", { a: "end", s: 10 });
    });
    return svgWrap(360, 180, "Open-drain kimenetek wired-AND kapcsolásban", s, 520);
  })();

  var FIG_EDGE = (function () {
    var s = "", y0 = 130, y1 = 30;
    s += rectF(20, 70, 330, 35, "warn", 0.18) + tx(346, 92, "tiltott tartomány", { a: "end", s: 10, c: "warn", b: true });
    s += ln([20, 105, 350, 105], "sig2", 1, "", "4 3") + tx(22, 102, "VIL", { s: 10, c: "sig2" });
    s += ln([20, 70, 350, 70], "sig1", 1, "", "4 3") + tx(22, 67, "VIH", { s: 10, c: "sig1" });
    s += ln([20, 120, 350, 120], "muted", 1, "", "1 3") + ln([20, 40, 350, 40], "muted", 1, "", "1 3");
    s += tx(350, 118, "10 %", { a: "end", s: 9, c: "muted" }) + tx(350, 38, "90 %", { a: "end", s: 9, c: "muted" });
    s += ln([40, y0, 80, y0, 130, y1, 220, y1, 260, y0, 340, y0], "", 2.5);
    s += ln([85, 120, 85, 146], "muted", 1) + ln([125, 40, 125, 146], "muted", 1) + ln([85, 142, 125, 142], "accent", 2) + tx(105, 156, "tr", { a: "middle", s: 11, b: true, c: "accent" });
    s += ln([224, 40, 224, 146], "muted", 1) + ln([256, 120, 256, 146], "muted", 1) + ln([224, 142, 256, 142], "accent", 2) + tx(240, 156, "tf", { a: "middle", s: 11, b: true, c: "accent" });
    return svgWrap(360, 162, "Felfutási és lefutási idő", s, 520);
  })();

  var FIG_LOOP = (function () {
    var s = "";
    s += ln([40, 150, 290, 150], "muted", 1.5) + ln([40, 150, 40, 20], "muted", 1.5) + head(290, 150, 1, 0, "muted", 7) + head(40, 18, 0, -1, "muted", 7);
    s += tx(288, 166, "Vbe", { a: "end", s: 11 }) + tx(46, 22, "Vki", { s: 11 });
    s += tx(36, 44, "H", { a: "end", s: 10 }) + tx(36, 144, "L", { a: "end", s: 10 });
    s += ln([40, 140, 190, 140], "sig2", 2.5) + head(120, 140, 1, 0, "sig2", 8);
    s += ln([190, 140, 190, 40], "sig2", 2.5) + head(190, 88, 0, -1, "sig2", 8);
    s += ln([280, 40, 130, 40], "sig1", 2.5) + head(220, 40, -1, 0, "sig1", 8);
    s += ln([130, 40, 130, 140], "sig1", 2.5) + head(130, 96, 0, 1, "sig1", 8);
    s += tx(130, 164, "VT−", { a: "middle", s: 11, b: true }) + tx(190, 164, "VT+", { a: "middle", s: 11, b: true });
    s += ln([130, 64, 190, 64], "accent", 1.5) + head(130, 64, -1, 0, "accent", 6) + head(190, 64, 1, 0, "accent", 6) + tx(160, 60, "ΔVT", { a: "middle", s: 11, b: true, c: "accent" });
    return svgWrap(300, 172, "Schmitt-trigger transzfer karakterisztika", s, 420);
  })();

  var FIG_NPN = (function () {
    var s = "";
    s += tx(4, 104, "BE", { s: 11, b: true }) + tx(4, 118, "(3,3 V)", { s: 10 }) + ln([40, 110, 48, 110]) + resH(48, 108, 110, "Rb = 10 kΩ") + ln([108, 110, 150, 110]) + dot(124, 110);
    s += resV(124, 110, 166, "100 kΩ") + gnd(124, 166);
    s += rail(180, 14, "+5 V") + resV(180, 14, 80, "Rc = 10 kΩ") + npn(180, 110) + ln([180, 140, 180, 160]) + gnd(180, 160);
    s += dot(180, 80) + ln([180, 80, 280, 80], "sig1", 2.5) + tx(284, 76, "KI = NOT(BE)", { s: 11, b: true }) + tx(284, 92, "0 / 5 V", { s: 10 });
    return svgWrap(360, 180, "NPN tranzisztoros szintillesztő", s, 520);
  })();

  var FIG_NMOS = (function () {
    var s = "";
    s += tx(4, 104, "BE", { s: 11, b: true }) + tx(4, 118, "(3,3 V)", { s: 10 }) + ln([40, 110, 150, 110]) + dot(110, 110);
    s += resV(110, 110, 166, "100 kΩ") + gnd(110, 166);
    s += rail(180, 14, "+5 V") + resV(180, 14, 80, "Rd = 10 kΩ") + mos(180, 110, "", false) + ln([180, 140, 180, 160]) + gnd(180, 160);
    s += tx(196, 128, "pl. BSS138", { s: 10, c: "muted" });
    s += dot(180, 80) + ln([180, 80, 280, 80], "sig1", 2.5) + tx(284, 76, "KI = NOT(BE)", { s: 11, b: true }) + tx(284, 92, "0 / 5 V", { s: 10 });
    return svgWrap(360, 180, "N-MOSFET-es szintillesztő", s, 520);
  })();

  var FIG_ZENER = (function () {
    var s = "";
    s += tx(4, 54, "BE", { s: 11, b: true }) + tx(4, 68, "(5…12 V)", { s: 10 }) + ln([52, 60, 60, 60]) + resH(60, 140, 60, "Rs") + ln([140, 60, 300, 60], "sig1", 2.5) + dot(170, 60);
    s += diode(170, 130, 170, 60, "", true) + gnd(170, 130) + tx(184, 100, "Zener, VZ = 3,3 V", { s: 10 });
    s += poly([300, 46, 300, 74, 324, 60], "muted") + tx(312, 92, "3,3 V-os", { a: "middle", s: 10 }) + tx(312, 104, "bemenet", { a: "middle", s: 10 });
    s += ln([80, 80, 150, 80], "warn", 1.5) + head(156, 80, 1, 0, "warn", 6) + tx(84, 96, "IZ = (Vin − VZ)/Rs", { s: 10, c: "warn" });
    return svgWrap(360, 145, "Zener-diódás szintkorlátozás", s, 520);
  })();

  function gateBox(x, y, w, h, label, oy) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" style="fill:var(--surface);stroke:currentColor;stroke-width:2"/>' +
      tx(x + w / 2, y + h / 2 + 5, label, { a: "middle", s: 13, b: true }) +
      '<circle cx="' + (x + w + 3.5) + '" cy="' + oy + '" r="3.5" style="fill:var(--surface);stroke:currentColor;stroke-width:1.5"/>';
  }

  var FIG_PPOD = (function () {
    var s = "";
    // bal: CMOS push-pull
    s += rail(150, 24, "VDD") + ln([150, 24, 150, 40]) + mos(150, 70, "", true) + ln([150, 100, 150, 130]) + mos(150, 160, "", false) +
      ln([150, 190, 150, 198]) + gnd(150, 198);
    s += ln([120, 70, 90, 70, 90, 160, 120, 160]) + dot(90, 115) + ln([40, 115, 90, 115]) + tx(34, 119, "A", { a: "end", s: 12, b: true });
    s += dot(150, 115) + ln([150, 115, 230, 115], "sig1", 2.5) + tx(236, 119, "Y", { s: 12, b: true });
    s += tx(166, 60, "P-MOS", { s: 10 }) + tx(166, 174, "N-MOS", { s: 10 });
    s += tx(140, 226, "CMOS push-pull", { a: "middle", s: 11, b: true });
    s += ln([270, 10, 270, 220], "border", 1.5, "", "4 4");
    // jobb: open-drain
    s += rail(400, 24, "VDD") + resV(400, 24, 115, "Rp") + tx(410, 88, "(külső)", { s: 10, c: "muted" });
    s += dot(400, 115) + ln([400, 115, 400, 130]) + mos(400, 160, "", false) + ln([400, 190, 400, 198]) + gnd(400, 198);
    s += ln([300, 160, 370, 160]) + tx(294, 164, "A", { a: "end", s: 12, b: true });
    s += ln([400, 115, 480, 115], "sig1", 2.5) + tx(486, 119, "Y", { s: 12, b: true }) + tx(416, 174, "N-MOS", { s: 10 });
    s += tx(400, 226, "Open-drain", { a: "middle", s: 11, b: true });
    return svgWrap(520, 234, "CMOS push-pull és open-drain kimenet", s, 540);
  })();

  var FIG_TRI = (function () {
    var s = "";
    // bemenetek és engedélyező logika
    s += tx(16, 59, "A", { a: "end", s: 12, b: true }) + ln([20, 55, 110, 55]) + dot(40, 55) + ln([40, 55, 40, 165, 110, 165]);
    s += tx(16, 239, "EN", { a: "end", s: 12, b: true }) + ln([20, 235, 66, 235, 66, 85, 110, 85]) + dot(66, 195) + ln([66, 195, 74, 195]);
    s += gateBox(74, 183, 24, 24, "1", 195) + ln([101.5 + 3.5, 195, 110, 195]) + tx(86, 224, "/EN", { a: "middle", s: 10, c: "muted" });
    s += gateBox(110, 35, 50, 70, "&", 70) + gateBox(110, 145, 50, 70, "≥1", 180);
    s += tx(135, 28, "NAND", { a: "middle", s: 10, c: "muted" }) + tx(135, 228, "NOR", { a: "middle", s: 10, c: "muted" });
    s += ln([167, 70, 215, 70]) + ln([167, 180, 215, 180]);
    // kimeneti fokozat
    s += rail(245, 22, "VDD") + ln([245, 22, 245, 40]) + mos(245, 70, "", true) + ln([245, 100, 245, 150]) + mos(245, 180, "", false) +
      ln([245, 210, 245, 218]) + gnd(245, 218);
    s += dot(245, 125) + ln([245, 125, 305, 125], "sig1", 2.5) + tx(311, 129, "Y", { s: 12, b: true });
    s += tx(258, 52, "P-MOS", { s: 10 }) + tx(258, 202, "N-MOS", { s: 10 });
    // igazságtábla
    var cx = [368, 396, 436, 478, 520];
    ["EN", "A", "P-MOS", "N-MOS", "Y"].forEach(function (h, i) { s += tx(cx[i], 56, h, { a: "middle", s: 10, b: true }); });
    s += ln([350, 63, 536, 63], "border", 1.5) + ln([502, 42, 502, 160], "border", 1.5);
    [["0", "0", "zárt", "zárt", "Z"], ["0", "1", "zárt", "zárt", "Z"], ["1", "0", "zárt", "vezet", "0"], ["1", "1", "vezet", "zárt", "1"]].forEach(function (r, j) {
      var y = 84 + j * 24;
      r.forEach(function (v, i) {
        var c = i === 4 ? (v === "Z" ? "warn" : v === "1" ? "sig1" : "sig2") : (v === "vezet" ? "good" : "");
        s += tx(cx[i], y, v, { a: "middle", s: i === 4 ? 12 : 10, b: i === 4, c: c });
      });
    });
    return svgWrap(540, 246, "Tri-state kimeneti fokozat engedélyező logikával és igazságtáblával", s, 540);
  })();

  /* ------------------------------------------------------------------ */
  /* A modul                                                             */
  /* ------------------------------------------------------------------ */
  (window.STUDY_TOPICS = window.STUDY_TOPICS || {})["09"] = {
    id: "09",
    sections: [
      {
        id: "kimeneti-fokozatok",
        title: "A kimeneti fokozat feladata és a négy alaptípus",
        html:
          "<p>Egy logikai kapu vagy mikrovezérlő-láb (GPIO) <strong>kimeneti fokozata</strong> (output stage) a belső logikai értéket feszültségszintté alakítja, és közben áramot szolgáltat a terhelésnek (a meghajtott bemeneteknek, a vezeték kapacitásának, esetleg LED-nek). H (magas) szintnél a kimenet a táp felől <strong>áramot ad</strong> a terhelésbe: ez a forrásáram (source current, IOH). L (alacsony) szintnél a terhelés felől <strong>áramot nyel</strong> a föld felé: ez a nyelőáram (sink current, IOL). A megállapodás szerint a lábba befolyó áram pozitív, ezért IOH negatív előjellel szerepel.</p>" +
          "<p>A garantált kimeneti szintek mindig egy megadott terhelőáramra vonatkoznak: nagyobb áramnál a kimeneti tranzisztorokon nagyobb a feszültségesés, VOH csökken, VOL nő. Hogy egy kimenet hány bemenetet hajthat meg, azt a terhelhetőség (fan-out) adja meg: IOL ≥ n·|IIL| és |IOH| ≥ n·IIH.</p>" +
          "<p>A kimeneti fokozat felépítése szerint négy alaptípus van:</p>" +
          "<table><thead><tr><th>Típus</th><th>H és L szint előállítása</th><th>Közös vonalra köthető?</th></tr></thead><tbody>" +
          "<tr><td>Totem-pole / push-pull (ellenütemű)</td><td>H: felső tranzisztor, L: alsó tranzisztor (mindkettő aktív)</td><td>nem: ütközéskor rövidzár</td></tr>" +
          "<tr><td>Tri-state (háromállapotú)</td><td>mint a push-pull, plusz Hi-Z, ha az OE tiltja</td><td>igen, ha egyszerre csak egy engedélyezett</td></tr>" +
          "<tr><td>Open-collector (OC, nyitott kollektoros)</td><td>L: az NPN tranzisztor kollektora húz le, VOL ≈ UCE(sat); H: külső felhúzó ellenállás</td><td>igen: huzalozott ÉS (wired-AND)</td></tr>" +
          "<tr><td>Open-drain (OD, nyitott drain-es)</td><td>L: az N-MOSFET drainje húz le, VOL ≈ IOL·RDS(on); H: külső felhúzó ellenállás</td><td>igen: huzalozott ÉS (wired-AND)</td></tr>" +
          "</tbody></table>" +
          "<p><em>Szóhasználat:</em> a „push-pull” (ellenütemű) az általános fogalom: olyan fokozat, amely a H és az L szintet is aktívan hajtja. Ennek egyik megvalósítása a TTL „totem-pole” kimenet (két, egymás fölé kötött NPN tranzisztor), a másik a komplementer CMOS fokozat (fent P-MOS, lent N-MOS). Ezért sok jegyzet a két szót szinonimaként használja.</p>" +
          "<p>Példák: totem-pole a 7400 és a 74HC00 kimenete, tri-state a 74HC125/74HC244/74HC245 kimenete, open-collector a 7406/7407, open-drain a 74HC03 és a 74LVC1G07 kimenete; mikrovezérlőkön a GPIO általában push-pull és open-drain módba is állítható.</p>" +
          "<p>Az alábbi felfedezőben válts a típusok között, kapcsold a bemenetet és az engedélyezést, és figyeld, melyik tranzisztor vezet (zöld), merre folyik az áram (mozgó szaggatott vonal), és mi lesz a kimenet: H, L vagy Hi-Z. A rajz egyszerűsített: CMOS (OC-nél bipoláris) kimeneti fokozat neminvertáló pufferként.</p>",
        widget: wOutputStage,
        keyPoints: [
          "H szintnél a kimenet forrásáramot ad (IOH, negatív előjellel), L szintnél nyelőáramot vesz fel (IOL); VOH/VOL mindig adott áramra garantált.",
          "Totem-pole: két aktív tranzisztor; tri-state: ugyanez + Hi-Z állapot; OC/OD: csak lehúz, a H szintet külső felhúzó adja.",
          "Közös vonalra csak tri-state (egyszerre egy engedélyezve) vagy OC/OD (wired-AND) kimenet köthető."
        ]
      },
      {
        id: "totem-pole",
        title: "Totem-pole (push-pull) kimenet: TTL és CMOS",
        html:
          "<p>A totem-pole (push-pull, ellenütemű) kimenetben két aktív kapcsolóelem van egymás fölött: a felső a kimenetet a tápra (VCC/VDD), az alsó a földre kapcsolja. Stacionárius állapotban mindig pontosan az egyik vezet, ezért a kimenet <strong>mindkét szinten kis impedanciájú</strong>, és a terhelő kapacitást mindkét irányban aktívan, gyorsan tölti, illetve süti ki.</p>" +
          "<h4>TTL megvalósítás (7400 kimeneti fokozata)</h4>" +
          "<figure>" + FIG_TTL + "<figcaption>A standard TTL (pl. 7400) totem-pole kimeneti fokozata egyszerűsítve: Q2 fázisfordító, Q3 felső, Q4 alsó tranzisztor, D dióda, 130 Ω áramkorlátozó ellenállás (a multiemitteres bemeneti Q1 nincs rajzolva).</figcaption></figure>" +
          "<p>Ha Q2 (fázisfordító, phase splitter) zárt, Q3 bázisa az 1,6 kΩ-on át magasra kerül: Q3 vezet, Q4 zárt → H kimenet. Ekkor VOH ≈ VCC − UBE(Q3) − UD, terheletlenül tipikusan kb. 3,4–3,6 V: a TTL H szintje tehát nem éri el a tápfeszültséget. Ha Q2 telítésben van, az emitterárama nyitja Q4-et → L kimenet, VOL ≈ UCE(sat) ≈ 0,2 V. Ilyenkor Q3 bázisa csak ≈ UCE(sat)(Q2) + UBE(Q4) ≈ 0,9 V-on van, Q3 + D nyitásához viszont ≈ 0,2 + 0,7 + 0,7 ≈ 1,6 V kellene: <strong>a D dióda biztosítja, hogy L állapotban Q3 zárva maradjon</strong>. A 130 Ω a rövid átkapcsolási idő alatt (amikor mindkét tranzisztor vezet) és rövidzárlatkor folyó áramot korlátozza. A TTL kimenet erősen aszimmetrikus: a 7400-nál IOL = 16 mA, IOH = −0,4 mA.</p>" +
          "<h4>CMOS megvalósítás</h4>" +
          "<p>CMOS-ban a felső elem P-csatornás, az alsó N-csatornás MOSFET: ez maga a CMOS inverter. H kimenetnél a PMOS vezet (gate-je L), L-nél az NMOS (gate-je H). Kis terhelésnél a kimenet gyakorlatilag a tápsínekig kitér (rail-to-rail): 74HC-nél VCC = 4,5 V-on, |IO| = 20 µA-nél VOH ≥ 4,4 V és VOL ≤ 0,1 V. Statikusan csak szivárgási áram folyik; a fogyasztás nagy része dinamikus, közelítőleg P ≈ C·VDD²·f (a kapacitások töltése-kisütése), plusz a keresztvezetési áram.</p>" +
          "<figure>" + FIG_PPOD + "<figcaption>Kapcsolási vázlat. Bal: CMOS push-pull (ellenütemű) kimenet: a P-MOS a VDD-re, az N-MOS a földre kapcsol, közös gate-jüket az A jel hajtja (ez egy CMOS inverter, Y = NOT A). Jobb: open-drain kimenet: csak az N-MOS marad, a H szintet a külső Rp felhúzó ellenállás adja a VDD-ről. A = H esetén mindkét kimenet L, A = L esetén a push-pull kimenetet a P-MOS, az open-drain kimenetet Rp húzza H-ra.</figcaption></figure>" +
          "<h4>Következmények</h4>" +
          "<ul>" +
          "<li><strong>Keresztvezetés</strong> (shoot-through, cross-conduction): átkapcsoláskor rövid ideig mindkét tranzisztor részben vezet → áramtüske a tápvezetéken. Ezért kell minden IC tápja mellé hidegítő (decoupling) kondenzátor, tipikusan 100 nF.</li>" +
          "<li><strong>Két totem-pole kimenetet nem szabad összekötni</strong>: ha az egyik H-t, a másik L-t hajt, a tápból az egyik felső és a másik alsó tranzisztoron át kis ellenállású út alakul ki a föld felé. Nagy áram, határozatlan szint, melegedés, akár károsodás (buszütközés).</li>" +
          "<li>A mikrovezérlők GPIO-lábai általában push-pull és open-drain kimeneti módba is konfigurálhatók (pl. STM32 HAL: GPIO_MODE_OUTPUT_PP, illetve GPIO_MODE_OUTPUT_OD).</li>" +
          "</ul>",
        keyPoints: [
          "Totem-pole: stacionárius állapotban pontosan egy tranzisztor vezet, mindkét szint aktív és kis impedanciájú.",
          "TTL: Q3–D–Q4 + 130 Ω; VOH ≈ 3,4 V (nem rail-to-rail); a D dióda tartja zárva Q3-at L állapotban.",
          "CMOS: PMOS fent, NMOS lent, rail-to-rail kimenet, főleg dinamikus fogyasztás (≈ C·V²·f).",
          "Push-pull kimeneteket összekötni tilos (buszütközés); átkapcsoláskor keresztáram → hidegítő kondenzátor."
        ]
      },
      {
        id: "tri-state",
        title: "Tri-state kimenet és buszmegosztás",
        html:
          "<p>A tri-state (háromállapotú) kimenet egy push-pull fokozat, amelyet egy engedélyező bemenet (output enable, OE) vezérel. Engedélyezve úgy viselkedik, mint egy totem-pole kimenet (H vagy L), tiltva viszont <strong>mindkét kimeneti tranzisztor zárt</strong>. Ez a harmadik, nagyimpedanciás állapot (high impedance, Hi-Z): a kimenet gyakorlatilag le van választva a vonalról, csak kis szivárgási áram (IOZ, µA nagyságrend) folyik. Az engedélyező bemenet gyakran aktív alacsony (/OE): a 74HC125 egy pufferének kimenete /OE = H esetén Hi-Z.</p>" +
          "<table><thead><tr><th>/OE</th><th>A</th><th>Y</th></tr></thead><tbody>" +
          "<tr><td>L</td><td>L</td><td>L</td></tr><tr><td>L</td><td>H</td><td>H</td></tr><tr><td>H</td><td>X (közömbös)</td><td>Z (Hi-Z)</td></tr>" +
          "</tbody></table>" +
          "<figure>" + FIG_TRI + "<figcaption>Kapcsolási vázlat: tri-state kimeneti fokozat engedélyező logikával. A P-MOS gate-jét NAND(A, EN), az N-MOS gate-jét NOR(A, /EN) hajtja. EN = 1 esetén Y = A; EN = 0 esetén a NAND kimenete H (a P-MOS zárt), a NOR kimenete L (az N-MOS zárt), így a kimenet Hi-Z (Z).</figcaption></figure>" +
          "<figure>" + FIG_BUS + "<figcaption>Három tri-state meghajtó egy buszvonalon: egyszerre csak egy lehet engedélyezve (itt az 1.), a többi Hi-Z.</figcaption></figure>" +
          "<h4>Buszmegosztás (bus sharing)</h4>" +
          "<ul>" +
          "<li>Több tri-state kimenet köthető ugyanarra a vonalra (buszra), de <strong>egyszerre legfeljebb egy</strong> lehet engedélyezve. Ezt a címdekóder, a buszvezérlő vagy a protokoll biztosítja.</li>" +
          "<li>Két engedélyezett meghajtó ellentétes szinttel <strong>buszütközést</strong> (bus contention) okoz, mint az összekötött push-pull kimenetek. Váltáskor ezért előbb az előző meghajtót kell letiltani (letiltási idő: tPHZ/tPLZ), és csak utána szabad engedélyezni a következőt (engedélyezési idő: tPZH/tPZL). Ez a holtidő (turnaround).</li>" +
          "<li>Ha egyik meghajtó sem aktív, a busz <strong>lebeg</strong>, a CMOS bemenetek a tiltott tartományba sodródhatnak. Megoldás: felhúzó/lehúzó ellenállás vagy bus-hold (bus keeper) áramkör, amely gyenge visszacsatolással megtartja az utolsó szintet (pl. 74LVCH sorozat).</li>" +
          "<li>Kétirányú busz: a 74HC245 busz adó-vevő a DIR bemenettel választja ki az irányt, a /OE-vel pedig mindkét oldalát Hi-Z-be teszi.</li>" +
          "<li>IoT-példa: SPI-nál a (szabványosan viselkedő) slave a MISO vonalat csak kiválasztva (CS aktív) hajtja, egyébként Hi-Z, így több slave osztozhat egy MISO vonalon. A bemenetnek konfigurált GPIO-láb is gyakorlatilag Hi-Z.</li>" +
          "</ul>" +
          "<p>Próbáld ki a fenti felfedezőben a <em>Tri-state</em> módot: tiltsd le az OE-t, majd kapcsold be a 2. meghajtót; utána engedélyezd mindkettőt ellentétes szinttel.</p>",
        keyPoints: [
          "Hi-Z: mindkét kimeneti tranzisztor zárt, a kimenet le van választva (csak IOZ szivárgás).",
          "Közös buszon egyszerre legfeljebb egy engedélyezett meghajtó; váltáskor előbb tiltás, aztán engedélyezés.",
          "Meghajtatlan busz lebeg → felhúzó/lehúzó vagy bus-hold kell."
        ]
      },
      {
        id: "open-collector-drain",
        title: "Open-collector és open-drain: felhúzó, wired-AND, eltérő tápra húzás",
        html:
          "<p>Az <strong>open-collector</strong> (OC, nyitott kollektoros) kimenetben egyetlen NPN tranzisztor van, amelynek kollektora közvetlenül a kimeneti láb. Az <strong>open-drain</strong> (OD, nyitott drain-es) ugyanez N-csatornás MOSFET-tel, ott a drain a kimenet. A tranzisztor csak <strong>lehúzni</strong> tud: bekapcsolva L szintet ad (áramot nyel), kikapcsolva „elengedi” a vonalat (Hi-Z). A H szintet egy <strong>külső felhúzó ellenállás</strong> (pull-up, Rp) állítja elő a Vpu feszültségre, vagy a mikrovezérlő gyenge belső felhúzója (tipikusan néhányszor 10 kΩ).</p>" +
          "<figure>" + FIG_WAND + "<figcaption>Három open-drain kimenet egy felhúzott vonalon. Yi az i-edik kapu logikai kimenete (H = a tranzisztor zárt, elenged). A vonal csak akkor H, ha mindhárom elenged: wired-AND.</figcaption></figure>" +
          "<h4>Wired-AND és wired-OR</h4>" +
          "<p>Ha több OC/OD kimenet hajtja ugyanazt a felhúzott vonalat, a vonal csak akkor H, ha <em>mindegyik</em> kimenet elenged: pozitív logikában Y = Y1·Y2·Y3: ez a huzalozott ÉS (wired-AND). Aktív alacsony jelekre nézve ugyanez VAGY-kapcsolat (wired-OR): ha <em>bármelyik</em> eszköz lehúzza a /INT vonalat, a megszakításkérés aktív. A lehúzással szemben csak az ellenállás „dolgozik”, ezért nincs buszütközés. Alkalmazások: I²C SDA és SCL (az arbitráció és a clock stretching a wired-AND-re épül), közös megszakítás- és reset-vonalak, 1-Wire, SMBus ALERT.</p>" +
          "<h4>Eltérő tápfeszültségre húzás</h4>" +
          "<p>Vpu-nak nem kell megegyeznie az IC saját tápjával: a H szint Vpu lesz. Így egy OD/OC kimenet <strong>szintillesztést</strong> végezhet (pl. 3,3 V-os IC → 5 V-os logika, vagy 5 V-os IC → 3,3 V-os logika), illetve nagyobb feszültségű terhelést kapcsolhat (relé, LED-sor). A korlát a kimeneti tranzisztor feszültségtűrése: a 7406/7407 kimenete 30 V-ig húzható (IOL legfeljebb 40 mA), az SN74LVC1G07 open-drain kimenete 5,5 V-ig, a saját tápjától függetlenül. Sok CMOS kimeneten azonban védődióda van a VCC felé: ilyenkor VCC fölé húzni tilos. VCC fölé csak az erre kifejezetten alkalmas („valódi” open-drain vagy 5 V-tűrő, pl. STM32-n FT jelölésű) láb húzható.</p>" +
          "<h4>A felhúzó ellenállás méretezése</h4>" +
          "<ul>" +
          "<li><strong>Alsó korlát</strong> (a lehúzó tranzisztor áramkorlátja): Rp,min = (Vpu − VOL,max) / IOL. Pl. I²C-nél Vpu = 3,3 V, VOL,max = 0,4 V, IOL = 3 mA → Rp,min ≈ 967 Ω.</li>" +
          "<li><strong>Felső korlát</strong> (a felfutó él sebessége): a felfutás passzív RC-töltés. 30 %→70 % között tr = 0,8473·Rp·Cb (az I²C definíciója), 10 %→90 % között ≈ 2,2·Rp·C. I²C Standard-mode-ban (tr ≤ 1000 ns) Cb = 200 pF mellett Rp,max ≈ 5,9 kΩ; Fast-mode-ban (tr ≤ 300 ns) ugyanekkora Cb-nél ≈ 1,77 kΩ.</li>" +
          "<li>Nagyon nagy Rp-nél a szivárgási és bemeneti áramok által okozott feszültségesés (n·Ileak·Rp) is lerontja a H szintet.</li>" +
          "</ul>" +
          "<p>Hátrányok: lassú, a felhúzótól függő felfutó él, miközben a lefutó él aktív és gyors (aszimmetrikus élek); L állapotban folyamatos áram (Vpu/Rp) → fogyasztás. A felfedezőben próbáld ki: kapcsold ki a felhúzót, kapcsold be a 2. eszközt, és váltsd a Vpu értékét.</p>",
        keyPoints: [
          "OC/OD: csak lehúz; H szint = külső felhúzó (Rp) Vpu-ra, a felfutó él passzív (Rp·C).",
          "Közös vonalon wired-AND (aktív alacsony jelekre wired-OR), buszütközés nélkül: I²C, /INT, reset.",
          "Vpu eltérhet az IC tápjától → szintillesztés; korlát a kimenet feszültségtűrése (7406/7407: 30 V).",
          "Rp,min = (Vpu − VOL)/IOL; Rp,max a felfutási időből (I²C: tr = 0,8473·Rp·Cb)."
        ]
      },
      {
        id: "logikai-szintek",
        title: "TTL és CMOS logikai szintek: VOH, VOL, VIH, VIL",
        html:
          "<p>A logikai szinteket négy határérték írja le. Mind <strong>garantált, legrosszabb esetre</strong> (worst-case) vonatkozó, a gyártó által szavatolt érték, adott tápfeszültség-, hőmérséklet- és áramfeltételek mellett, nem tipikus érték:</p>" +
          "<ul>" +
          "<li><strong>VOH</strong> (output high voltage, min.): H állapotú kimeneten, adott IOH terhelőáramnál legalább ennyi a feszültség.</li>" +
          "<li><strong>VOL</strong> (output low voltage, max.): L állapotban, adott IOL-nél legfeljebb ennyi.</li>" +
          "<li><strong>VIH</strong> (input high voltage, min.): a legkisebb bemeneti feszültség, amelyet a bemenet még garantáltan H-nak ismer fel.</li>" +
          "<li><strong>VIL</strong> (input low voltage, max.): a legnagyobb bemeneti feszültség, amelyet garantáltan L-nek ismer fel.</li>" +
          "</ul>" +
          "<p>Egy jól tervezett család kimenete „szigorúbb”, mint amit a bemenete elvár: VOH > VIH és VOL < VIL. A tényleges átbillenési küszöb VIL és VIH között van, és példányonként, hőmérséklettel változik (TTL-nél kb. 1,3–1,4 V, 74HC-nél kb. VCC/2).</p>" +
          "<table><thead><tr><th>Család (feltétel)</th><th>VOH min</th><th>VOL max</th><th>VIH min</th><th>VIL max</th></tr></thead><tbody>" +
          "<tr><td>Standard TTL, 7400, VCC = 5 V ± 5 %</td><td>2,4 V (IOH = −0,4 mA)</td><td>0,4 V (IOL = 16 mA)</td><td>2,0 V</td><td>0,8 V</td></tr>" +
          "<tr><td>74LS, VCC = 5 V ± 5 %</td><td>2,7 V (−0,4 mA)</td><td>0,5 V (8 mA)</td><td>2,0 V</td><td>0,8 V</td></tr>" +
          "<tr><td>74HC, VCC = 4,5 V</td><td>4,4 V (−20 µA); 3,98 V (−4 mA, 25 °C)</td><td>0,1 V (20 µA); 0,26 V (4 mA, 25 °C)</td><td>3,15 V</td><td>1,35 V</td></tr>" +
          "<tr><td>74HCT, VCC = 4,5 V</td><td>mint a 74HC</td><td>mint a 74HC</td><td>2,0 V</td><td>0,8 V</td></tr>" +
          "<tr><td>LVTTL, 3,3 V</td><td>2,4 V (IOH = −2 mA)</td><td>0,4 V (IOL = 2 mA)</td><td>2,0 V</td><td>0,8 V</td></tr>" +
          "<tr><td>LVCMOS, 3,3 V</td><td>VDD − 0,2 V (−100 µA)</td><td>0,2 V (100 µA)</td><td>2,0 V</td><td>0,8 V</td></tr>" +
          "</tbody></table>" +
          "<p>Az értékek <strong>logikai családonként és feltételenként eltérnek</strong>, mindig az adott alkatrész saját megadott értékei a mérvadók. A TTL-szintek a bipoláris 5 V-os 74xx/74LSxx családból erednek. A 74HC bemeneti határai a tápfeszültséggel arányosak (4,5 V-on 0,7·VCC és 0,3·VCC); VCC = 5 V-ra ebből ≈ 3,5 V és ≈ 1,5 V adódik. Ez közelítés, mert a gyártó csak 2, 4,5 és 6 V-ra ad értéket. A 74HCT ugyanaz a CMOS technológia, de TTL-kompatibilis bemeneti küszöbökkel. A 3,3 V-os LVTTL/LVCMOS szinteknél: VDD = 2,7–3,6 V, a bemenetre legfeljebb VDD + 0,3 V adható. Sok mikrovezérlő ettől eltérő, VDD-arányos határokat ad meg (pl. VIH = 0,7·VDD), ezért ott is az adott IC saját értékei számítanak.</p>" +
          "<p>Gyakorlati következmény: a szabadon hagyott TTL-bemenet H-nak látszik (zajérzékenyen), a szabadon hagyott CMOS-bemenet viszont lebeg, és a tiltott tartományba sodródhat. A használaton kívüli CMOS-bemeneteket ezért mindig VCC-re vagy GND-re kell kötni (közvetlenül vagy ellenálláson át).</p>",
        keyPoints: [
          "VOH min / VOL max: a kimenet garanciája adott áramnál; VIH min / VIL max: a bemenet elvárása.",
          "Standard TTL: VOH 2,4 V, VOL 0,4 V, VIH 2,0 V, VIL 0,8 V.",
          "74HC (4,5 V): VIH 3,15 V, VIL 1,35 V (≈ 0,7/0,3·VCC); 74HCT: TTL-bemenet (2,0/0,8 V).",
          "3,3 V LVTTL/LVCMOS: VIH 2,0 V, VIL 0,8 V; LVCMOS VOH ≥ VDD − 0,2 V, VOL ≤ 0,2 V (100 µA). Az értékek családfüggők."
        ]
      },
      {
        id: "zajtavolsag-kompatibilitas",
        title: "Zajtávolság és a kompatibilitás feltételei",
        html:
          "<p>A <strong>zajtávolság</strong> (noise margin) megmutatja, mekkora zajfeszültség adódhat a jelre a meghajtó kimenete és a vevő bemenete között úgy, hogy a vevő még biztosan helyes szintet érzékeljen:</p>" +
          "<ul><li>NMH = VOH,min(meghajtó) − VIH,min(vevő)</li><li>NML = VIL,max(vevő) − VOL,max(meghajtó)</li></ul>" +
          "<p>Mindkettőnek pozitívnak kell lennie, a kisebbik a kapcsolat tényleges zajtávolsága. Példák: standard TTL → TTL: NMH = 2,4 − 2,0 = 0,4 V, NML = 0,8 − 0,4 = 0,4 V. 74LS → 74LS: 0,7 V és 0,3 V. 74HC → 74HC (4,5 V, 4 mA): 3,98 − 3,15 = 0,83 V és 1,35 − 0,26 = 1,09 V. LVCMOS → LVCMOS (VDD = 3,3 V): 3,1 − 2,0 = 1,1 V és 0,8 − 0,2 = 0,6 V.</p>" +
          "<h4>A kompatibilitás feltételei</h4>" +
          "<ol>" +
          "<li><strong>H szint:</strong> VOH(meghajtó) ≥ VIH(vevő).</li>" +
          "<li><strong>L szint:</strong> VOL(meghajtó) ≤ VIL(vevő).</li>" +
          "<li><strong>Feszültségtűrés:</strong> a meghajtó legnagyobb kimeneti feszültsége (legrosszabb esetben ≈ a saját tápja) nem haladhatja meg a vevő megengedett bemeneti feszültségét. Normál CMOS-bemenetnél (pl. 74HC) az ajánlott üzemi bemeneti tartomány 0 … VCC. Az abszolút maximum (74HC-nél VCC + 0,5 V) károsodási határ, nem üzemi érték; efölött a VCC felé menő védődióda vezet, áramot injektál a vevő tápjába, latch-up vagy károsodás veszélyével. Kivétel az „5 V-tűrő” (5 V tolerant) bemenet: a 74LVC bemenetére 3,3 V-os tápnál is szabályos üzemi feltételként adható 5,5 V (abs. max. 6,5 V). Az LVTTL/LVCMOS bemenetre megadott VDD + 0,3 V szintén üzemi határ.</li>" +
          "<li><strong>Áram (fan-out):</strong> |IOH| ≥ Σ IIH és IOL ≥ Σ |IIL|, mert a szintek csak ekkora terhelésig garantáltak.</li>" +
          "<li><strong>Időzítés:</strong> a jelváltozási idők feleljenek meg a vevő követelményeinek (lásd a következő részt).</li>" +
          "</ol>" +
          "<h4>Tipikus esetek</h4>" +
          "<ul>" +
          "<li>TTL → 74HC (5 V): VOH = 2,4 V < VIH (3,15 V 4,5 V-on, ≈ 3,5 V 5 V-on) → <strong>nem garantált</strong>. Megoldás: 74HCT vevő, felhúzó ellenállás a TTL-kimenetre, vagy szintillesztő.</li>" +
          "<li>74HC → 74LS: a szintek jók (3,98 ≥ 2,0 és 0,26 ≤ 0,8). Áramban: 74HC IOL = 4 mA, 74LS IIL = −0,4 mA → legfeljebb 10 LS-bemenet.</li>" +
          "<li>3,3 V LVCMOS → 5 V-os 74HC: VOH ≤ 3,3 V < VIH → <strong>nem garantált</strong> (lehet, hogy „működik”, de zajtávolság nincs). Megoldás: 74HCT (VIH = 2,0 V) vagy szintillesztő.</li>" +
          "<li>5 V-os 74HC → 3,3 V-os LVCMOS: a szintek jók, de a közel 5 V-os H szint > VDD + 0,3 = 3,6 V → <strong>túlfeszültség</strong>. Megoldás: 5 V-tűrő bemenet (74LVC, 5 V-tűrő MCU-láb), feszültségosztó, Zener + soros ellenállás vagy szintillesztő.</li>" +
          "<li>3,3 V LVTTL/LVCMOS → 5 V TTL: VOH ≥ 2,4 V ≥ 2,0 V és VOL ≤ 0,4 V ≤ 0,8 V → kompatibilis.</li>" +
          "</ul>" +
          "<p>Az alábbi vonalzón válaszd ki a meghajtó és a vevő családját: a sávok, a tiltott tartomány és a zajtávolságok egymás mellett látszanak, alul a számítás és az ítélet.</p>",
        widget: wLevelRuler,
        keyPoints: [
          "NMH = VOH − VIH, NML = VIL − VOL; mindkettő > 0 kell, a kisebbik számít.",
          "Kompatibilis, ha VOH(m) ≥ VIH(v), VOL(m) ≤ VIL(v), és a meghajtó max. kimenete ≤ a vevő megengedett bemenete.",
          "TTL vagy 3,3 V → 5 V-os 74HC: nem garantált (VIH túl magas) → 74HCT; 5 V → 3,3 V: túlfeszültség → 5 V-tűrő bemenet vagy illesztés.",
          "A feszültségek mellett az áram (fan-out) és az időzítés is a kompatibilitás része."
        ]
      },
      {
        id: "tiltott-tartomany-jelvaltas",
        title: "Tiltott tartomány és jelváltozási idők",
        html:
          "<p>A <strong>tiltott (határozatlan) tartomány</strong> (undefined region) bemeneti oldalon a VIL és VIH közötti sáv, kimeneti oldalon a VOL és VOH közötti. Egy szabályos jel ebben a sávban statikusan nem tartózkodhat, csak átváltáskor halad át rajta. Ha a bemenet itt marad:</p>" +
          "<ul>" +
          "<li>a kimenet nem definiált: lehet H, L, vagy oszcillálhat;</li>" +
          "<li>CMOS bemenetnél a bemeneti fokozat PMOS és NMOS tranzisztora egyszerre részben vezet → megnő a tápáram és a melegedés (ez külön paraméter, pl. ΔICC a 74HCT-nél TTL-szintű bemeneti feszültségre);</li>" +
          "<li>lebegő CMOS-bemenet magától is ide sodródhat, ezért nem maradhat bekötetlenül.</li>" +
          "</ul>" +
          "<figure>" + FIG_EDGE + "<figcaption>Felfutási (tr) és lefutási (tf) idő a 10 % és 90 % szintek között; a VIL–VIH sáv a tiltott tartomány.</figcaption></figure>" +
          "<h4>Jelváltozási idők</h4>" +
          "<ul>" +
          "<li><strong>Felfutási idő</strong> (rise time, tr): ennyi idő alatt jut el a jel a teljes szintkülönbség 10 %-áról 90 %-ára. <strong>Lefutási idő</strong> (fall time, tf): 90 %-ról 10 %-ra. Egyes szabványok más határokat használnak (pl. 20–80 %, az I²C 30–70 %-ot).</li>" +
          "<li>A terjedési késleltetést (tPLH, tPHL) ettől elkülönítve, a bemeneti és a kimeneti átmenet referenciaszintje között mérik (CMOS-nál 50 %·VCC, TTL-nél 1,5 V).</li>" +
          "<li>RC-töltésnél V(t) = V·(1 − e^(−t/RC)), így t(10→90 %) = RC·ln 9 ≈ 2,2·RC. Pl. 4,7 kΩ felhúzó és 100 pF vonalkapacitás: tr ≈ 2,2 · 470 ns ≈ 1,03 µs.</li>" +
          "</ul>" +
          "<h4>Miért veszélyes a lassú él?</h4>" +
          "<ul>" +
          "<li>Sokáig tartózkodik a tiltott tartományban → keresztáram, melegedés.</li>" +
          "<li>A küszöb környékén a ráülő zaj <strong>többszörös átváltást</strong> (glitch, „pergés”) okozhat: egy számláló vagy flip-flop órajelbemenete több élt lát egy helyett.</li>" +
          "<li>A különböző vevők küszöbe eltér, ezért lassú élnél ugyanazt a jelet eltérő időpontban látják (időzítési bizonytalanság, skew).</li>" +
          "<li>Ezért a gyártók korlátozzák a bemeneti átmeneti időt: a 74HC00-nál legfeljebb 500 ns VCC = 4,5 V-on (1000 ns 2 V-on, 400 ns 6 V-on). Lassú vagy zajos jelhez Schmitt-trigger bemenet kell.</li>" +
          "</ul>" +
          "<p>Mellékszál: a túl <em>gyors</em> él sem jó. Hosszabb vezetéken reflexiót, túllövést, csillapodó lengést (ringing), áthallást és EMI-t okoz, sok egyszerre váltó kimenetnél földpattogást (ground bounce). Ezért korlátozzák néha soros ellenállással vagy a GPIO slew-rate (sebesség) beállításával.</p>",
        keyPoints: [
          "Tiltott tartomány: VIL < V < VIH; itt a kimenet nem definiált, CMOS-ban keresztáram folyik.",
          "tr: 10 → 90 %, tf: 90 → 10 % (I²C: 30–70 %); RC-töltésnél t(10–90 %) ≈ 2,2·RC.",
          "Lassú él + zaj → többszörös átváltás; a gyártó max. bemeneti átmeneti időt ír elő (74HC: 500 ns @ 4,5 V)."
        ]
      },
      {
        id: "schmitt-trigger",
        title: "Schmitt-trigger: hiszterézis, VT+ és VT−",
        html:
          "<p>A <strong>Schmitt-trigger</strong> pozitív visszacsatolású komparátor vagy kapu, amelynek két billenési küszöbe van. Növekvő bemenetnél a kimenet csak a <strong>VT+</strong> (positive-going threshold) átlépésekor vált, csökkenőnél csak a <strong>VT−</strong> (negative-going threshold) alatt. VT+ > VT−, a különbségük a <strong>hiszterézis</strong>: ΔVT = VT+ − VT−. A két küszöb között a kimenet megtartja előző állapotát, vagyis az áramkörnek „memóriája” van.</p>" +
          "<figure>" + FIG_LOOP + "<figcaption>Neminvertáló Schmitt-trigger transzfer karakterisztikája (pl. 74LVC1G17). Az invertáló változat (pl. 74HC14) ennek tükörképe. A rajzjelben a kapu belsejében egy kis hiszterézishurok jelzi a Schmitt-bemenetet.</figcaption></figure>" +
          "<ul>" +
          "<li><strong>Zajelnyomás:</strong> ha a jelre ülő zaj csúcstól-csúcsig értéke kisebb, mint ΔVT, a küszöb körüli lassú áthaladás csak <em>egyetlen</em> kimeneti váltást okoz.</li>" +
          "<li><strong>Élformálás:</strong> a kimeneti él a bemenet meredekségétől függetlenül gyors, így a lassú jelből szabályos digitális jel lesz.</li>" +
          "<li><strong>Alkalmazások:</strong> nyomógomb-pergésmentesítés (RC-tag + Schmitt-trigger), lassú vagy szinuszos szenzorjel (pl. fototranzisztor, induktív érzékelő) négyszögesítése, hosszú vezetékek vétele, RC-oszcillátor (74HC14 + R + C).</li>" +
          "<li>IC-k: 74HC14 (hat invertáló Schmitt-trigger), 74HC132 (NAND Schmitt-bemenetekkel), 74LVC1G17 (neminvertáló puffer). Sok mikrovezérlő GPIO-bemenete is Schmitt-triggeres. Az I²C Fast-mode bemenetekre legalább 0,05·VDD hiszterézis van előírva.</li>" +
          "</ul>" +
          "<h4>Komparátorból épített Schmitt-trigger</h4>" +
          "<p>Invertáló kapcsolásban a jel a komparátor (−) bemenetére jut. A (+) bemenetre egy Rs ellenálláson át a Vref referencia, egy Rf visszacsatoló ellenálláson át a kimenet csatlakozik. Ideális komparátorral: V+ = (Vref·Rf + Vki·Rs) / (Rs + Rf). A két küszöb a kimenet két szintjéhez tartozik: VT+ = (Vref·Rf + VOH·Rs)/(Rs + Rf), VT− = (Vref·Rf + VOL·Rs)/(Rs + Rf), tehát ΔVT = (VOH − VOL)·Rs/(Rs + Rf).</p>" +
          "<p>A lenti demóban egy lassú, zajos bemenetet kap egy egyszerű komparátor (egyetlen 2,5 V-os küszöb) és egy Schmitt-trigger. Állítsd a zajt és a hiszterézist, és figyeld a kimeneti váltások számát.</p>",
        widget: wSchmitt,
        keyPoints: [
          "Két küszöb: VT+ (felfutó) > VT− (lefutó); ΔVT = VT+ − VT− a hiszterézis; köztük a kimenet tartja az állapotát.",
          "Ha a zaj p-p értéke < ΔVT, nincs pergés; a kimeneti él a bemenet meredekségétől függetlenül gyors.",
          "Felhasználás: lassú/zajos jelek, pergésmentesítés, RC-oszcillátor; pl. 74HC14, 74LVC1G17, MCU-bemenetek."
        ]
      },
      {
        id: "szintillesztes-oszto",
        title: "Egyirányú szintillesztés I.: feszültségosztó",
        html:
          "<p>Szintillesztés (level shifting) akkor kell, ha két eltérő tápú áramkör szintjei nem kompatibilisek, vagy a vevő bemenete nem tűri a meghajtó feszültségét. Két irány van: <em>lefelé</em> (pl. 5 V → 3,3 V, itt főleg a túlfeszültség a gond) és <em>felfelé</em> (pl. 3,3 V → 5 V, itt a VIH elérése).</p>" +
          "<p>A legegyszerűbb lefelé illesztés a <strong>feszültségosztó</strong> (voltage divider): a meghajtó és a vevő közé soros R1, a vevő bemenetéről a föld felé R2 kerül. Ekkor Vout = Vin · R2 / (R1 + R2). 5 V → 3,3 V-hoz az arány ≈ 0,66, pl. R1 = 1 kΩ és R2 = 2 kΩ → 3,33 V; R1 = 10 kΩ és R2 = 20 kΩ szintén 3,33 V; R1 = 1,8 kΩ és R2 = 3,3 kΩ → 3,24 V.</p>" +
          "<h4>Ellenőrzés</h4>" +
          "<ul>" +
          "<li>H szint: k = R2/(R1 + R2) mellett VIH(vevő) ≤ k·VOH,min(meghajtó) és k·VOH,max ≤ a vevő max. bemenete. Pl. 74HC kimenet (3,98…4,5 V) és k = 2/3 esetén 2,65…3,0 V, ez 2,0 V és 3,6 V közé esik.</li>" +
          "<li>L szint: k·VOL < VOL, tehát automatikusan jó.</li>" +
          "</ul>" +
          "<h4>Korlátok</h4>" +
          "<ul>" +
          "<li><strong>Csak egy irányba</strong> (lefelé) működik; felfelé illesztésre és kétirányú vonalra (pl. I²C SDA) alkalmatlan.</li>" +
          "<li><strong>Sebesség:</strong> a vevő bemeneti kapacitása (plusz a vezetéké) az osztó Thevenin-ellenállásával (R1 ∥ R2) aluláteresztő RC-tagot alkot. Pl. 10 k/20 k és 10 pF: τ = 6,67 kΩ · 10 pF ≈ 67 ns, tr ≈ 147 ns. Ez néhány 100 kHz-ig elég, gyors SPI-hoz nem.</li>" +
          "<li><strong>Terhelés:</strong> a vevő bemeneti árama, belső fel- vagy lehúzója (R2-vel párhuzamos) elhangolja az arányt.</li>" +
          "<li><strong>Statikus áram:</strong> H állapotban Vin/(R1 + R2) folyik (1 k/2 k esetén 1,67 mA), ezt a meghajtónak kell szolgáltatnia. Kis ellenállás: gyors, de sok áram; nagy ellenállás: takarékos, de lassú és terhelésérzékeny.</li>" +
          "<li>Mellékszál: R1-gyel párhuzamos „gyorsító” kondenzátorral (kompenzált osztó: R1·C1 = R2·C2) az élek javíthatók.</li>" +
          "</ul>" +
          "<p>A kalkulátorban válaszd ki R1, R2, a terhelés és a kapacitás értékét; a sáv a vevő megengedett tartományát (2,0–3,6 V) mutatja.</p>",
        widget: wDivider,
        keyPoints: [
          "Vout = Vin·R2/(R1 + R2); 5 → 3,3 V: pl. 1 k/2 k vagy 10 k/20 k (3,33 V).",
          "Csak lefelé, egyirányú; R1∥R2 és a bemeneti kapacitás RC-szűrőt alkot → lassú él.",
          "Terhelés (belső felhúzó, bemeneti áram) elhangolja; H állapotban statikus áram Vin/(R1 + R2)."
        ]
      },
      {
        id: "szintillesztes-tranzisztor",
        title: "Egyirányú szintillesztés II.: tranzisztoros kapcsolások",
        html:
          "<p>Felfelé (3,3 V → 5 V) illesztésre a legegyszerűbb egy kapcsolótranzisztor <strong>közös emitteres (közös source-ú) inverterként</strong>, a kollektorán (drainjén) a <em>cél</em> tápfeszültségre kötött felhúzó ellenállással. Ez lényegében egy diszkrét open-collector / open-drain kimenet.</p>" +
          "<figure>" + FIG_NPN + "<figcaption>NPN-es szintillesztő: a 3,3 V-os jel telítésbe viszi a tranzisztort, a kimenet invertált 0/5 V-os jel.</figcaption></figure>" +
          "<h4>NPN-es változat működése és méretezése</h4>" +
          "<ul>" +
          "<li>BE = H (3,3 V): IB = (3,3 − 0,7) V / 10 kΩ ≈ 0,26 mA. A tranzisztor telítésben van, KI ≈ UCE(sat) ≈ 0,1–0,2 V (L).</li>" +
          "<li>BE = L: a tranzisztor zár, Rc a kimenetet 5 V-ra húzza (H). CMOS-bemenet terhelésénél gyakorlatilag 5 V.</li>" +
          "<li>Telítés feltétele: β·IB ≫ IC. Itt IC ≈ (5 − 0,2) V / 10 kΩ ≈ 0,48 mA, βmin ≈ 100 feltételezésével β·IB ≈ 26 mA, tehát mély telítés.</li>" +
          "<li>A bázis–föld 100 kΩ zárva tartja a tranzisztort, ha a bemenet lebeg (pl. a mikrovezérlő resetje alatt).</li>" +
          "<li><strong>A kimenet invertált:</strong> ezt szoftverben vagy egy második fokozattal lehet kompenzálni.</li>" +
          "<li><strong>Sebesség:</strong> a felfutó él passzív (Rc·C), a kikapcsolást a telítési töltéstárolás (storage time) is késlelteti. Javítás: kisebb Rc (több áram), Rb-vel párhuzamos gyorsító kondenzátor, Schottky-/Baker-diódás telítésgátlás, vagy MOSFET.</li>" +
          "</ul>" +
          "<figure>" + FIG_NMOS + "<figcaption>N-MOSFET-es változat: a gate-et közvetlenül a 3,3 V-os jel hajtja, a gate–föld ellenállás lebegő bemenetnél zárva tartja a FET-et.</figcaption></figure>" +
          "<h4>N-MOSFET-es változat</h4>" +
          "<ul>" +
          "<li>Nem kell bázisáram, a gate-et közvetlenül a logikai kimenet hajtja. Feltétel: a meghajtó VOH-ja jóval a FET VGS(th) küszöbe fölött legyen (logikai szintű MOSFET). A BSS138 VGS(th) értéke 0,8–1,5 V, ez 3,3 V-ról jól vezérelhető. A 2N7002 küszöbe akár 2,5 V is lehet, ami 3,3 V-ról már határeset.</li>" +
          "<li>A kimenet itt is invertált, a felfutó él itt is passzív (Rd·C).</li>" +
          "</ul>" +
          "<h4>IC-s tranzisztoros megoldások</h4>" +
          "<ul>" +
          "<li><strong>OD/OC puffer + felhúzó a cél tápra:</strong> pl. az SN74LVC1G07 neminvertáló open-drain puffer. A bemenete és a kimenete is 5,5 V-ot tűr, így 3,3 V-ról táplálva, 5 V-ra felhúzva neminvertáló 3,3 → 5 V illesztést ad.</li>" +
          "<li><strong>Megfelelő bemenetű puffer:</strong> 3,3 V → 5 V-ra 5 V-ról táplált 74HCT (VIH = 2,0 V), aktív push-pull kimenettel. 5 V → 3,3 V-ra 3,3 V-ról táplált 74LVC (5 V-tűrő bemenet).</li>" +
          "</ul>",
        keyPoints: [
          "NPN/N-MOSFET inverter + felhúzó a cél tápra = diszkrét OC/OD szintillesztő; a kimenet invertált.",
          "NPN: Rb-vel telítésbe vezérelve (β·IB ≫ IC); felfutás passzív (Rc·C) + telítési tárolási idő.",
          "MOSFET: VOH(meghajtó) ≫ VGS(th) kell (BSS138: 0,8–1,5 V); gate-lehúzó a lebegés ellen.",
          "Neminvertáló alternatíva: OD puffer (74LVC1G07) felhúzóval, 74HCT 5 V-on, 74LVC 3,3 V-on."
        ]
      },
      {
        id: "szintillesztes-zener",
        title: "Egyirányú szintillesztés III.: Zener-diódás korlátozás",
        html:
          "<p>A <strong>Zener-diódás korlátozó</strong> (Zener clamp) egy soros ellenállásból (Rs) és a vevő bemenete és a föld közé, záróirányban bekötött Zener-diódából áll (katód a jelvonalon). Lefelé illeszt, és különösen akkor hasznos, ha a bemenő feszültség nagyobb vagy ingadozó (pl. 12–24 V-os ipari érzékelőjel).</p>" +
          "<figure>" + FIG_ZENER + "<figcaption>Zener-diódás szintkorlátozás: Vin > VZ esetén a Zener a bemenetet VZ-re korlátozza, a különbség Rs-en esik.</figcaption></figure>" +
          "<ul>" +
          "<li><strong>Vin > VZ:</strong> a Zener letörésben vezet, a csomópontot ≈ VZ-n tartja. A többletfeszültség Rs-en esik, a Zener-áram IZ = (Vin − VZ)/Rs (a vevő bemeneti áramát elhanyagolva).</li>" +
          "<li><strong>Vin < VZ:</strong> ideálisan a Zener nem vezet, és Vout ≈ Vin, így az L szint változatlanul átjut. (Egyszerűsítés: lásd a puha karakterisztikát lent.)</li>" +
          "<li><strong>VZ megválasztása:</strong> VIH(vevő) ≤ VZ ≤ a vevő max. bemenete; 3,3 V-os vevőhöz tipikusan 3,3 V-os Zener. A tűrést is figyelembe kell venni: pl. a BZX79-C3V3 VZ értéke 5 mA-nél 3,1–3,5 V.</li>" +
          "<li><strong>Rs méretezése:</strong> Vin = 5 V, Rs = 1 kΩ → IZ = 1,7 mA, PZ = VZ·IZ ≈ 5,6 mW. Vin = 12 V, Rs = 4,7 kΩ → IZ ≈ 1,85 mA, PZ ≈ 6,1 mW, PR = (12 − 3,3)²/4,7 kΩ ≈ 16 mW.</li>" +
          "</ul>" +
          "<h4>Korlátok</h4>" +
          "<ul>" +
          "<li><strong>Egyirányú</strong>, csak felülről korlátoz; felfelé illeszteni nem tud.</li>" +
          "<li><strong>Puha letörési karakterisztika:</strong> az alacsony feszültségű (≈ 3 V-os) Zenerek már VZ alatt is észrevehető áramot vezetnek, és kis áramnál a korlátozási feszültségük jóval az névleges VZ alá eshet. Ez a H szintet csökkentheti; a munkaáramot az alkatrész ajánlott IZ-jéhez kell igazítani.</li>" +
          "<li><strong>Lassú:</strong> a Zener-dióda záróréteg-kapacitása (gyakran több tíz–száz pF) Rs-sel RC-szűrőt alkot.</li>" +
          "<li>H állapotban folyamatos áram folyik a Zeneren.</li>" +
          "<li>Rokon megoldás: soros ellenállás + a vevő saját (vagy külső Schottky) védődiódája a VDD felé. Ez csak akkor megengedett, ha az injektált áram a megengedett határon belül marad, és a VDD-sín el tudja nyelni.</li>" +
          "</ul>",
        keyPoints: [
          "Soros Rs + Zener a föld felé: Vin > VZ esetén a bemenet ≈ VZ, IZ = (Vin − VZ)/Rs.",
          "Lefelé illeszt és véd (12–24 V-os jelekhez is); egyirányú, lassú (Zener-kapacitás).",
          "Alacsony VZ-nél puha a karakterisztika: már VZ alatt is vezet, a tűrés (pl. 3,1–3,5 V) számít."
        ]
      },
      {
        id: "ketiranyu-mosfet",
        title: "Kétirányú MOSFET-es szintillesztő (BSS138)",
        html:
          "<p>Kétirányú, open-drain buszokhoz (I²C, SMBus) a klasszikus megoldás az alábbi kapcsolás. Vonalanként egy N-csatornás növekményes MOSFET kell (pl. BSS138) és két felhúzó ellenállás:</p>" +
          "<ul>" +
          "<li><strong>Gate</strong> → az alacsonyabb tápfeszültség (VDD1, pl. 3,3 V);</li>" +
          "<li><strong>Source</strong> → az alacsony feszültségű oldal vonala (SDA1), felhúzó Rp1 → VDD1;</li>" +
          "<li><strong>Drain</strong> → a magas feszültségű oldal vonala (SDA2), felhúzó Rp2 → VDD2 (pl. 5 V);</li>" +
          "<li>a MOSFET testdiódája (body diode) a source (anód) és a drain (katód) között van, mert a test (body) a source-ra van kötve. Feltétel: VDD1 ≤ VDD2.</li>" +
          "</ul>" +
          "<h4>A három állapot</h4>" +
          "<ol>" +
          "<li><strong>Senki sem húz le:</strong> az alacsony oldalt Rp1 VDD1-re húzza, így VGS = VDD1 − VDD1 = 0 V, ami a küszöb alatt van: a FET zárt. A magas oldalt Rp2 VDD2-re húzza. A két oldal el van választva, mindkettő H a saját szintjén.</li>" +
          "<li><strong>Az alacsony oldal húz le:</strong> a source ≈ 0 V, így VGS ≈ VDD1 > VGS(th): a csatorna vezet, és a drain oldalt is lehúzza. Mindkét oldal L.</li>" +
          "<li><strong>A magas oldal húz le:</strong> a drain ≈ 0 V. Először a testdióda nyit, és a source-ot ≈ 0,6–0,7 V-ra húzza le. Ekkor VGS ≈ VDD1 − 0,7 V > VGS(th), ezért a csatorna is bekapcsol, és a source ≈ 0 V-ra kerül. Mindkét oldal L.</li>" +
          "</ol>" +
          "<p>Elengedéskor a felhúzók töltik a vonalak kapacitását. Amíg VS < VDD1 − VGS(th), a FET vezet, és a két oldal együtt emelkedik; utána a FET lezár, és mindkét vonal a saját tápjáig húzódik.</p>" +
          "<h4>Tervezési szempontok</h4>" +
          "<ul>" +
          "<li>VDD1-nek bőven a FET küszöbe fölött kell lennie, hogy a FET bekapcsolt állapotban kis ellenállású legyen (BSS138: VGS(th) = 0,8–1,5 V). 1,8 V-os alacsony oldalnál ez már határeset.</li>" +
          "<li>Amikor bármelyik oldal lehúz, <strong>mindkét felhúzó árama</strong> a lehúzó eszközön folyik át: közelítőleg IOL ≥ VDD1/Rp1 + VDD2/Rp2 kell. A túloldali L szint VOL + I·RDS(on).</li>" +
          "<li>A felfutó élek passzívak (Rp·C), ezért I²C Standard- és Fast-mode sebességekhez (100/400 kHz) jellemző. Gyors push-pull jelekhez (SPI, tíz MHz felett) irányválasztós, kettős tápú fordító (pl. 74LVC1T45) való.</li>" +
          "<li>IC-változatok: a TXS0102/TXS0108E ugyanezt a pass-FET elvet valósítja meg beépített felhúzókkal és élgyorsítókkal (open-drain buszokhoz). A TXB0108 automatikus irányérzékelésű push-pull fordító, felhúzós I²C-buszhoz nem ajánlott.</li>" +
          "</ul>" +
          "<p>A szimulátorban húzd le külön az alacsony, illetve a magas oldalt, és lépkedj a fázisokon: figyeld VGS-t, a csatornát és a testdióda vezetését.</p>",
        widget: wBidir,
        keyPoints: [
          "BSS138: gate → VDD1 (alacsonyabb táp), source → LV oldal (Rp1), drain → HV oldal (Rp2); testdióda S → D.",
          "Senki sem húz: VGS = 0 → FET zárt, mindkét oldal H a saját tápján.",
          "LV oldal lehúz: VGS ≈ VDD1 → csatorna vezet → HV oldal is L.",
          "HV oldal lehúz: testdióda nyit → VS ≈ 0,6 V → VGS > Vth → csatorna is vezet → LV oldal is L."
        ]
      },
      {
        id: "osszefoglalo-valasztas",
        title: "Összefoglalás: melyik illesztést mikor?",
        html:
          "<table><thead><tr><th>Módszer</th><th>Irány / jelleg</th><th>Mikor jó?</th></tr></thead><tbody>" +
          "<tr><td>Feszültségosztó</td><td>csak lefelé, egyirányú, nem invertál</td><td>olcsó, lassú-közepes jelekhez (pl. UART RX); terhelés- és kapacitásérzékeny</td></tr>" +
          "<tr><td>NPN / N-MOSFET inverter + felhúzó</td><td>fel és le, egyirányú, <strong>invertál</strong></td><td>egyszerű, nagyobb feszültségre is; passzív felfutás</td></tr>" +
          "<tr><td>OD/OC puffer + felhúzó (pl. 74LVC1G07)</td><td>fel és le, egyirányú, nem invertál</td><td>IC-s, wired-AND-ra is alkalmas</td></tr>" +
          "<tr><td>Zener + soros R</td><td>lefelé, egyirányú, korlátoz</td><td>ingadozó vagy nagy bemenő feszültség (12–24 V), védelem; lassú</td></tr>" +
          "<tr><td>Puffer megfelelő bemenettel (74HCT 5 V-on, 74LVC 3,3 V-on)</td><td>egyirányú, aktív push-pull kimenet</td><td>gyors, tiszta élek</td></tr>" +
          "<tr><td>Kettős tápú fordító (pl. 74LVC1T45, DIR bemenettel)</td><td>fel és le, irányválasztással</td><td>gyors push-pull jelek (SPI, UART)</td></tr>" +
          "<tr><td>BSS138 pass-FET / TXS0108E</td><td><strong>kétirányú</strong>, open-drain buszokhoz</td><td>I²C, SMBus; sebesség a felhúzókon múlik</td></tr>" +
          "</tbody></table>" +
          "<p>Vizsgán a gondolatmenet: (1) ellenőrizd a négy szintet és a tűrést (kompatibilitás) → (2) ha nem jó, döntsd el az irányt (fel/le, egy- vagy kétirányú) → (3) válassz a sebesség, a fogyasztás és az alkatrészszám alapján → (4) rajzold fel a kapcsolást, és méretezd az ellenállásokat.</p>",
        keyPoints: [
          "Egyirányú lefelé: osztó, Zener, 5 V-tűrő bemenetű puffer; felfelé: tranzisztor/OD + felhúzó, 74HCT.",
          "Kétirányú open-drain busz (I²C): BSS138-as pass-FET vagy TXS-típusú IC.",
          "Gyors push-pull jelekhez aktív, kettős tápú fordító IC kell."
        ]
      }
    ],
    cards: [
      { q: "Mi a totem-pole (push-pull) kimenet lényege?", a: "Két aktív kapcsoló egymás fölött: a felső a tápra (H), az alsó a földre (L) kapcsol. Stacionárius állapotban mindig pontosan az egyik vezet, ezért a kimenet mindkét szinten kis impedanciájú." },
      { q: "Miért nem szabad két totem-pole kimenetet összekötni?", a: "Ellentétes szinteknél a tápból az egyik felső és a másik alsó tranzisztoron át kis ellenállású út alakul ki a föld felé: nagy áram, határozatlan szint, melegedés, akár károsodás (buszütközés)." },
      { q: "Mi a keresztvezetés (shoot-through)?", a: "Átkapcsoláskor rövid ideig mindkét kimeneti tranzisztor részben vezet → áramtüske a tápon. Ezért kell IC-nként hidegítő kondenzátor (tipikusan 100 nF); a TTL-ben a 130 Ω korlátozza." },
      { q: "Mi a 130 Ω és a D dióda szerepe a TTL totem-pole kimenetben?", a: "A 130 Ω az átkapcsoláskor és rövidzárlatkor folyó áramot korlátozza. A D dióda megemeli a Q3 bekapcsolásához szükséges feszültséget, így L kimenetnél Q3 biztosan zárva marad." },
      { q: "Mekkora a standard TTL kimenet H szintje terheletlenül, és miért nem 5 V?", a: "Kb. 3,4–3,6 V, mert VOH ≈ VCC − UBE(Q3) − UD: a felső tranzisztor bázis–emitter feszültsége és a dióda nyitófeszültsége is leesik." },
      { q: "Mi a tri-state kimenet harmadik állapota?", a: "Nagyimpedanciás (Hi-Z) állapot: mindkét kimeneti tranzisztor zárt, a kimenet gyakorlatilag le van választva (csak µA-es IOZ szivárgás). Az OE vezérli, ami gyakran aktív alacsony (/OE)." },
      { q: "Mi a szabály tri-state meghajtók közös buszán?", a: "Egyszerre legfeljebb egy meghajtó lehet engedélyezve; váltáskor előbb tiltani, utána engedélyezni kell (holtidő). Ha senki sem hajt, a busz lebeg → felhúzó/lehúzó vagy bus-hold." },
      { q: "Mi a bus-hold (bus keeper)?", a: "Gyenge visszacsatolású tárolóáramkör a bemeneten, amely megtartja a busz utolsó érvényes szintjét, ha minden meghajtó Hi-Z, így a busz nem lebeg (pl. 74LVCH sorozat)." },
      { q: "Mi az open-collector, illetve open-drain kimenet?", a: "Csak egy lehúzó tranzisztor van kivezetve (NPN kollektor, ill. N-MOSFET drain). L szintet aktívan ad, H-hoz külső felhúzó ellenállás kell; kikapcsolva a kimenet elenged (Hi-Z)." },
      { q: "Mi a huzalozott ÉS (wired-AND)?", a: "Több OC/OD kimenet egy közös felhúzott vonalon: a vonal csak akkor H, ha mindegyik elenged, vagyis pozitív logikában ÉS. Aktív alacsony jelekre (pl. /IRQ) ugyanez VAGY (wired-OR)." },
      { q: "Hol használjuk a wired-AND kapcsolást?", a: "I²C SDA/SCL (arbitráció, clock stretching), közös megszakítás- és reset-vonal, 1-Wire, SMBus ALERT." },
      { q: "Hogyan méretezzük a felhúzó ellenállást?", a: "Rp,min = (Vpu − VOL,max)/IOL (a lehúzó áramkorlátja). Rp,max a felfutási időből jön: I²C-nél tr = 0,8473·Rp·Cb (30–70 %), általánosan t(10–90 %) ≈ 2,2·Rp·C. Ezenkívül a szivárgási áramok is korlátozzák." },
      { q: "Mire jó az open-drain kimenet eltérő tápfeszültségre húzása?", a: "A H szint Vpu lesz, így a kimenet más tápú logikát vagy nagyobb feszültségű terhelést hajthat (szintillesztés, relé). Csak akkor, ha a kimenet bírja: pl. 7406/7407 30 V-ig, SN74LVC1G07 5,5 V-ig." },
      { q: "VOH és VOL definíciója?", a: "VOH: a H állapotú kimenet által adott IOH mellett garantált legkisebb feszültség. VOL: L állapotban adott IOL mellett garantált legnagyobb feszültség." },
      { q: "VIH és VIL definíciója?", a: "VIH: az a legkisebb bemeneti feszültség, amelyet a bemenet garantáltan H-nak ismer fel. VIL: az a legnagyobb, amelyet garantáltan L-nek." },
      { q: "Mik a standard 5 V-os TTL szintek?", a: "VOH ≥ 2,4 V, VOL ≤ 0,4 V, VIH = 2,0 V, VIL = 0,8 V; mindkét zajtávolság 0,4 V." },
      { q: "Mik a 3,3 V-os LVTTL/LVCMOS szintek?", a: "Bemenet: VIH = 2,0 V, VIL = 0,8 V (max. VDD + 0,3 V). LVTTL kimenet: VOH ≥ 2,4 V (−2 mA), VOL ≤ 0,4 V (2 mA). LVCMOS kimenet: VOH ≥ VDD − 0,2 V, VOL ≤ 0,2 V (±100 µA)." },
      { q: "Mik a 74HC és a 74HCT bemeneti szintjei VCC = 4,5 V-on?", a: "74HC: VIH = 3,15 V, VIL = 1,35 V (≈ 0,7·VCC és 0,3·VCC). 74HCT: VIH = 2,0 V, VIL = 0,8 V (TTL-kompatibilis)." },
      { q: "Mi a zajtávolságok képlete?", a: "NMH = VOH,min − VIH,min; NML = VIL,max − VOL,max. Mindkettőnek pozitívnak kell lennie, a kisebbik a tényleges zajtávolság." },
      { q: "Mik a logikai kompatibilitás feltételei?", a: "VOH(meghajtó) ≥ VIH(vevő), VOL(meghajtó) ≤ VIL(vevő), a meghajtó max. kimenete ≤ a vevő megengedett bemeneti feszültsége, továbbá elegendő áram (fan-out) és megfelelő időzítés." },
      { q: "Miért nem hajthat egy 3,3 V-os kimenet garantáltan 5 V-os 74HC bemenetet?", a: "VOH ≤ 3,3 V, a 74HC VIH-ja pedig 3,15 V (4,5 V-on), illetve ≈ 3,5 V (5 V-on), így nincs garantált H szint. Megoldás: 74HCT vevő vagy szintillesztő." },
      { q: "Mi a tiltott (határozatlan) tartomány?", a: "A VIL és VIH közötti bemeneti feszültségsáv: itt a vevő kimenete nem definiált, CMOS-ban keresztáram folyik. Jel statikusan nem tartózkodhat itt." },
      { q: "Hogyan definiáljuk a felfutási és a lefutási időt?", a: "tr: a szintkülönbség 10 %-áról 90 %-ára, tf: 90 %-ról 10 %-ra jutás ideje. Egyes szabványok mást használnak (20–80 %, az I²C 30–70 %)." },
      { q: "Miért veszélyes a lassú él?", a: "Sokáig a tiltott tartományban marad: keresztáram folyik, és a zaj többszörös átváltást (glitch, kettős órajel) okozhat. Ezért a gyártó max. bemeneti átmeneti időt ad meg (74HC: 500 ns 4,5 V-on)." },
      { q: "Mi a Schmitt-trigger?", a: "Hiszterézises bemenet két küszöbbel: VT+ (felfutó) > VT− (lefutó), ΔVT = VT+ − VT−. Köztük a kimenet tartja az előző állapotát; ha a zaj p-p értéke < ΔVT, nincs pergés." },
      { q: "Feszültségosztós szintillesztés 5 V → 3,3 V?", a: "Vout = Vin·R2/(R1 + R2), pl. 1 kΩ/2 kΩ → 3,33 V. Csak lefelé és egyirányúan működik; R1∥R2 a vevő kapacitásával RC-szűrőt alkot, a terhelés elhangolja." },
      { q: "Hogyan működik az NPN-es 3,3 → 5 V szintillesztő?", a: "A 3,3 V-os jel bázisellenálláson át telítésbe viszi a tranzisztort, a kollektor felhúzója a cél tápra (5 V) megy. A kimenet invertált, a felfutó él passzív (Rc·C)." },
      { q: "Hogyan működik a Zener-diódás szintkorlátozás?", a: "Soros R és a föld felé kötött Zener: ha Vin > VZ, a bemenet ≈ VZ, IZ = (Vin − VZ)/R. Egyirányú és lassú (Zener-kapacitás), alacsony VZ-nél puha a karakterisztika." },
      { q: "Hogyan van bekötve a BSS138-as kétirányú szintillesztő?", a: "Gate: VDD1 (az alacsonyabb táp). Source: alacsony oldal (Rp1 → VDD1). Drain: magas oldal (Rp2 → VDD2). A testdióda source → drain irányban vezet." },
      { q: "BSS138: mi történik, ha a magas oldal húz le?", a: "A testdióda kinyit, VS ≈ 0,6 V-ra esik, így VGS ≈ VDD1 − 0,6 V > Vth, és a csatorna is bekapcsol. Mindkét oldal L lesz." }
    ],
    quiz: [
      { q: "Melyik kimenettípust nem szabad közvetlenül összekötni egy másik, ugyanilyen kimenettel?",
        options: ["Totem-pole (push-pull)", "Open-drain", "Open-collector", "Tri-state, ha egyszerre csak az egyik van engedélyezve"], answer: 0,
        explain: "Két push-pull kimenet ellentétes szintnél rövidzárat képez a táp és a föld között (buszütközés). OC/OD kimenetek wired-AND-be köthetők, tri-state kimenetek pedig akkor, ha egyszerre csak egy engedélyezett." },
      { q: "Mi jellemzi a tri-state kimenetet Hi-Z állapotban?",
        options: ["Mindkét kimeneti tranzisztor vezet", "Mindkét kimeneti tranzisztor zárt", "A kimenet 0 V-ra van húzva", "A kimenet VCC/2-n áll"], answer: 1,
        explain: "Hi-Z-ben a felső és az alsó tranzisztor is zárt, a kimenet gyakorlatilag lekapcsolódik a vonalról (csak µA-es szivárgás)." },
      { q: "Három open-drain kimenet közös vonalon, egy felhúzó ellenállással. Mikor H a vonal?",
        options: ["Ha bármelyik kimenet elenged", "Ha legalább kettő elenged", "Ha mindhárom kimenet elenged", "Soha, felhúzó mellett is lebeg"], answer: 2,
        explain: "Wired-AND: bármelyik kimenet lehúzhatja a vonalat, így H csak akkor lehet, ha mindegyik elenged (Y = Y1·Y2·Y3)." },
      { q: "I²C: Vpu = 3,3 V, VOL,max = 0,4 V, IOL = 3 mA. Mekkora a minimális felhúzó ellenállás?",
        options: ["≈ 133 Ω", "≈ 967 Ω", "≈ 1,1 kΩ", "≈ 9,7 kΩ"], answer: 1,
        explain: "Rp,min = (Vpu − VOL,max)/IOL = (3,3 − 0,4) V / 3 mA ≈ 967 Ω. Az 1,1 kΩ a VOL elhanyagolásával jönne ki." },
      { q: "Mekkora a standard 5 V-os TTL H szintű zajtávolsága (NMH)?",
        options: ["0,8 V", "1,2 V", "2,0 V", "0,4 V"], answer: 3,
        explain: "NMH = VOH,min − VIH,min = 2,4 − 2,0 = 0,4 V (és NML = 0,8 − 0,4 = 0,4 V)." },
      { q: "Egy 3,3 V-os LVCMOS kimenet (VOH = 3,1 V) egy VCC = 4,5 V-ról táplált 74HC bemenetet (VIH = 3,15 V) hajt. Kompatibilis?",
        options: ["Igen, mert 3,1 V nagyobb, mint VCC/2", "Igen, a zajtartalék NMH = +1,1 V", "Nem, mert VOH < VIH (NMH = −0,05 V)", "Nem, mert a VOL nagyobb, mint a VIL"], answer: 2,
        explain: "A H szint feltétele VOH(meghajtó) ≥ VIH(vevő); 3,1 V < 3,15 V, így a H szint nem garantált. Megoldás: 74HCT vevő vagy szintillesztő." },
      { q: "Egy 5 V-os 74HC kimenet egy nem 5 V-tűrő, 3,3 V-os CMOS bemenetet hajt. Mi a fő probléma?",
        options: ["A H szint nem éri el VIH-t, ezért bizonytalan az érték", "Az L szint nagyobb, mint VIL, ezért nem érzékeli", "A H szint a VDD + 0,3 V fölé megy: a védődióda vezet", "Nincs probléma, mert a CMOS bemenet minden szintet elvisel"], answer: 2,
        explain: "A szintek rendben vannak (≈ 4–5 V ≥ 2,0 V), de a bemenet legfeljebb VDD + 0,3 ≈ 3,6 V-ot tűr. Efölött a VCC felé menő védődióda áramot injektál; ez károsodást vagy latch-upot okozhat." },
      { q: "Melyik a feszültségszintek kompatibilitásának helyes feltétele?",
        options: ["VOH(meghajtó) ≥ VIH(vevő) és VOL(meghajtó) ≤ VIL(vevő)", "VIH(meghajtó) ≥ VOH(vevő) és VIL(meghajtó) ≤ VOL(vevő)", "VOH(meghajtó) = VIH(vevő)", "VOL(meghajtó) ≥ VIL(vevő)"], answer: 0,
        explain: "A kimenet garantált H szintjének el kell érnie a bemenet H küszöbét, az L szintnek pedig a bemenet L küszöbe alatt kell lennie. Ezt egészíti ki a feszültségtűrés és a fan-out." },
      { q: "Hol van a bemeneti tiltott (határozatlan) tartomány?",
        options: ["0 V és VOL között", "VIL és VIH között", "VIH és VCC között", "VOL és VIL között"], answer: 1,
        explain: "VIL (max) és VIH (min) között a bemenet sem H-t, sem L-t nem érzékel garantáltan." },
      { q: "Mi a felfutási idő (tr) szokásos definíciója?",
        options: ["A jel 0 %-ról 100 %-ra jutásának ideje", "A bemeneti és kimeneti 50 %-os pontok közötti idő", "A jel 10 %-ról 90 %-ra jutásának ideje", "A jel 90 %-ról 10 %-ra jutásának ideje"], answer: 2,
        explain: "tr: 10 % → 90 %; tf: 90 % → 10 %. Az 50 %-os pontok közötti idő a terjedési késleltetés. (Az I²C 30–70 %-ot használ.)" },
      { q: "Egy RC-tagon töltődő jel 10 %-ról 90 %-ra jutásának ideje közelítőleg:",
        options: ["0,69·RC", "RC", "5·RC", "2,2·RC"], answer: 3,
        explain: "t = RC·ln(0,9/0,1) = RC·ln 9 ≈ 2,197·RC. A 0,69·RC (ln 2) az 50 %-os pont ideje." },
      { q: "Neminvertáló Schmitt-trigger: VT+ = 3,0 V, VT− = 2,0 V. A kimenet eddig L volt, a bemenet most 2,6 V-ra emelkedik. Mi a kimenet?",
        options: ["L marad", "H lesz", "Hi-Z lesz", "Oszcillál"], answer: 0,
        explain: "2,6 V a két küszöb között van, ahol a kimenet megtartja előző állapotát. H-ra csak VT+ = 3,0 V fölött vált." },
      { q: "Mikor szünteti meg a Schmitt-trigger a zaj okozta többszörös átváltást?",
        options: ["Ha VT+ = VT−, így a küszöb pontosan egy szint", "Ha a zaj csúcstól-csúcsig értéke kisebb a hiszterézisnél", "Ha a bemeneti jel lassabban változik, mint a zaj", "Mindig, a zaj nagyságától függetlenül, minden jelszinten"], answer: 1,
        explain: "A visszaváltáshoz a jelnek a másik küszöbön is át kell lépnie; ha a zaj p-p értéke < ΔVT, ez a zajtól nem következik be." },
      { q: "Osztó 5 V → 3,3 V: R1 = 10 kΩ (soros), R2 = 20 kΩ (a föld felé), a vevő bemeneti kapacitása 10 pF. Mekkora az időállandó?",
        options: ["≈ 67 ns", "≈ 100 ns", "≈ 200 ns", "≈ 300 ns"], answer: 0,
        explain: "A kapacitás a Thevenin-ellenálláson át töltődik: R1∥R2 = 6,67 kΩ, τ = 6,67 kΩ · 10 pF ≈ 67 ns (tr ≈ 2,2·τ ≈ 147 ns). A 300 ns az R1 + R2 hibás használatával jönne ki." },
      { q: "Közös emitteres NPN szintillesztő 3,3 V → 5 V (kollektor felhúzó 5 V-ra). Melyik igaz?",
        options: ["A kimenet invertált", "Kétirányú", "Csak lefelé illeszt", "A felfutó élt aktívan hajtja a tranzisztor"], answer: 0,
        explain: "H bemenetnél a tranzisztor telítésben van (L kimenet), L bemenetnél zár, és Rc 5 V-ra húzza a kimenetet (H). A felfutó él passzív (Rc·C)." },
      { q: "BSS138-as kétirányú szintillesztő (VDD1 = 3,3 V, VDD2 = 5 V); egyik oldal sem húz le. Milyen állapotban van a FET?",
        options: ["Vezet, mert VGS = 3,3 V", "Zárt, mert VGS ≈ 0 V", "A testdiódája vezet", "Lineáris tartományban van"], answer: 1,
        explain: "A source-ot Rp1 3,3 V-ra húzza, a gate is 3,3 V-on van, tehát VGS = 0 V < Vth. A drain 5 V-on van, a testdióda záróirányú. A két oldal elszigetelt." },
      { q: "BSS138-as kétirányú szintillesztő: a magas (5 V-os) oldal lehúzza a vonalat. Mi történik először?",
        options: ["A gate feszültsége 0 V-ra esik, ezért a FET lezár, és a két oldal elszigetelt marad", "A testdióda nyit (VS ≈ 0,6 V), majd a megnőtt VGS miatt a csatorna is bekapcsol", "A FET lezár, az alacsony oldal H szinten marad, mert a testdióda záróirányú", "Az alacsony oldal felhúzója a drain-t 3,3 V-ra emeli, így a lehúzás nem jut át"], answer: 1,
        explain: "A drain ≈ 0 V, a source (anód) 3,3 V: a testdióda nyitóirányú, VS ≈ 0,6 V. Ekkor VGS ≈ 2,7 V > Vth, a csatorna bekapcsol, és VS ≈ 0 V lesz." },
      { q: "Zener-korlátozó: Vin = 5 V, VZ = 3,3 V, Rs = 1 kΩ, a vevő bemeneti árama elhanyagolható. Mekkora a Zener-áram?",
        options: ["≈ 0,7 mA", "≈ 3,3 mA", "≈ 5 mA", "≈ 1,7 mA"], answer: 3,
        explain: "IZ = (Vin − VZ)/Rs = (5 − 3,3) V / 1 kΩ = 1,7 mA." },
      { q: "Miért alkalmas egy 5 V-ról táplált 74HCT puffer 3,3 V → 5 V illesztésre?",
        options: ["Mert CMOS bemenete (VIH = 0,7·VCC) a 3,3 V-os H szintet is elfogadja, a kimenete pedig 5 V-os", "Mert TTL-kompatibilis bemenete (VIH = 2,0 V) elfogadja a 3,3 V-ot, kimenete 5 V-os", "Mert a bemenete 3,3 V-ot nem tűri, ezért a jelet belül újragenerálja", "Mert open-drain kimenete van, így a kimenete 5 V-ra felhúzható"], answer: 1,
        explain: "A 74HCT VIH-ja 2,0 V, így a 3,3 V-os LVCMOS/LVTTL kimenet (VOH ≥ 2,4 V) garantáltan H-nak számít; a push-pull kimenete közel 5 V-ig kitér." }
    ],
    sources: [
      "Texas Instruments: SN5400/SN54LS00/SN7400/SN74LS00 adatlap (standard TTL és 74LS szintek, belső kapcsolás)",
      "Texas Instruments: SN74HC00 és SN74HCT00 adatlap (74HC/HCT szintek, bemeneti átmeneti idő)",
      "JEDEC JESD8C.01: Interface Standard for Nominal 3 V/3.3 V Supply Digital Integrated Circuits (LVTTL, LVCMOS)",
      "Texas Instruments: SN74LVC245A, SN74LVC1G07, SN74HC125, SN7406/SN7407 adatlapok (5 V-tűrés, open-drain/open-collector, tri-state)",
      "NXP AN10441: Level shifting techniques in I2C-bus design (BSS138 kétirányú szintillesztő)",
      "NXP UM10204: I2C-bus specification and user manual, Rev. 7 (felhúzó méretezése, 30–70 % felfutási idő, Schmitt-hiszterézis)",
      "onsemi BSS138 és 2N7002 adatlap (VGS(th)); Nexperia BZX79 adatlap (Zener-tűrés)",
      "Texas Instruments: TXS0108E, TXB0108, SN74LVC1T45 adatlapok (szintillesztő IC-k)",
      "P. Horowitz, W. Hill: The Art of Electronics, 3rd ed., Cambridge University Press, 2015 (digitális kimenetek, Schmitt-trigger, szintillesztés)"
    ]
  };
})();

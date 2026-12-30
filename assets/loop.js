// Loop: figures that repeat by themselves, for things that are easier to understand in motion (transistors, open-drain lines, …).
// A loop: { h: height of the 340 wide drawing, secs, still: moment used in print, label, steps: [[start 0…1, text]], draw(u, s) -> inner SVG }
//   u: place in the loop 0…1, s: seconds since the start (for moving dots). Colours only via the site's variables.
// In the html of a chapter: Loop.html("name", "caption"). Loop.mount(root, own) starts them; loops of a module come from its `loops`, the rest from Loop.lib.
(function () {
  "use strict";
  const HI = "var(--good)", LO = "var(--sig3)", CUR = "var(--warn)", OFF = "var(--muted)", ON = "var(--text)", BAD = "var(--bad)", ELE = "var(--sig1)";
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  // ---------- drawing ----------
  const T = (x, y, s, st, anchor) => `<text x="${f1(x)}" y="${f1(y)}" text-anchor="${anchor || "middle"}" style="font-size:13px;fill:${ON};${st || ""}">${s}</text>`;
  const L = (p, col, w, ex) => `<polyline points="${typeof p === "string" ? p : p.map((q) => f1(q[0]) + "," + f1(q[1])).join(" ")}" style="fill:none;stroke:${col || ON};stroke-width:${w || 2};stroke-linejoin:round;${ex || ""}"/>`;
  const R = (x, y, w, h, col, fill, rx, sw) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(Math.max(0, w))}" height="${f1(Math.max(0, h))}" rx="${rx === undefined ? 6 : rx}" style="fill:${fill || "var(--surface)"};stroke:${col || OFF};stroke-width:${sw || 2}"/>`;
  const C = (x, y, r, col, fill, w) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" style="fill:${fill || "var(--surface)"};stroke:${col || ON};stroke-width:${w || 2}"/>`;
  const DOT = (x, y, col, r) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r || 4}" style="fill:${col || ON}"/>`;
  const B = "font-weight:700;", MUT = "fill:var(--muted);", fc = (c) => B + "fill:" + c + ";";
  const HEAD = (x, y, d, col) => { x = +x; y = +y; const p = { r: [-9, -5, -9, 5], l: [9, -5, 9, 5], u: [-5, 9, 5, 9], d: [-5, -9, 5, -9] }[d]; return `<polygon points="${x},${y} ${x + p[0]},${y + p[1]} ${x + p[2]},${y + p[3]}" style="fill:${col || ON}"/>`; };
  const RES = (x, y, col) => R(x - 6, y, 12, 28, col || ON, "var(--bg)", 0), RESH = (x, y, col) => R(x, y - 6, 28, 12, col || ON, "var(--bg)", 0);
  const GND = (x, y) => L([[x - 10, y], [x + 10, y]]) + L([[x - 6, y + 4], [x + 6, y + 4]]) + L([[x - 2, y + 8], [x + 2, y + 8]]);
  const VCC = (x, y, t, side) => L([[x - 14, y], [x + 14, y]], ON, 3) + T(side === "l" ? x - 20 : x + 20, y + 4, t, B, side === "l" ? "end" : "start");
  // Transistors as in the static figures: upper lead at y-30, lower at y+30, control lead at x-38
  const CHAN = (x, y, c, on) => L([[x - 22, y - 16], [x - 22, y + 16]], c, 3) + (on ? L([[x - 16, y - 18], [x - 16, y + 18]], c, 4) : [-13, 0, 13].map((d) => L([[x - 16, y + d - 5], [x - 16, y + d + 5]], c, 3)).join("")) + L([[x, y - 30], [x, y - 13], [x - 16, y - 13]], c) + L([[x - 16, y + 13], [x, y + 13], [x, y + 30]], c);
  const NFET = (x, y, on, c) => { c = c || (on ? HI : OFF); return CHAN(x, y, c, on) + L([[x - 38, y], [x - 22, y]], c) + L([[x - 10, y], [x, y], [x, y + 13]], c, 1.5) + HEAD(x - 14, y, "l", c); };
  const PFET = (x, y, on, c) => { c = c || (on ? HI : OFF); return CHAN(x, y, c, on) + L([[x - 38, y], [x - 31, y]], c) + C(x - 27, y, 3.5, c, "var(--bg)", 1.5) + L([[x - 16, y], [x, y], [x, y - 13]], c, 1.5) + HEAD(x - 2, y, "r", c); };
  const NPN = (x, y, on, c) => { c = c || (on ? HI : OFF); return L([[x - 38, y], [x - 18, y]], c) + L([[x - 18, y - 14], [x - 18, y + 14]], c, 3.5) + L([[x - 18, y - 6], [x, y - 17], [x, y - 30]], c) + L([[x - 18, y + 6], [x, y + 17], [x, y + 30]], c) + `<polygon points="${x - 1},${y + 16.4} ${x - 11.3},${y + 15.5} ${x - 6.6},${y + 7.8}" style="fill:${c}"/>`; };
  const DIODE = (x, yA, yK, on, zener) => { const m = (yA + yK) / 2, c = on ? HI : OFF; return L([[x, yA], [x, m + 8]], c) + L([[x, m - 8], [x, yK]], c) + `<polygon points="${x - 9},${m + 8} ${x + 9},${m + 8} ${x},${m - 8}" style="fill:${c}"/>` + L((zener ? [[x - 9, m - 3]] : []).concat([[x - 9, m - 8], [x + 9, m - 8]], zener ? [[x + 9, m - 13]] : []), c, 3); };
  // Dots running along a path: s seconds, v speed in px/s, gap between dots, k: share of the strength 0…1
  function FLOW(p, s, o) {
    o = o || {}; const gap = o.gap || 15, v = o.v || 42, r = o.r || 3.4, k = o.k === undefined ? 1 : o.k; if (k <= 0.02) return "";
    const seg = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1])), all = seg.reduce((a, b) => a + b, 0); let out = "";
    for (let d = ((s * v) % gap + gap) % gap; d < all; d += gap) { let i = 0, e = d; while (i < seg.length - 1 && e > seg[i]) e -= seg[i++]; const t = seg[i] ? e / seg[i] : 0; out += DOT(p[i][0] + (p[i + 1][0] - p[i][0]) * t, p[i][1] + (p[i + 1][1] - p[i][1]) * t, o.col || CUR, r); }
    return `<g style="opacity:${f1(Math.min(1, k))}">${out}</g>`;
  }
  // Traces over the whole loop with a marker at u. rows: [[name, fn(u) 0…1, colour, high text, low text]]
  function SCOPE(x, y, w, rowH, rows, u) {
    let s = ""; const H = rows.length * rowH;
    rows.forEach((q, i) => { const Y = (v) => y + i * rowH + 6 + (1 - v) * (rowH - 16), P = []; for (let k = 0; k <= 120; k++) P.push([x + w * k / 120, Y(q[1](k / 120))]); s += L([[x, Y(0)], [x + w, Y(0)]], "var(--border)", 1) + L(P, q[2], 2.5) + T(x - 6, y + i * rowH + rowH / 2 + 2, q[0], fc(q[2]), "end") + DOT(x + w * u, Y(q[1](u)), q[2], 4.5); });
    return s + L([[x + w * u, y], [x + w * u, y + H - 6]], ON, 1.2, "stroke-dasharray:3 3;");
  }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, ramp = (u, a, b) => ease((u - a) / (b - a));
  const kit = { T, L, R, C, DOT, HEAD, RES, RESH, GND, VCC, NFET, PFET, NPN, DIODE, FLOW, SCOPE, clamp, ease, ramp, fc, f1, B, MUT, HI, LO, CUR, OFF, ON, BAD, ELE };

  // ---------- common loops ----------
  const lib = {
    // Inside an N-channel MOSFET: the gate gathers electrons into a bridge
    fet: { h: 250, secs: 13, still: 0.55, label: "N-csatornás MOSFET belülről: a gate pozitív feszültsége elektronokat gyűjt a két elektróda közé, és vezető csatorna alakul ki.",
      steps: [[0, "A gate LOW. A source és a drain között nincs út, az elektronok nem jutnak át: a kapcsoló nyitva van."], [0.24, "A gate HIGH-ra megy. Pozitív töltése maga alá vonzza az elektronokat."], [0.44, "Az összegyűlt elektronok hidat alkotnak. Ez a csatorna: a source és a drain között folyik az áram."], [0.8, "A gate újra LOW. A híd szétoszlik, az áram megszakad."]],
      draw(u, s) {
        const g = u < 0.24 ? 0 : u < 0.44 ? ramp(u, 0.24, 0.42) : u < 0.8 ? 1 : 1 - ramp(u, 0.8, 0.9), run = u > 0.44 && u < 0.82; let o = "";
        o += R(30, 120, 280, 82, OFF, "var(--soft)", 4) + T(170, 192, "félvezető kristály", MUT);
        o += R(48, 120, 62, 40, ELE, "var(--surface)", 3) + R(230, 120, 62, 40, ELE, "var(--surface)", 3);
        [[79, "source", "földön"], [261, "drain", "a vonalon"]].forEach((q) => { o += L([[q[0], 92], [q[0], 120]], ON, 3) + T(q[0], 70, q[1], B) + T(q[0], 86, q[2], MUT); });
        o += R(112, 108, 116, 10, "var(--border)", "var(--bg)", 0, 1) + R(112, 90, 116, 16, g > 0.5 ? HI : LO, g > 0.05 ? "var(--soft)" : null, 2) + L([[170, 62], [170, 90]], g > 0.5 ? HI : LO, 3) + T(170, 36, "gate: " + (g > 0.5 ? "HIGH" : "LOW"), fc(g > 0.5 ? HI : LO)) + T(170, 54, g > 0.5 ? "pozitív" : "", MUT);
        for (let i = 0; i < 7; i++) if (g > 0.05) o += `<g style="opacity:${f1(g)}">${T(122 + i * 16, 103, "+", B + "font-size:14px;fill:" + HI + ";")}</g>`;
        for (let i = 0; i < 6; i++) o += DOT(58 + (i % 3) * 20 + Math.sin(s * 1.7 + i) * 2, 132 + Math.floor(i / 3) * 16 + Math.cos(s * 1.3 + i * 2) * 2, ELE, 4) + DOT(240 + (i % 3) * 20 + Math.sin(s * 1.5 + i * 2) * 2, 132 + Math.floor(i / 3) * 16 + Math.cos(s * 1.9 + i) * 2, ELE, 4);
        if (run) o += FLOW([[108, 126], [232, 126]], s, { col: ELE, r: 4, v: 60 }) + FLOW([[108, 133], [232, 133]], s + 0.13, { col: ELE, r: 4, v: 60 });
        else if (g > 0) for (let i = 0; i < 9; i++) { const x = 118 + i * 13, y0 = 172 + (i % 3) * 6; o += `<g style="opacity:${f1(0.35 + 0.65 * g)}">${DOT(x, y0 + (127 + (i % 2) * 6 - y0) * g, ELE, 4)}</g>`; }
        o += DOT(110, 226, ELE, 4) + T(120, 230, "elektron", "", "start") + T(200, 230, run ? "vezet" : "nem vezet", fc(run ? HI : OFF) + "font-size:15px;", "start");
        return o;
      } },
    // Bipolar NPN: a small base current lets a large one through
    npn: { h: 246, secs: 12, still: 0.6, label: "NPN tranzisztor: a kis bázisáram hatására nagy áram folyik a kollektortól az emitterig.",
      steps: [[0, "Nincs bázisáram. A tranzisztor zár, a nagy áram útja el van vágva."], [0.28, "A bázisba kis áram folyik. Ez olyan, mint amikor megnyomsz egy gombot."], [0.44, "A tranzisztor kinyit: a kollektortól az emitter felé sokkal nagyobb áram indul el."], [0.84, "Megszűnik a bázisáram, és azonnal elzárul a nagy áram is."]],
      draw(u, s) {
        const b = u > 0.28 && u < 0.84, c = u > 0.44 && u < 0.86, x = 214; let o = VCC(x, 18, "táp");
        o += L([[x, 18], [x, 34]]) + RES(x, 34) + T(x + 14, 53, "terhelés", "", "start") + L([[x, 62], [x, 90]]) + NPN(x, 120, c) + L([[x, 150], [x, 196]]) + GND(x, 196) + L([[26, 120], [96, 120]]) + RESH(96, 120) + L([[124, 120], [176, 120]]);
        o += T(x + 12, 100, "kollektor", "", "start") + T(x + 12, 146, "emitter", "", "start") + T(150, 112, "bázis") + T(24, 108, b ? "HIGH" : "LOW", fc(b ? HI : LO), "start");
        if (b) o += FLOW([[26, 120], [196, 120], [x, 137], [x, 194]], s, { gap: 34, r: 2.8, col: ELE });
        if (c) o += FLOW([[x - 3, 20], [x - 3, 103], [197, 114], [197, 126], [x - 3, 137], [x - 3, 194]], s, { v: 60, gap: 11, r: 4 });
        return o + DOT(28, 232, ELE, 3) + T(38, 236, "kis bázisáram", "", "start") + DOT(170, 232, CUR, 4.5) + T(182, 236, "nagy kollektoráram", "", "start");
      } },
    // One open-drain output: gate, FET, pull-up, line level over time
    opendrain: { h: 330, secs: 13, still: 0.42, label: "Open-drain kimenet: ha a gate HIGH, a FET a földre húzza a vonalat. Ha a gate LOW, a felhúzó ellenállás lassan HIGH-ra tölti.",
      steps: [[0, "A gate LOW, a FET zár. A felhúzó ellenállás HIGH-on tartja a vonalat. Áram nem folyik."], [0.25, "A gate HIGH, a FET kinyit. A vonal azonnal a földre esik: gyors lefutó él."], [0.34, "A vonal LOW. Közben áram folyik a tápról a felhúzón és a FET-en át a földbe. Az ellenállás korlátozza."], [0.6, "A gate újra LOW, a FET zár. A vonalat most csak a felhúzó tölti, ezért lassan emelkedik."], [0.88, "A vonal újra HIGH. Senki sem hajtotta fel: egyszerűen elengedték."]],
      line: (u) => u < 0.25 ? 1 : u < 0.6 ? Math.exp(-(u - 0.25) / 0.008) : 1 - Math.exp(-(u - 0.6) / 0.07),
      draw(u, s) {
        const on = u >= 0.25 && u < 0.6, v = this.line(u), x = 150, col = v > 0.7 ? HI : v < 0.3 ? LO : CUR; let o = VCC(x, 18, "+3,3 V", "l");
        o += L([[x, 18], [x, 30]]) + RES(x, 30) + T(x + 13, 49, "felhúzó", "", "start") + L([[x, 58], [x, 92]], col) + L([[x, 78], [318, 78]], col, 4) + DOT(x, 78, col) + T(322, 68, "vonal: " + (v > 0.7 ? "HIGH" : v < 0.3 ? "LOW" : "emelkedik"), fc(col), "end") + NFET(x, 122, on) + L([[x, 152], [x, 176]]) + GND(x, 176) + L([[56, 122], [112, 122]], on ? HI : LO) + T(54, 112, "gate", "", "start") + T(54, 140, on ? "HIGH" : "LOW", fc(on ? HI : LO), "start") + T(x + 14, 126, on ? "vezet" : "zár", fc(on ? HI : OFF), "start");
        // the capacitance of the line as a small bucket
        o += L([[236, 78], [236, 104]]) + L([[218, 104], [254, 104]], ON, 3) + L([[218, 111], [254, 111]], ON, 3) + L([[236, 111], [236, 140]]) + GND(236, 140) + T(262, 112, "a vonal", "", "start") + T(262, 128, "kapacitása", "", "start");
        if (on) o += FLOW([[x, 20], [x, 174]], s) + (u < 0.3 ? FLOW([[236, 100], [236, 78], [x, 78], [x, 174]], s, { v: 130, k: 1 - (u - 0.25) / 0.05 }) : "");
        else if (u >= 0.6 && v < 0.97) o += FLOW([[x, 20], [x, 78], [236, 78], [236, 100]], s, { k: 1.15 - v });
        return o + SCOPE(66, 214, 262, 54, [["gate", (q) => q >= 0.25 && q < 0.6 ? 1 : 0, ELE], ["vonal", this.line, HI]], u) + T(326, 326, "idő", MUT, "end");
      } },
    // Two open-drain outputs on one line
    wiredand: { h: 272, secs: 14, still: 0.62, label: "Huzalozott ÉS: két open-drain kimenet közös vonalon. A vonal csak akkor HIGH, ha mindkettő elengedi.",
      steps: [[0, "Mindkettő elengedi. A felhúzó HIGH-on tartja a vonalat."], [0.25, "Az A lehúzza. Egyedül is elég: a vonal LOW."], [0.5, "Mindkettő lehúzza. Nincs belőle baj, a vonal továbbra is LOW."], [0.75, "Csak a B húzza. A vonal még mindig LOW. Akkor lesz újra HIGH, ha ő is elengedi."]],
      draw(u, s) {
        const a = u >= 0.25 && u < 0.75, b = u >= 0.5, low = a || b, col = low ? LO : HI; let o = VCC(42, 18, "táp");
        o += L([[42, 18], [42, 28]]) + RES(42, 28) + L([[42, 56], [42, 76], [326, 76]], col, 4) + T(326, 66, "vonal: " + (low ? "LOW = 0" : "HIGH = 1"), fc(col), "end") + T(56, 47, "közös felhúzó", "", "start");
        [[134, a, "A"], [250, b, "B"]].forEach((q) => { o += L([[q[0], 76], [q[0], 92]], col) + DOT(q[0], 76, col) + NFET(q[0], 122, q[1]) + L([[q[0], 152], [q[0], 164]]) + GND(q[0], 164) + T(q[0] - 48, 128, q[2], B + "font-size:16px;") + T(q[0], 192, q[1] ? "lehúzza" : "elengedi", q[1] ? fc(LO) : MUT); if (q[1]) o += FLOW([[42, 20], [42, 76], [q[0], 76], [q[0], 162]], s); });
        [["0", "0"], ["0", "1"], ["1", "0"], ["1", "1"]].forEach((q, i) => { const cur = (q[0] === "0") === a && (q[1] === "0") === b, x = 26 + i * 76, r = q[0] === "1" && q[1] === "1" ? "1" : "0"; o += R(x, 204, 70, 58, cur ? "var(--accent)" : "var(--border)", cur ? "var(--soft)" : null, 8, cur ? 3 : 1.5) + T(x + 35, 225, "A=" + q[0] + " B=" + q[1]) + T(x + 35, 251, r, fc(r === "1" ? HI : LO) + "font-size:18px;"); });
        return o;
      } },
    // Totem-pole / push-pull output
    totem: { h: 318, secs: 13, still: 0.2, label: "Totem-pole kimenet: felváltva a felső és az alsó tranzisztor vezet. Átváltáskor egy pillanatra mindkettő.",
      steps: [[0, "A gate LOW. A felső, P-csatornás FET vezet, és a tápról feltölti a vonalat: HIGH."], [0.4, "Átváltás! Egy pillanatra mindkettő vezet, az áram a tápról egyenesen a földre fut. Ez az áramtüske."], [0.5, "A gate HIGH. Most az alsó, N-csatornás FET vezet, és kisüti a vonalat: LOW."], [0.9, "Vissza: megint egy rövid áramtüske, és kezdődik elölről."]],
      line: (u) => { const w = (q) => 1 - Math.exp(-q / 0.018); return u < 0.45 ? w(u + 0.05) : u < 0.95 ? 1 - w(u - 0.45) : w(u - 0.95); },
      draw(u, s) {
        const p = u < 0.5 || u >= 0.9, n = u >= 0.4 && u < 1 && !(u > 0.985), both = p && n && (u < 0.5 || u >= 0.9), v = this.line(u), x = 170, col = v > 0.6 ? HI : v < 0.4 ? LO : CUR, gh = u >= 0.45 && u < 0.95; let o = VCC(x, 16, "táp");
        o += L([[x, 16], [x, 30]]) + PFET(x, 60, p) + L([[x, 90], [x, 114]], col) + NFET(x, 144, n) + L([[x, 174], [x, 188]]) + GND(x, 188) + L([[x, 102], [300, 102]], col, 4) + DOT(x, 102, col) + T(326, 92, "kimenet: " + (v > 0.6 ? "HIGH" : "LOW"), fc(col), "end") + L([[36, 102], [108, 102]], gh ? HI : LO) + L([[132, 60], [108, 60], [108, 144], [132, 144]], gh ? HI : LO) + DOT(108, 102, gh ? HI : LO) + T(36, 92, "gate: " + (gh ? "HIGH" : "LOW"), fc(gh ? HI : LO), "start") + T(x + 12, 58, p ? "vezet" : "zár", fc(p ? HI : OFF), "start") + T(x + 12, 152, n ? "vezet" : "zár", fc(n ? HI : OFF), "start") + T(120, 34, "P", B) + T(120, 172, "N", B);
        o += L([[280, 102], [280, 126]]) + L([[264, 126], [296, 126]], ON, 3) + L([[264, 133], [296, 133]], ON, 3) + L([[280, 133], [280, 156]]) + GND(280, 156);
        if (both) o += FLOW([[x, 18], [x, 186]], s, { v: 170, gap: 11, r: 4.4, col: BAD }) + T(30, 190, "áramtüske!", fc(BAD) + "font-size:15px;", "start");
        else if (p) o += FLOW([[x, 18], [x, 102], [280, 102], [280, 122]], s, { k: u < 0.2 ? 1 - u * 4 : u > 0.985 ? 1 : 0.2 }); else o += FLOW([[280, 122], [280, 102], [x, 102], [x, 186]], s, { k: u < 0.7 ? 1 - (u - 0.5) * 4 : 0.2 });
        return o + SCOPE(76, 216, 252, 34, [["kimenet", this.line, HI], ["tápáram", (q) => (q >= 0.4 && q < 0.5) || (q >= 0.9 && q < 0.985) ? 1 : q < 0.2 ? 0.35 - q * 1.7 : 0.02, BAD]], u) + T(326, 304, "idő", MUT, "end");
      } },
    // Two tri-state outputs take turns
    tristate: { h: 262, secs: 14, still: 0.15, label: "Két tri-state kimenet közös vonalon: egyszerre csak az egyik van engedélyezve, a másik leválik.",
      steps: [[0, "OE1 = 1: az A beszél, a B le van választva. A vonalon az A bitjei látszanak."], [0.42, "Egyik sincs engedélyezve. Senki sem hajtja a vonalat: lebeg, a szintje bizonytalan."], [0.55, "OE2 = 1: most a B beszél, az A hallgat. Ugyanaz a vezeték, másik gazda."], [0.95, "Csere előtt megint mindkettő elengedi. Így sosem ütköznek."]],
      draw(u, s) {
        const a = u < 0.42, b = u >= 0.55 && u < 0.95, bit = (q) => Math.floor(q * 100 / 7) % 2 === 0 ? 1 : 0, v = a ? bit(u) : b ? bit(u + 0.03) : null, col = v === null ? OFF : v ? HI : LO; let o = L([[24, 84], [316, 84]], col, v === null ? 2.5 : 4.5, v === null ? "stroke-dasharray:6 5;" : "") + T(170, 72, "közös vonal: " + (v === null ? "lebeg" : v ? "HIGH" : "LOW"), fc(col));
        [[84, a, "A", "OE1", bit(u)], [256, b, "B", "OE2", bit(u + 0.03)]].forEach((q) => {
          const on = q[1], c = on ? (q[4] ? HI : LO) : OFF, x = q[0];
          o += `<g style="opacity:${on ? 1 : 0.5}">` + R(x - 46, 128, 92, 84, on ? "var(--accent)" : OFF, on ? "var(--soft)" : null, 10, on ? 3 : 2) + T(x, 152, q[2], B + "font-size:18px;") + T(x, 174, on ? "küldi: " + q[4] : "hallgat", on ? fc(c) : MUT) + T(x, 198, q[3] + " = " + (on ? 1 : 0), B) + "</g>";
          o += on ? L([[x, 128], [x, 84]], c, 4) + DOT(x, 84, c) : L([[x, 128], [x, 116]], OFF) + L([[x, 116], [x + 16, 98]], OFF, 3) + DOT(x, 92, OFF, 3) + L([[x, 92], [x, 84]], OFF);
          if (on) o += FLOW(q[4] ? [[x, 124], [x, 84], [170, 84]] : [[170, 84], [x, 84], [x, 124]], s, { v: 60 });
        });
        return o + T(170, 244, v === null ? "senki sem beszél" : "egyszerre csak egy beszél", v === null ? fc(BAD) : MUT) + R(118, 18, 104, 30, OFF, null, 15) + T(170, 38, "vevő: " + (v === null ? "?" : v), B);
      } },
    // NPN level shifter 3,3 V -> 5 V
    npnshift: { h: 322, secs: 12, still: 0.3, label: "Tranzisztoros szintillesztő: a 3,3 V-os bemenet kapcsolja a tranzisztort, a kimenet 0 és 5 V között vált, fordítva.",
      steps: [[0, "Bemenet LOW: nincs bázisáram, a tranzisztor zár. A felhúzó 5 V-ra emeli a kimenetet."], [0.5, "Bemenet HIGH, 3,3 V: a kis bázisáram kinyitja a tranzisztort. Az lehúzza a kimenetet, tehát LOW."]],
      draw(u, s) {
        const on = u >= 0.5, x = 204, v = on ? Math.exp(-(u - 0.5) / 0.008) : 1 - Math.exp(-u / 0.05), c = v > 0.6 ? HI : v < 0.3 ? LO : CUR; let o = VCC(x, 18, "+5 V", "l");
        o += L([[x, 18], [x, 28]]) + RES(x, 28) + T(x + 13, 47, "10 kΩ", "", "start") + L([[x, 56], [x, 94]], c) + L([[x, 78], [322, 78]], c, 4) + DOT(x, 78, c) + T(326, 68, "ki: " + (on ? "LOW, kb. 0,1 V" : "HIGH, 5 V"), fc(c), "end") + NPN(x, 124, on) + L([[x, 154], [x, 172]]) + GND(x, 172) + L([[20, 124], [86, 124]], on ? HI : LO, 4) + RESH(86, 124) + L([[114, 124], [166, 124]], on ? HI : LO) + T(100, 146, "10 kΩ") + T(20, 112, "be: " + (on ? "HIGH, 3,3 V" : "LOW, 0 V"), fc(on ? HI : LO), "start") + T(x + 12, 130, on ? "vezet" : "zár", fc(on ? HI : OFF), "start");
        if (on) o += FLOW([[20, 124], [186, 124], [x, 141], [x, 170]], s, { gap: 30, r: 2.8, col: ELE }) + FLOW([[x, 20], [x, 107], [186, 118], [186, 130], [x, 141], [x, 170]], s);
        else if (v < 0.95) o += FLOW([[x, 20], [x, 78], [320, 78]], s, { k: 1.1 - v });
        return o + SCOPE(76, 206, 250, 52, [["3,3 V-os be", (q) => q >= 0.5 ? 0.66 : 0, ELE], ["5 V-os ki", (q) => q >= 0.5 ? Math.exp(-(q - 0.5) / 0.008) : 1 - Math.exp(-q / 0.05), HI]], u).replace(/3,3 V-os be/, "be").replace(/5 V-os ki/, "ki") + T(326, 318, "idő", MUT, "end");
      } },
    // Zener diode as an overflow
    zener: { h: 316, secs: 12, still: 0.42, label: "Zener-diódás szintillesztő: a bemenet 0 és 5 V között változik, a kimenet 3,3 V-nál megáll.",
      steps: [[0, "A bemenet emelkedik 0-ról. A dióda zár, a kimenet követi a bemenetet."], [0.23, "A kimenet elérte a 3,3 V-ot: a Zener-dióda letör, és vezetni kezd. A fölösleg a földbe folyik."], [0.35, "A bemenet 5 V, a kimenet mégis 3,3 V marad. A különbség, 1,7 V, az ellenállásra jut."], [0.65, "A bemenet csökken. 3,3 V alatt a dióda újra zár."]],
      vin: (u) => u < 0.35 ? 5 * u / 0.35 : u < 0.62 ? 5 : u < 0.92 ? 5 * (0.92 - u) / 0.3 : 0,
      draw(u, s) {
        const vi = this.vin(u), vo = Math.min(3.3, vi), on = vi > 3.32, n = (v) => v.toFixed(1).replace(".", ","); let o = L([[20, 60], [116, 60]], CUR, 3) + RESH(116, 60) + T(130, 42, "10 kΩ") + L([[144, 60], [318, 60]], HI, 3) + DOT(206, 60, HI) + DIODE(206, 142, 62, on, true) + L([[206, 142], [206, 150]]) + GND(206, 150);
        o += T(20, 48, "be: " + n(vi) + " V", fc(CUR) + "font-size:15px;", "start") + T(322, 48, "ki: " + n(vo) + " V", fc(HI) + "font-size:15px;", "end") + T(224, 100, on ? "letörésben vezet" : "zár", fc(on ? HI : OFF), "start") + T(224, 117, "3,3 V-os Zener", MUT, "start") + T(130, 86, on ? n(vi - 3.3) + " V" : "", MUT);
        o += FLOW([[20, 60], [206, 60], [206, 148]], s, { k: on ? 0.4 + (vi - 3.3) / 2.6 : 0 });
        const Y = (v) => 300 - v * 22; o += L([[52, Y(5.3)], [52, Y(0)], [328, Y(0)]], OFF, 1.5) + [0, 3.3, 5].map((v) => T(46, Y(v) + 5, v ? n(v) : "0", MUT, "end")).join("") + L([[52, Y(3.3)], [328, Y(3.3)]], HI, 1.2, "stroke-dasharray:5 4;"); const P = [], Q = []; for (let k = 0; k <= 100; k++) { const x = 52 + 276 * k / 100, v = this.vin(k / 100); P.push([x, Y(v)]); Q.push([x, Y(Math.min(3.3, v)) + 1]); }
        o += L(P, CUR, 2, "stroke-dasharray:4 3;") + L(Q, HI, 3) + DOT(52 + 276 * u, Y(vi), CUR, 4.5) + DOT(52 + 276 * u, Y(vo), HI, 4.5) + T(328, Y(0) + 14, "idő", MUT, "end");
        return o;
      } },
    // Two-way MOSFET level shifter
    bidir: { h: 300, secs: 18, still: 0.4, label: "Kétirányú MOSFET-es szintillesztő három állapota: senki sem húz le, a 3,3 V-os oldal húz le, az 5 V-os oldal húz le.",
      steps: [[0, "Senki sem húz le. A source is 3,3 V-on van, tehát VGS = 0: a FET zár. Mindkét oldal a saját HIGH szintjén áll."], [0.28, "A 3,3 V-os oldal lehúzza a vonalat. A source 0 V, így VGS = 3,3 V: a FET kinyit, és az 5 V-os oldalt is lehúzza."], [0.58, "Most az 5 V-os oldal húz le. Először a testdióda nyit ki, és a source-ot kb. 0,7 V-ra viszi."], [0.68, "A source leesett, ezért VGS megnőtt: a csatorna is kinyit. Mindkét oldal LOW."], [0.92, "Mindenki elengedi. A két felhúzó visszaviszi az oldalakat 3,3 és 5 V-ra."]],
      draw(u, s) {
        const l = u >= 0.28 && u < 0.52, r = u >= 0.58 && u < 0.92, dio = u >= 0.58 && u < 0.68, ch = l || (r && !dio), up = (t0, k) => 1 - Math.exp(-(u - t0) / k), vl = l ? 0 : dio ? 0.7 : r ? 0 : u >= 0.92 ? 3.3 * up(0.92, 0.02) : u >= 0.52 && u < 0.58 ? 3.3 * up(0.52, 0.014) : 3.3, vr = l || r ? 0 : u >= 0.92 ? 5 * up(0.92, 0.02) : u >= 0.52 && u < 0.58 ? 5 * up(0.52, 0.014) : 5, n = (v) => v.toFixed(1).replace(".", ","), cl = vl > 2 ? HI : LO, cr = vr > 3 ? HI : LO, y = 132; let o = VCC(56, 18, "3,3 V") + VCC(284, 18, "5 V", "l");
        o += L([[56, 18], [56, 38]]) + RES(56, 38) + L([[56, 66], [56, y]], cl) + L([[284, 18], [284, 38]]) + RES(284, 38) + L([[284, 66], [284, y]], cr) + L([[14, y], [140, y]], cl, 4) + L([[200, y], [326, y]], cr, 4) + DOT(56, y, cl) + DOT(284, y, cr);
        const c = ch ? HI : OFF; // FET lying down: source left, drain right, gate on top
        o += L([[140, y], [152, y], [152, 112]], c) + L([[200, y], [188, y], [188, 112]], c) + (ch ? L([[148, 112], [192, 112]], c, 4) : [152, 170, 188].map((x) => L([[x - 6, 112], [x + 6, 112]], c, 3)).join("")) + L([[152, 105], [188, 105]], c, 3) + L([[170, 105], [170, 74]], ON) + T(170, 66, "gate: 3,3 V", B) + T(134, 122, "S", B) + T(206, 122, "D", B);
        o += L([[146, y], [146, 160], [160, 160]], dio ? HI : OFF) + L([[180, 160], [194, 160], [194, y]], dio ? HI : OFF) + `<polygon points="160,151 160,169 178,160" style="fill:${dio ? HI : OFF}"/>` + L([[179, 151], [179, 169]], dio ? HI : OFF, 3) + T(170, 186, "testdióda", dio ? fc(HI) : MUT);
        [[30, l, "3,3 V-os oldal", 14], [310, r, "5 V-os oldal", 326]].forEach((q, i) => { o += L([[q[0], y], [q[0], 158]], q[1] ? LO : ON) + (q[1] ? L([[q[0], 158], [q[0], 186]], LO, 4) : L([[q[0], 186], [q[0] + (i ? -14 : 14), 162]], ON, 3)) + DOT(q[0], 158) + DOT(q[0], 186) + L([[q[0], 186], [q[0], 196]]) + GND(q[0], 196) + T(q[3], 226, q[2], B, i ? "end" : "start") + T(q[3], 243, q[1] ? "lehúzza" : "elengedi", q[1] ? fc(LO) : MUT, i ? "end" : "start"); });
        o += T(96, 122, n(vl) + " V", fc(cl) + "font-size:15px;") + T(250, 122, n(vr) + " V", fc(cr) + "font-size:15px;");
        if (l) o += FLOW([[56, 20], [56, y], [30, y], [30, 194]], s) + FLOW([[284, 20], [284, y], [188, y], [188, 112], [152, 112], [152, y], [30, y], [30, 194]], s);
        if (r) o += FLOW([[284, 20], [284, y], [310, y], [310, 194]], s) + FLOW(dio ? [[56, 20], [56, y], [146, y], [146, 160], [194, 160], [194, y], [310, y], [310, 194]] : [[56, 20], [56, y], [152, y], [152, 112], [188, 112], [188, y], [310, y], [310, 194]], s);
        return o + R(96, 258, 148, 32, ch ? HI : OFF, null, 16) + T(170, 279, "VGS = " + n(3.3 - vl) + " V: " + (ch ? "vezet" : dio ? "kinyit" : "zár"), fc(ch || dio ? HI : ON));
      } },
    // Schmitt trigger against a plain input
    schmitt: { h: 292, secs: 16, still: 0.99, label: "Zajos, lassú jel: a sima bemenet többször átvált, a két küszöbű Schmitt-trigger csak egyszer oda és egyszer vissza.",
      steps: [[0, "A jel lassan emelkedik, és közben remeg."], [0.2, "Az egyetlen küszöb körül a sima bemenet össze-vissza kapcsol. A Schmitt-trigger még vár."], [0.3, "A jel átlépte a felső küszöböt: a Schmitt-trigger most vált 1-re. Egyszer."], [0.7, "Lefelé menet a sima bemenet megint hibázik. A Schmitt-trigger csak az alsó küszöbnél vált 0-ra."]],
      sig: (u) => { const t = u < 0.5 ? u / 0.5 : (1 - u) / 0.5, base = clamp((t - 0.08) / 0.84, 0, 1); return clamp(base + (Math.sin(u * 260) * 0.055 + Math.sin(u * 413 + 1) * 0.045), 0, 1); },
      draw(u) {
        if (!this.tab) { const N = 280, hi = 0.64, lo = 0.36; let q = 0; this.tab = { N, v: [], p: [], q: [], n: 0 }; for (let i = 0; i <= N; i++) { const v = this.sig(i / N), p = v > 0.5 ? 1 : 0; if (v > hi) q = 1; else if (v < lo) q = 0; if (i && p !== this.tab.p[i - 1]) this.tab.n++; this.tab.v.push(v); this.tab.p.push(p); this.tab.q.push(q); } }
        const G = this.tab, X = (i) => 60 + 268 * i / G.N, k = Math.round(u * G.N), Y = (v) => 148 - v * 128, cnt = (a) => { let c = 0; for (let i = 1; i <= k; i++) if (a[i] !== a[i - 1]) c++; return c; }; let o = R(60, Y(0.64), 268, Y(0.36) - Y(0.64), "none", "var(--soft)", 0, 0);
        o += L([[60, Y(0.64)], [328, Y(0.64)]], HI, 1.5) + L([[60, Y(0.36)], [328, Y(0.36)]], HI, 1.5) + L([[60, Y(0.5)], [328, Y(0.5)]], BAD, 1.5, "stroke-dasharray:5 4;") + T(54, Y(0.64) + 4, "VT+", fc(HI), "end") + T(54, Y(0.36) + 6, "VT−", fc(HI), "end");
        o += L(G.v.map((v, i) => [X(i), Y(v)]), "var(--border)", 1.5) + L(G.v.slice(0, k + 1).map((v, i) => [X(i), Y(v)]), ELE, 2) + DOT(X(k), Y(G.v[k]), ELE, 5.5);
        [[G.p, 178, BAD, "sima"], [G.q, 236, HI, "Schmitt"]].forEach((q) => { const yy = (v) => q[1] + 26 - v * 24, P = []; for (let i = 0; i <= k; i++) { if (i && q[0][i] !== q[0][i - 1]) P.push([X(i), yy(q[0][i - 1])]); P.push([X(i), yy(q[0][i])]); } o += L([[60, yy(0)], [328, yy(0)]], "var(--border)", 1) + (P.length > 1 ? L(P, q[2], 2.5) : "") + T(54, q[1] + 18, q[3], fc(q[2]), "end") + T(328, q[1] - 4, cnt(q[0]) + " váltás", fc(q[2]), "end"); });
        return o;
      } }
  };

  // ---------- player ----------
  const find = (own, n) => (own && own[n]) || lib[n];
  const svg = (o, u, s) => `<svg viewBox="0 0 340 ${o.h}" role="img" aria-label="${o.label}" style="display:block;width:100%;max-width:460px;margin:0 auto">${o.draw(u, s)}</svg>`;
  function html(name, cap, own) { const o = find(own, name); return `<div class="loop-fig" data-loop="${name}">${svg(o, o.still || 0, 0.2)}<p data-cap>${cap || ""}</p></div>`; }
  const calm = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function view(host, o, onUse) {
    const pic = host.querySelector("svg"), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
    const bar = el("div", "loop-bar"), say = el("p", "loop-say"), play = el("button", "loop-play"); play.type = "button"; bar.append(play);
    const ends = o.steps.map((q, i) => (o.steps[i + 1] || [1])[0]), at = (u) => { let k = 0; o.steps.forEach((q, i) => { if (u >= q[0]) k = i; }); return k; };
    let run = !calm(), hold = -1, u = run ? 0 : o.still || 0, s = 0, last = 0, raf = 0, seen = false, step = -1;
    const nb = o.steps.map((q, i) => { const b = el("button", "loop-step", String(i + 1)); b.type = "button"; b.setAttribute("aria-label", i + 1 + ". lépés: " + q[1]); b.addEventListener("click", () => { if (onUse) onUse(); say.setAttribute("aria-live", "polite"); if (hold === i) { hold = -1; } else { hold = i; u = q[0] + (calm() ? (ends[i] - q[0]) * 0.6 : 0); } if (!calm()) run = true; paint(); kick(); }); bar.append(b); return b; });
    play.addEventListener("click", () => { if (onUse) onUse(); say.setAttribute("aria-live", "off"); if (hold >= 0) { hold = -1; run = true; } else run = !run; paint(); kick(); });
    function paint() {
      const k = at(Math.min(u, 0.9999)); pic.innerHTML = o.draw(Math.min(u, 0.9999), s);
      if (k !== step) { step = k; say.textContent = k + 1 + ". " + o.steps[k][1]; }
      nb.forEach((b, i) => { b.setAttribute("aria-pressed", String(i === hold)); b.classList.toggle("is-now", i === k); });
      play.textContent = hold >= 0 ? "▶ Végig" : run ? "⏸ Állj" : "▶ Indítás";
    }
    function frame(t) {
      raf = 0; if (!run || !seen || document.hidden) { last = 0; return; }
      const d = last ? Math.min(0.08, (t - last) / 1000) : 0; last = t; s += d; u += d / o.secs;
      if (hold >= 0) { const a = o.steps[hold][0], b = ends[hold]; if (u >= b - 0.001) u = b - a > 0.12 ? a : a; } else if (u >= 1) u -= 1;
      paint(); raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && run && seen) { last = 0; raf = requestAnimationFrame(frame); } }
    host.append(say, bar); const cap = host.querySelector("[data-cap]"); if (cap) host.append(cap);
    const io = window.IntersectionObserver ? new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; kick(); }, { rootMargin: "60px" }) : null; if (io) io.observe(host); else seen = true;
    const wake = () => kick(); document.addEventListener("visibilitychange", wake); paint(); kick();
    return { stop() { cancelAnimationFrame(raf); run = false; if (io) io.disconnect(); document.removeEventListener("visibilitychange", wake); } };
  }
  function mount(root, own, onUse) {
    const V = []; root.querySelectorAll("[data-loop]").forEach((h) => { const o = find(own, h.dataset.loop); if (o) V.push(view(h, o, onUse)); });
    return () => V.forEach((v) => v.stop());
  }
  window.Loop = { html, mount, lib, kit };
})();

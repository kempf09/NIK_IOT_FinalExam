// Áttekintés (overview dashboard).
(function () {
  "use strict";
  const { SY, el, fmtMin, pct, moduleOf, topicStatus, sectionsDone } = Study;
  const $ = (id) => document.getElementById(id);
  const SVGNS = "http://www.w3.org/2000/svg";
  const DOW = ["V", "H", "K", "Sze", "Cs", "P", "Szo"];
  const MONTHS = ["jan.", "febr.", "márc.", "ápr.", "máj.", "jún.", "júl.", "aug.", "szept.", "okt.", "nov.", "dec."];

  function svg(tag, attrs, text) {
    const e = document.createElementNS(SVGNS, tag);
    for (const k of Object.keys(attrs || {})) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Open/closed state of the folds is a small UI preference, kept apart from the tracker data.
  const FOLDS = "nikiot.folds";
  let open = {};
  try { open = JSON.parse(localStorage.getItem(FOLDS)) || {}; } catch (e) { /* storage blocked or unreadable */ }
  if (typeof open !== "object" || Array.isArray(open)) open = {};
  function rememberFold(d) {
    d.open = open[d.id] === true;
    d.addEventListener("toggle", () => {
      open[d.id] = d.open;
      try { localStorage.setItem(FOLDS, JSON.stringify(open)); } catch (e) { /* storage blocked */ }
    });
  }

  function tiles(sum) {
    const data = [
      ["Ma", fmtMin(sum.today)],
      ["Ezen a héten", fmtMin(sum.week)],
      ["Összesen", fmtMin(sum.all)],
      ["Kvíz pontosság", sum.quizTotal ? pct(sum.quizAccuracy) : "–"],
    ];
    $("tiles").replaceChildren(...data.map(([k, v]) => el("div", null, el("dt", { text: k }), el("dd", { text: v }))));
  }

  // The topic to continue: the one opened last on this device, else the most studied unfinished one,
  // else the first unfinished one. Null when every topic is finished.
  function nextTopic(sum) {
    const isOpen = (t) => moduleOf(t.id) && topicStatus(t.id, sum).key !== "done";
    const from = SY.topics.findIndex((t) => t.id === Study.getLastTopic());
    if (from >= 0) return SY.topics.slice(from).concat(SY.topics.slice(0, from)).find(isOpen) || null;
    const secs = (t) => (sum.perTopic[t.id] || { seconds: 0 }).seconds;
    return SY.topics.filter(isOpen).sort((a, b) => secs(b) - secs(a) || a.n - b.n)[0] || null;
  }

  function bar(done, total) {
    return el("span", { class: "meter", "aria-hidden": "true" }, el("span", { style: "width:" + (total ? done / total * 100 : 0) + "%" }));
  }

  let resumeSig = "";
  function resume(sum) {
    let done = 0, total = 0;
    SY.topics.forEach((t) => { const s = sectionsDone(t.id, sum); done += s.done; total += s.total; });
    if (!total) return; // modules are still loading
    const t = nextTopic(sum);
    const started = done > 0 || sum.all >= 60;
    const facts = [done + " / " + total + " fejezet kész"];
    if (sum.today >= 60) facts.push("ma " + fmtMin(sum.today));
    if (sum.streak > 1) facts.push(sum.streak + " napja minden nap");
    const sig = [t && t.id, started, facts.join()].join("|");
    if (sig === resumeSig) return;
    resumeSig = sig;
    const focused = document.activeElement && document.activeElement.id === "resume-link";
    $("resume").replaceChildren(
      t ? el("a", { class: "resume-link", id: "resume-link", href: "topic.html?id=" + t.id },
        el("span", { class: "resume-text" },
          el("span", { class: "resume-kicker", text: started ? "Folytatás" : "Kezdés" }),
          el("span", { class: "resume-title", text: t.n + ". " + t.title })),
        el("span", { class: "chevron", "aria-hidden": "true" }))
        : el("p", { class: "resume-done", text: "Minden tétel kész. Ismételj a kártyákkal és a kvízzel!" }),
      bar(done, total),
      el("p", { class: "resume-facts", text: facts.join(" · ") }));
    if (focused) restoreFocus("resume-link");
  }

  let tipDate = "";
  function chart() {
    const days = Tracker.lastDays(14);
    const mins = days.map((d) => d.seconds / 60);
    const maxV = Math.max(10, ...mins);
    const step = maxV <= 30 ? 10 : maxV <= 90 ? 30 : maxV <= 240 ? 60 : 120;
    const top = Math.ceil(maxV / step) * step;
    const W = 340, H = 180, L = 30, R = 4, T = 16, B = 34;
    const pw = W - L - R, ph = H - T - B, slot = pw / days.length, bw = slot - 4;
    const total = Math.round(mins.reduce((a, b) => a + b, 0));
    const root = svg("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart", role: "img",
      "aria-label": "Oszlopdiagram: tanult percek naponta az utolsó 14 napban, összesen " + total + " perc. Részletek a táblázatban." });
    for (let v = 0; v <= top; v += step) {
      const y = T + ph - (v / top) * ph;
      root.append(svg("line", { x1: L, x2: W - R, y1: y, y2: y, class: v ? "grid" : "axis" }));
      root.append(svg("text", { x: L - 4, y: y + 3.5, class: "tick", "text-anchor": "end" }, String(v)));
    }
    root.append(svg("text", { x: 2, y: 9, class: "tick" }, "perc"));
    const best = mins.indexOf(Math.max(...mins));
    days.forEach((d, i) => {
      const m = mins[i];
      const x = L + i * slot + 2;
      const h = (m / top) * ph;
      const isToday = i === days.length - 1;
      const g = svg("g", { class: "bar-g" + (isToday ? " today" : ""), "data-date": d.date });
      const label = `${d.d.getFullYear()}. ${MONTHS[d.d.getMonth()]} ${d.d.getDate()}. (${DOW[d.d.getDay()]}): ${Math.round(m)} perc`;
      g.append(svg("title", {}, label));
      // invisible hit target larger than the bar
      g.append(svg("rect", { x: x - 2, y: T, width: slot, height: ph, class: "hit" }));
      if (h > 0) {
        const hh = Math.max(h, 2), r = Math.min(4, bw / 2, hh);
        const y0 = T + ph, y1 = y0 - hh;
        g.append(svg("path", { class: "bar", d: `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + bw - r}Q${x + bw},${y1} ${x + bw},${y1 + r}V${y0}Z` }));
      }
      if (m >= 1 && (i === best || isToday)) g.append(svg("text", { x: x + bw / 2, y: T + ph - h - 4, class: "val", "text-anchor": "middle" }, String(Math.round(m))));
      g.append(svg("text", { x: x + bw / 2, y: H - B + 14, class: "tick" + (isToday ? " strong" : ""), "text-anchor": "middle" }, String(d.d.getDate())));
      g.append(svg("text", { x: x + bw / 2, y: H - B + 27, class: "tick", "text-anchor": "middle" }, DOW[d.d.getDay()]));
      root.append(g);
    });
    const wrap = $("chart");
    // The selected day survives the periodic re-render.
    const sel = root.querySelector('.bar-g[data-date="' + tipDate + '"] title');
    const tip = el("p", { class: "chart-tip", "aria-live": "polite", text: sel ? sel.textContent : "Koppints egy oszlopra a pontos értékért." });
    root.addEventListener("click", (e) => {
      const g = e.target.closest(".bar-g");
      if (!g) return;
      tipDate = g.getAttribute("data-date");
      tip.textContent = g.querySelector("title").textContent;
    });
    wrap.replaceChildren(root, tip);

    const tb = $("chart-table").tBodies[0];
    tb.replaceChildren(...days.slice().reverse().map((d, i) =>
      el("tr", null, el("td", { text: `${MONTHS[d.d.getMonth()]} ${d.d.getDate()}. (${DOW[d.d.getDay()]})` }), el("td", { text: String(Math.round(mins[days.length - 1 - i])) }))));
  }

  let lastSig = "";
  function topicsList(sum) {
    // Skip rebuilding (and losing focus) when nothing visible changed.
    const sig = JSON.stringify(SY.topics.map((t) => [sectionsDone(t.id, sum), topicStatus(t.id, sum).key, !!(sum.perTopic[t.id] || {}).confident]));
    if (sig === lastSig) return;
    lastSig = sig;
    $("foot-term").textContent = SY.term || "";
    const wrap = $("subjects");
    const focusId = wrap.contains(document.activeElement) ? document.activeElement.id : "";
    wrap.replaceChildren(...SY.subjects.map((sub) => {
      const topics = sub.topics.map((n) => SY.topics.find((x) => x.n === n)).filter(Boolean);
      let done = 0, total = 0, ready = 0;
      const list = el("ul", { class: "topic-list" }, ...topics.map((t) => {
        const st = topicStatus(t.id, sum).key, sd = sectionsDone(t.id, sum);
        done += sd.done; total += sd.total; if (st === "done") ready++;
        // Untouched topics show no status at all; only progress is worth a mark.
        const mark = st === "none" ? "hamarosan" : st === "done" ? "✓ kész" : sd.done ? sd.done + " / " + sd.total : "";
        const sure = (sum.perTopic[t.id] || {}).confident;
        return el("li", null, el("a", { class: "topic-link", id: "link-" + t.id, href: "topic.html?id=" + t.id },
          el("span", { class: "topic-n", text: t.n + "." }),
          el("span", { class: "topic-title" }, t.title, sure ? el("span", { class: "topic-sure", text: "Magabiztos" }) : null),
          mark ? el("span", { class: "topic-mark" + (st === "done" ? " is-done" : ""), text: mark }) : null));
      }));
      const d = el("details", { class: "fold subject", id: "fold-" + sub.id },
        el("summary", { id: "sum-" + sub.id },
          el("span", { class: "subject-head" },
            el("h3", { text: sub.title }),
            el("span", { class: "subject-meta", text: ready + " / " + topics.length + " tétel kész" }),
            bar(done, total))),
        list);
      rememberFold(d);
      return d;
    }));
    restoreFocus(focusId);
  }

  function restoreFocus(id) {
    const e = id && document.getElementById(id);
    if (e) e.focus({ preventScroll: true });
  }

  function devices() {
    const name = $("device-name");
    if (document.activeElement !== name) name.value = Tracker.deviceName;
    const list = Tracker.getDevices();
    $("devices").hidden = list.length < 2; // the list only says something once a second device was imported
    $("devices").replaceChildren(...list.map((d) => el("li", null,
      el("strong", { text: d.name }),
      document.createTextNode((d.me ? " (ez az eszköz)" : "") + (d.updated ? " · utoljára: " + new Date(d.updated).toLocaleString("hu-HU") : " · még nincs adat")))));
  }

  function render() {
    const sum = Tracker.getSummary();
    resume(sum);
    tiles(sum);
    chart();
    topicsList(sum);
    devices();
  }

  // Export / import
  $("export").addEventListener("click", () => {
    const blob = new Blob([Tracker.exportJSON()], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: "iot-tanulas-" + Tracker.dateKey(new Date()) + ".json" });
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    $("data-msg").textContent = "Exportálva. Nyisd meg az oldalt a másik eszközön, és importáld ezt a fájlt.";
  });
  $("import-file").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { $("data-msg").textContent = "A fájl túl nagy."; return; }
    f.text().then((txt) => {
      const r = Tracker.importJSON(txt);
      $("data-msg").textContent = r.ok
        ? "Importálva: " + r.replaced + " eszköz adata frissült" + (r.skipped ? ", " + r.skipped + " már naprakész volt." : ".")
        : "Nem sikerült importálni: " + r.error;
    });
  });
  $("device-name").addEventListener("change", (e) => Tracker.setDeviceName(e.target.value));

  // Re-render on data change, at most every 5 s while studying (ticks) to keep it cheap.
  let pending = false;
  Tracker.onChange(() => { if (pending) return; pending = true; setTimeout(() => { pending = false; render(); }, 300); });

  ["fold-stats", "fold-data"].forEach((id) => rememberFold($(id)));
  Tracker.startSession("general");
  Study.storageNotice();
  Study.loadModules().then(render);
  render();
})();

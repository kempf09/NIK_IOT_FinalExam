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

  function tiles(sum) {
    let secDone = 0, secTotal = 0;
    SY.topics.forEach((t) => { const s = sectionsDone(t.id, sum); secDone += s.done; secTotal += s.total; });
    const data = [
      ["Ma", fmtMin(sum.today)],
      ["Ezen a héten", fmtMin(sum.week)],
      ["Összesen", fmtMin(sum.all)],
      ["Sorozat", sum.streak + " nap"],
      ["Fejezetek kész", secDone + " / " + secTotal],
      ["Kvíz pontosság", sum.quizTotal ? pct(sum.quizAccuracy) : "–", sum.quizTotal ? sum.quizScore + " / " + sum.quizTotal + " helyes" : "még nincs kitöltve"],
      ["Kártyák átnézve", String(sum.cardsReviewed)],
    ];
    $("tiles").replaceChildren(...data.map(([k, v, sub]) =>
      el("div", { class: "tile" }, el("span", { class: "tile-label", text: k }), el("span", { class: "tile-value", text: v }), sub ? el("span", { class: "tile-sub", text: sub }) : null)));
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
    const sig = JSON.stringify(SY.topics.map((t) => {
      const p = sum.perTopic[t.id];
      return [!!moduleOf(t.id), topicStatus(t.id, sum).key, sectionsDone(t.id, sum).done, (Study.levelProgress(t.id, sum) || []).map((x) => x.done), p ? [Math.floor(p.seconds / 60), p.quiz.length, p.confident] : 0];
    }));
    if (sig === lastSig) return;
    lastSig = sig;
    const loaded = SY.topics.filter((t) => moduleOf(t.id)).length;
    $("topics-hint").textContent = loaded + " / " + SY.topics.length + (loaded === SY.topics.length ? " tétel tananyaga elkészült." : " tételhez van már tananyag. A többi tétel oldalán a hivatalos kérdés olvasható.");
    $("foot-count").textContent = loaded + " / " + SY.topics.length + " tétel";
    $("foot-term").textContent = SY.term || "";
    const wrap = $("subjects");
    // Keep keyboard focus on the same control across the rebuild (e.g. after ticking "Magabiztos vagyok").
    const focusId = wrap.contains(document.activeElement) ? document.activeElement.id : "";
    wrap.replaceChildren(...SY.subjects.map((sub) => {
      const list = el("ul", { class: "topic-list" });
      sub.topics.forEach((n) => {
        const t = SY.topics.find((x) => x.n === n);
        if (!t) return;
        const p = sum.perTopic[t.id] || { seconds: 0, quiz: [], confident: false };
        const st = topicStatus(t.id, sum);
        const sd = sectionsDone(t.id, sum);
        const metaBits = [fmtMin(p.seconds)];
        if (sd.total) metaBits.push(sd.done + "/" + sd.total + " fejezet");
        const lp = Study.levelProgress(t.id, sum);
        if (lp) metaBits.push(lp.map((x) => x.letter + " " + x.done + "/" + x.total).join(" · "));
        if (p.quiz.length) {
          const best = Math.max(...p.quiz.map((r) => r.score / r.total));
          const last = p.quiz[p.quiz.length - 1];
          metaBits.push("kvíz: legjobb " + pct(best) + ", utolsó " + pct(last.score / last.total));
        }
        const link = el("a", { class: "topic-link", id: "link-" + t.id, href: "topic.html?id=" + t.id },
          el("span", { class: "topic-n", text: t.n + "." }),
          el("span", { class: "topic-main" },
            el("span", { class: "topic-title", text: t.title }),
            el("span", { class: "topic-meta", text: metaBits.join(" · ") })),
          el("span", { class: "pill pill-" + st.key, text: st.key === "none" ? "Hamarosan" : st.label }));
        if (sd.total) {
          link.append(el("span", { class: "mini-bar", "aria-hidden": "true" }, el("span", { style: "width:" + (sd.done / sd.total * 100) + "%" })));
        }
        const box = el("input", { type: "checkbox", id: "conf-" + t.id, checked: !!p.confident });
        box.addEventListener("change", () => { box.closest("li").classList.toggle("is-confident", box.checked); Tracker.setConfident(t.id, box.checked); });
        const conf = el("label", { class: "confident", for: "conf-" + t.id }, box, document.createTextNode("Magabiztos vagyok"));
        list.append(el("li", { class: p.confident ? "is-confident" : "" }, link, conf));
      });
      return el("section", { class: "subject" },
        el("h3", null, el("span", { class: "code", text: sub.code }), document.createTextNode(" " + sub.title)),
        list);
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
    $("devices").replaceChildren(...list.map((d) => el("li", null,
      el("strong", { text: d.name }),
      document.createTextNode((d.me ? " (ez az eszköz)" : "") + (d.updated ? " · utoljára: " + new Date(d.updated).toLocaleString("hu-HU") : " · még nincs adat")))));
  }

  function render() {
    const sum = Tracker.getSummary();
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

  Tracker.startSession("general");
  Study.storageNotice();
  Study.loadModules().then(render);
  render();
})();

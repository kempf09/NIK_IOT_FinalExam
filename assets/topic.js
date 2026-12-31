// Tétel oldal: topic.html?id=NN — official prompt, walkthrough renderer, flashcards and quiz for one topic.
// Implements docs/topic-module-spec.md: sections[{id,title,html,widget(el,ctx),keyPoints}], cards, quiz, sources.
(function () {
  // Phones: widget SVGs scale down with the screen, and their labels can end up at 5–7 px.
  // For each widget SVG, work out how wide it must be drawn for its smallest label to show at
  // MIN_LABEL_PX; if it is narrower than that, give it a min-width and let its parent scroll
  // sideways. On wide screens the condition is never met, so nothing changes there.
  const MIN_LABEL_PX = 10, MAX_GROWTH = 2.4;

  // Relative figure size: CSS (.fig) limits every drawing by its column AND by the height of the screen,
  // it only has to know the drawing's own proportions.
  const isFigure = (s) => s.viewBox && s.viewBox.baseVal && s.viewBox.baseVal.width >= 200;
  function sizeFigures(root) {
    root.querySelectorAll("svg").forEach((s) => {
      if (!isFigure(s)) return;
      if (s.getAttribute("role") === "img" && s.querySelector("[tabindex]")) s.setAttribute("role", "group"); // has parts to press
      s.querySelectorAll("[role=button][aria-label] text").forEach((t) => t.setAttribute("aria-hidden", "true")); // named by its label, the drawn text is hyphenated
      const v = s.viewBox.baseVal, key = v.width + "/" + v.height;
      if (s.dataset.fig === key) return;
      s.dataset.fig = key;
      s.classList.add("fig");
      s.style.setProperty("--w", v.width);
      s.style.setProperty("--h", v.height);
    });
  }
  // Wide screens: one drawing with controls is laid out side by side, so that both are visible at once (CSS: .fig-side).
  function sideBySide(widget) {
    const kids = (e) => [...e.children].filter((x) => x.tagName !== "STYLE");
    let box = widget;
    while (kids(box).length === 1 && kids(box)[0].tagName.toLowerCase() !== "svg") box = kids(box)[0];
    const holds = (x) => x.classList.contains("solid-box") || (x.tagName.toLowerCase() === "svg" ? isFigure(x) : !x.querySelector("button,input,select") && [...x.querySelectorAll("svg")].some(isFigure));
    // The closing note of a long model description folds away, so that it does not push the controls apart.
    const last = kids(box).pop();
    if (last && last.tagName === "P" && last.textContent.length > 170 && !last.closest("details")) {
      const d = el("details", { class: "fig-note" }, el("summary", { text: "Mit egyszerűsít az ábra?" }));
      last.before(d); d.append(last);
    }
    // Two drawings that follow each other are one figure.
    kids(box).forEach((x) => {
      const y = x.nextElementSibling;
      if (y && holds(x) && holds(y) && !x.classList.contains("fig-stack")) { const w = el("div", { class: "fig-stack" }); x.before(w); w.append(x, y); }
    });
    const all = kids(box), figs = all.filter(holds), one = figs.length === 1 && all.length > 2;
    const solid = one && figs[0].classList.contains("solid-box");
    const svg = one && !solid && (figs[0].tagName.toLowerCase() === "svg" ? figs[0] : figs[0].querySelector("svg"));
    const on = solid || one && svg.viewBox.baseVal.width <= 420;
    box.classList.toggle("fig-side", on);
    all.forEach((x) => x.classList.toggle("fig-main", on && x === figs[0]));
    // Below both columns: the note, long lists, and rows with many buttons (with their caption).
    const wide = all.map((x, i) => on && x !== figs[0] && (x.matches(".fig-note") || x.querySelectorAll("button").length > 10 || (/^[UO]L$/.test(x.tagName) && x.children.length > 6)));
    all.forEach((x, i) => { if (wide[i + 1] && !all[i + 1].matches(".fig-note") && x.tagName === "P") wide[i] = true; });
    const n = all.filter((x, i) => !wide[i]).length;
    let row = n + 2;
    all.forEach((x, i) => { x.classList.toggle("fig-wide", !!wide[i]); x.style.gridRow = wide[i] ? String(row++) : ""; });
    if (on) box.style.setProperty("--n", n);
  }
  function fitWidgetSvgs(root) {
    let queued = false;
    // The minimum width is stored on the SVG's scroll box as --svg-min (CSS: .svg-scroll > svg), not
    // on the SVG itself, so widgets that redraw by replacing the whole SVG keep the size with no flicker.
    // If the SVG shares its parent with controls, only the SVG is wrapped, so controls never scroll away.
    function fitOne(svg) {
      const vb = svg.viewBox && svg.viewBox.baseVal;
      if (!vb || vb.width < 200) return;
      const parent = svg.parentElement;
      if (!parent) return;
      if (parent.classList.contains("svg-scroll") && parent.dataset.vbw === String(vb.width)) return; // already sized
      if (parent.dataset.fitNone === String(vb.width)) return; // checked before: big enough already
      // A widget with its own sideways scroller (e.g. the I2C transaction builder) is left alone.
      if (!parent.classList.contains("svg-scroll") && /auto|scroll/.test(getComputedStyle(parent).overflowX)) { parent.dataset.fitNone = String(vb.width); return; }
      const own = parent.children.length === 1 && parent !== root;
      const avail = parent.clientWidth;
      if (!avail) return; // not laid out yet; try again on the next mutation
      let fmin = Infinity;
      svg.querySelectorAll("text").forEach((t) => {
        const f = parseFloat(getComputedStyle(t).fontSize); // in SVG user units
        if (f > 0 && f < fmin) fmin = f;
      });
      if (!isFinite(fmin)) return;
      const target = Math.min(Math.ceil(vb.width * MIN_LABEL_PX / fmin), Math.round(avail * MAX_GROWTH));
      const declared = parseFloat(svg.getAttribute("width")) || 0; // a widget that sets its own pixel width keeps it
      if (target <= Math.max(svg.getBoundingClientRect().width + 1, declared, avail)) {
        if (parent.dataset.vbw) { parent.classList.remove("svg-scroll"); parent.style.removeProperty("--svg-min"); delete parent.dataset.vbw; } // drawing changed: undo
        parent.dataset.fitNone = String(vb.width); return;
      }
      let box = parent;
      if (!own) {
        box = document.createElement("div");
        box.className = "svg-scroll-wrap";
        parent.insertBefore(box, svg);
        box.appendChild(svg);
      }
      box.classList.add("svg-scroll");
      box.dataset.vbw = String(vb.width);
      box.style.setProperty("--svg-min", target + "px");
    }
    function run() {
      queued = false;
      root.querySelectorAll("svg").forEach(fitOne);
      root.querySelectorAll(".svg-scroll-wrap").forEach((w) => { if (!w.firstElementChild) w.remove(); });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(run); } }
    const layout = () => { sizeFigures(root); sideBySide(root); };
    const mo = new MutationObserver(() => { layout(); queue(); });
    layout();
    mo.observe(root, { childList: true, subtree: true });
    queue();
    return () => mo.disconnect();
  }

  "use strict";
  const { LEVELS, levelRank, hasLevels, getLevelLimit, setLevelLimit, levelFilter, el, fmtMin, topicById, moduleOf, loadModules, itemsFor, flashcards, quiz } = Study;
  const $ = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const id = new URLSearchParams(location.search).get("id") || "";
  const topic = /^\d{2}$/.test(id) ? topicById(id) : null;

  if (!topic) {
    $("title").textContent = "Nincs ilyen tétel";
    $("prompt").hidden = true;
    document.querySelector(".topic-bar").hidden = true;
    $("content").append(el("p", { class: "hint" }, el("a", { href: "index.html", class: "block-link", text: "Vissza az áttekintéshez" })));
    Tracker.startSession("general");
    return;
  }

  Study.storageNotice();

  // ---------- header, prompt, confident ----------
  document.title = topic.n + ". " + topic.title + " – IoT záróvizsga";
  $("title").textContent = topic.n + ". " + topic.title;
  // One bullet per sentence of the official prompt, so each requirement is visible on its own.
  const sentences = topic.prompt.split(/(?<=[!?.])\s+(?=[A-ZÁÉÍÓÖŐÚÜŰ])/).filter(Boolean);
  $("prompt-list").replaceChildren(...sentences.map((s) => el("li", { text: s })));

  const conf = $("confident");
  conf.addEventListener("change", () => Tracker.setConfident(topic.id, conf.checked));

  function refreshBar() {
    const sum = Tracker.getSummary();
    const p = sum.perTopic[topic.id];
    conf.checked = !!(p && p.confident);
    $("topic-time").textContent = "Eddig " + fmtMin(p ? p.seconds : 0);
  }
  Tracker.onChange(refreshBar);
  refreshBar();
  Tracker.startSession(topic.id);
  Study.setLastTopic(topic.id);

  loadModules([topic.id]).then(() => {
    const mod = moduleOf(topic.id);
    if (!mod && Study.failed.has(topic.id)) { $("content").replaceChildren(Study.loadFailed()); return; }
    if (!mod) { renderSoon(); return; }
    render(mod);
  });

  function renderSoon() {
    $("prompt").open = true;
    $("content").replaceChildren(el("div", { class: "panel soon" },
      el("h3", { text: "Hamarosan" }),
      el("p", { text: "Ehhez a tételhez még nincs feldolgozott tananyag. Addig is a fenti hivatalos tételkérdés alapján készülhetsz; az itt töltött idő is beszámít a statisztikába." })));
  }

  // ---------- structure of a chapter: capital subheadings, frame around what the official question asks for ----------
  const OFFICIAL_MAP = (window.OFFICIAL || {})[topic.id];
  const headKey = (n) => n.textContent.replace(/[\u00ad\u2060]/g, "").replace(/\s+/g, " ").trim();
  function markOfficial(body, sectionId) {
    body.querySelectorAll("tr:first-child > th:first-child:empty").forEach((th) => th.append(el("span", { class: "visually-hidden", text: "Szempont" })));
    const map = OFFICIAL_MAP;
    if (!map) return;
    body.classList.add("is-structured");
    body.querySelectorAll("h3, h4").forEach((h) => {
      h.setAttribute("aria-level", "4"); // the chapter title is level 3
      // Capitals would change the meaning of units (mm, ms) and the spelling of IoT.
      h.innerHTML = h.innerHTML.replace(/IoT|HaLow|\d (?:mm|ms|s|kHz)\b/g, '<span class="as-is">$&</span>');
    });
    const blocks = [];
    [...body.children].forEach((n) => {
      if (/^H[34]$/.test(n.tagName) || !blocks.length) blocks.push({ key: /^H[34]$/.test(n.tagName) ? headKey(n) : "", nodes: [] });
      blocks[blocks.length - 1].nodes.push(n);
    });
    if (!map.some((m) => m.in[sectionId])) body.prepend(el("p", { class: "beyond", text: "Kiegészítés: a tételkérdés ezt nem kéri külön, de segít megérteni és alátámasztani a választ." }));
    let box = null, last = "";
    blocks.forEach((b) => {
      const qs = map.filter((m) => (m.in[sectionId] || []).includes(b.key)).map((m) => m.q), sig = qs.join("|");
      if (!qs.length) { box = null; last = ""; return; }
      if (!box || sig !== last) {
        const text = qs[0] === "*" ? "a teljes kérdés" : qs.map((q) => "„" + q + "”").join(", ");
        box = el("div", { class: "official", role: "group", "aria-label": "A tételkérdés része: " + text },
          el("p", { class: "official-tag" }, el("strong", { text: "Tételkérdés" }), " " + text));
        box.dataset.q = sig;
        b.nodes[0].before(box);
      }
      last = sig;
      box.append(...b.nodes);
    });
  }

  // ---------- module page ----------
  function render(mod) {
    // Order and grouping: subtopics of the topic (data/parts.js); the level is only a label and a filter.
    const PARTS = (window.PARTS || {})[topic.id] || [{ t: "Fejezetek", s: [] }];
    const known = mod.sections.filter((s) => s && typeof s.id === "string");
    const listed = [].concat(...PARTS.map((p) => p.s.map((id) => known.find((s) => s.id === id)).filter(Boolean)));
    const allSections = listed.concat(known.filter((s) => !listed.includes(s)));
    const partOf = (s) => PARTS.find((p) => p.s.includes(s.id)) || PARTS[PARTS.length - 1];
    const leveled = hasLevels(allSections);
    let limit = leveled ? getLevelLimit(topic.id) : "intenziv";
    const visibleSections = () => (leveled ? allSections.filter((s) => levelRank(s.level) <= levelRank(limit)) : allSections);
    let sections = visibleSections();
    const cards = itemsFor([topic.id], "cards");
    const qs = itemsFor([topic.id], "quiz");

    const tabs = [
      { key: "walk", label: "Végigvezetés" },
      { key: "cards", label: "Kártyák (" + cards.length + ")" },
      { key: "quiz", label: "Kvíz (" + qs.length + ")" },
    ];
    // Optional: key drawings to rebuild from parts (assets/draw.js).
    const drawings = typeof mod.drawings === "function" && window.StudyDraw ? mod.drawings(StudyDraw) : [];
    if (drawings.length) tabs.push({ key: "draw", label: "Rajz (" + drawings.length + ")" });
    const tablist = el("div", { class: "tabs" + (tabs.length > 3 ? " is-4" : ""), role: "tablist", "aria-label": "Tétel részei" });
    const panels = {};
    const tabBtns = {};
    tabs.forEach((t) => {
      const b = el("button", { type: "button", role: "tab", id: "tab-" + t.key, "aria-controls": "panel-" + t.key, "aria-selected": "false", text: t.label });
      b.addEventListener("click", () => showTab(t.key, true));
      tabBtns[t.key] = b;
      tablist.append(b);
      panels[t.key] = el("div", { role: "tabpanel", id: "panel-" + t.key, "aria-labelledby": "tab-" + t.key, hidden: true });
    });
    tablist.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const keys = tabs.map((t) => t.key);
      const i = keys.indexOf(current);
      const next = keys[(i + (e.key === "ArrowRight" ? 1 : keys.length - 1)) % keys.length];
      showTab(next, true);
      tabBtns[next].focus();
    });
    $("content").replaceChildren(tablist, ...tabs.map((t) => panels[t.key]));

    // ----- walkthrough -----
    const W = panels.walk;
    const progText = el("p", { class: "progress" });
    const progBar = el("div", { class: "bar", role: "progressbar", "aria-label": "Megértett fejezetek", "aria-valuemin": "0", "aria-valuemax": String(sections.length) }, el("span"));
    const stepper = el("nav", { class: "outline", "aria-label": "Fejezetek" });
    const article = el("article", { class: "section", "aria-live": "off" });
    let selector = null;
    if (leveled) {
      const sel = el("select", { id: "level-limit" },
        el("option", { value: "alap", text: "Csak az alapok" }), el("option", { value: "halado", text: "Alap és haladó" }), el("option", { value: "intenziv", text: "Minden fejezet" }));
      sel.value = limit;
      sel.addEventListener("change", () => {
        limit = sel.value;
        setLevelLimit(topic.id, limit);
        const cur = sections[idx];
        sections = visibleSections();
        const i = cur ? sections.findIndex((x) => x.id === cur.id) : -1;
        idx = i >= 0 ? i : Math.max(0, sections.findIndex((x) => !doneSet().has(x.id)));
        progSig = "";
        pendingNote = "";
        mount(false);
        updateProgress();
      });
      selector = el("label", { class: "field level-limit", for: "level-limit" }, "Milyen mélyen?", sel);
    }
    const side = el("div", { class: "side" }, selector, progText, progBar, stepper); // on wide screens a column that stays in place
    W.classList.add("walk");
    W.append(side, article);
    // mod.sources is internal review metadata; it is intentionally not shown to the learner.

    let idx = 0;
    let pendingNote = "";
    let cleanup = null, stop3d = null, stopLoops = null;
    let fromHash = "";
    try { fromHash = decodeURIComponent(location.hash.slice(1)); } catch (e) { /* malformed hash, e.g. #%ZZ */ }
    const doneSet = () => (Tracker.getSummary().perTopic[topic.id] || { sections: new Set() }).sections;
    if (fromHash) {
      const i = sections.findIndex((s) => s.id === fromHash);
      if (i >= 0) idx = i;
      else if (leveled) { // a hash to a section above the saved level: widen the level so the link works
        const j = allSections.findIndex((s) => s.id === fromHash);
        if (j >= 0) { limit = allSections[j].level; setLevelLimit(topic.id, limit); sections = visibleSections(); idx = sections.findIndex((s) => s.id === fromHash); }
      }
    } else {
      const d = doneSet();
      const i = sections.findIndex((s) => !d.has(s.id));
      idx = i >= 0 ? i : 0;
    }

    function unmount() {
      if (typeof cleanup === "function") {
        try { cleanup(); } catch (e) { console.warn("Widget cleanup failed", e); }
      }
      cleanup = null;
      if (stop3d) stop3d();
      stop3d = null;
      if (stopLoops) stopLoops();
      stopLoops = null;
      article.replaceChildren();
    }

    let progSig = "";
    function updateProgress() {
      const d = doneSet();
      const n = sections.filter((s) => d.has(s.id)).length;
      const sig = idx + ":" + sections.map((s) => (d.has(s.id) ? 1 : 0)).join("");
      if (sig === progSig) return; // nothing changed (e.g. a time tick): keep focus where it is
      progSig = sig;
      updateWants(d);
      progText.textContent = "Megértve: " + n + " / " + sections.length + " fejezet";
      progBar.setAttribute("aria-valuemax", String(sections.length));
      progBar.setAttribute("aria-valuenow", String(n));
      progBar.firstChild.style.width = (sections.length ? n / sections.length * 100 : 0) + "%";
      const mkStep = (s, i) => {
        const done = d.has(s.id), lv = LEVELS[levelRank(s.level)];
        const b = el("button", { type: "button", class: "step" + (done ? " done" : "") + (i === idx ? " current" : ""), "data-id": s.id },
          el("span", { class: "step-num", "aria-hidden": "true", text: done ? "✓" : String(i + 1) }),
          el("span", { class: "step-title", text: s.title }), done ? el("span", { class: "visually-hidden", text: " (megértve)" }) : null,
          lv ? el("span", { class: "level-badge level-" + lv.key, text: lv.label }) : null);
        if (i === idx) b.setAttribute("aria-current", "step");
        b.addEventListener("click", () => go(i, true));
        return el("li", null, b);
      };
      stepper.replaceChildren(...PARTS.map((p) => {
        const mine = sections.map((s, i) => [s, i]).filter(([s]) => partOf(s) === p);
        if (!mine.length) return null;
        const ready = mine.filter(([s]) => d.has(s.id)).length;
        // Only the subtopic being read is open; the others fold to one line.
        return el("details", { class: "part" + (ready === mine.length ? " is-done" : ""), open: mine.some(([, i]) => i === idx) },
          el("summary", null, el("span", { class: "part-title", text: p.t }), el("span", { class: "part-count", text: ready === mine.length ? "✓ kész" : ready + " / " + mine.length })),
          el("ol", null, ...mine.map(([s, i]) => mkStep(s, i))));
      }).filter(Boolean));
      const now = stepper.querySelector(".current"); // keep the chapter being read in sight when the list scrolls by itself
      if (now && side.scrollHeight > side.clientHeight + 1) { const a = now.getBoundingClientRect(), b = side.getBoundingClientRect(); if (a.top < b.top + 60 || a.bottom > b.bottom - 60) side.scrollTop += a.top - b.top - side.clientHeight / 3; }
    }

    function mount(scroll) {
      unmount();
      const s = sections[idx];
      if (!s) return;
      history.replaceState(null, "", "#" + encodeURIComponent(s.id));
      const d = doneSet();
      const lv = LEVELS[levelRank(s.level)];
      const h = el("h3", { tabIndex: -1, class: "section-title", text: s.title || "" });
      article.append(el("p", { class: "section-meta" }, el("span", { class: "section-part", text: partOf(s).t }), lv ? el("span", { class: "level-badge level-" + lv.key, text: lv.label }) : null,
        el("span", { class: "section-num", text: (idx + 1) + " / " + sections.length + " fejezet" })), h);
      // s.src (slide reference) is internal review metadata; it is intentionally not shown to the learner.
      if (pendingNote) { article.append(el("p", { class: "level-note", role: "status", text: pendingNote })); pendingNote = ""; }
      if (s.html) {
        const body = el("div", { class: "section-html" });
        body.innerHTML = s.html; // trusted, repo-authored module content (see spec)
        markOfficial(body, s.id);
        sizeFigures(body);
        article.append(body);
        if (window.Solid && mod.solids) stop3d = Solid.mount(body, mod.solids);
        if (window.Loop) stopLoops = Loop.mount(body, mod.loops, () => Tracker.activity());
      }
      if (typeof s.widget === "function") {
        const w = el("div", { class: "widget" }), slot = article.querySelector("[data-widget]"); // a chapter may say where its interactive part belongs
        if (slot) slot.replaceWith(w); else article.append(w);
        try {
          const ctx = { reducedMotion, onInteract: () => Tracker.activity() };
          const r = s.widget(w, ctx);
          const stopFit = fitWidgetSvgs(w);
          cleanup = () => { stopFit(); if (typeof r === "function") r(); };
        } catch (e) {
          console.warn("Widget error in section " + s.id, e);
          w.replaceChildren(el("p", { class: "hint", text: "Az interaktív rész nem tölthető be." }));
        }
      }
      if (Array.isArray(s.keyPoints) && s.keyPoints.length) {
        const ul = el("ul");
        s.keyPoints.forEach((k) => ul.append(el("li", { text: String(k) })));
        article.append(el("aside", { class: "keypoints" }, el("h4", { text: "Kulcspontok" }), ul));
      }
      if (window.Shell) Shell.read(article);
      article.querySelectorAll(".section-html table").forEach((t) => { if (t.scrollWidth > t.clientWidth + 1) t.tabIndex = 0; });
      const isDone = d.has(s.id);
      const prev = el("button", { type: "button", class: "secondary", text: "← Előző", disabled: idx === 0 });
      prev.addEventListener("click", () => go(idx - 1, true));
      const got = el("button", { type: "button", class: isDone ? "secondary got" : "got", text: isDone ? "✓ Megértve (visszavonás)" : "Megértettem" });
      got.addEventListener("click", () => {
        if (doneSet().has(s.id)) { Tracker.markSection(topic.id, s.id, false); mount(false); updateProgress(); return; }
        Tracker.markSection(topic.id, s.id, true);
        const d2 = doneSet(), part = partOf(s), same = sections.filter((x) => partOf(x) === part);
        if (same.every((x) => d2.has(x.id))) {
          const nx = sections.slice(idx + 1).find((x) => partOf(x) !== part);
          pendingNote = "Kész: " + part.t + "." + (nx ? " Következő altéma: " + partOf(nx).t + "." : " A tétel végére értél.");
        }
        if (idx < sections.length - 1) go(idx + 1, true);
        else { mount(false); updateProgress(); }
      });
      const next = el("button", { type: "button", class: "secondary", text: "Következő →", disabled: idx >= sections.length - 1 });
      next.addEventListener("click", () => go(idx + 1, true));
      article.append(el("div", { class: "controls section-nav" }, prev, got, next));
      if (scroll) {
        h.focus({ preventScroll: true });
        article.scrollIntoView({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
      }
    }

    // Under the official question: which chapters answer which part of it, and which of those are done.
    const wants = el("div", { class: "wants" }), wantsCount = el("span", { class: "wants-count" });
    if (OFFICIAL_MAP) { $("prompt").append(wants); $("prompt").querySelector("summary").append(wantsCount); }
    function updateWants(d) {
      if (!OFFICIAL_MAP) return;
      let ready = 0;
      const rows = OFFICIAL_MAP.filter((m) => m.q !== "*").map((m) => {
        const at = sections.map((s, i) => i).filter((i) => m.in[sections[i].id] && sections[i].id !== "felelet-vazlat"); // the outline sums up every part, it teaches none
        const done = at.length > 0 && at.every((i) => d.has(sections[i].id));
        if (done) ready++;
        return el("li", { class: done ? "is-done" : "" }, el("span", { class: "wants-q", text: m.q }),
          at.length ? el("span", { class: "wants-at" }, ...at.map((i) => {
            const ok = d.has(sections[i].id);
            const b = el("button", { type: "button", class: ok ? "is-done" : "", "aria-label": (i + 1) + ". fejezet: " + sections[i].title + (ok ? " (megértve)" : ""), title: sections[i].title, text: (i + 1) + (ok ? " ✓" : "") });
            b.addEventListener("click", () => {
              showTab("walk", true); go(i, true);
              const box = [...article.querySelectorAll(".official")].find((x) => x.dataset.q.split("|").includes(m.q));
              if (box) box.scrollIntoView({ block: "start", behavior: reducedMotion ? "auto" : "smooth" });
            });
            return b;
          })) : el("span", { class: "hint", text: "magasabb szinten" }));
      });
      wantsCount.textContent = ready + " / " + rows.length + " rész kész";
      wants.replaceChildren(el("p", { class: "wants-title", text: "Hol találod a választ? Koppints a fejezet számára." }), el("ul", null, ...rows));
    }

    // Printing (button or the browser's own print): the whole walkthrough of the chosen levels, without the interactive parts.
    let sheet = null;
    function printStart() {
      if (sheet) return;
      sheet = el("div", { id: "print-sheet" }, el("h1", { text: topic.n + ". " + topic.title }), el("p", { text: topic.prompt }));
      let part = null;
      sections.forEach((s, i) => {
        if (partOf(s) !== part) { part = partOf(s); sheet.append(el("p", { class: "print-part", text: part.t })); }
        const body = el("div", { class: "section-html" });
        body.innerHTML = s.html || "";
        markOfficial(body, s.id);
        sheet.append(el("section", null, el("h2", { text: (i + 1) + ". " + s.title }), body,
          s.keyPoints && s.keyPoints.length ? el("aside", { class: "keypoints" }, el("h4", { text: "Kulcspontok" }), el("ul", null, ...s.keyPoints.map((k) => el("li", { text: String(k) })))) : null));
      });
      sheet.querySelectorAll("details").forEach((d) => { d.open = true; }); // answers are visible on paper
      document.body.append(sheet);
    }
    function printEnd() { if (sheet) sheet.remove(); sheet = null; }
    window.addEventListener("beforeprint", printStart);
    window.addEventListener("afterprint", printEnd);
    const printBtn = el("button", { type: "button", class: "link-btn", text: "A tétel nyomtatása vagy mentése PDF-be" });
    printBtn.addEventListener("click", () => window.print());
    W.append(el("p", { class: "print-row" }, printBtn));

    function go(i, scroll) {
      if (i < 0 || i >= sections.length) return;
      idx = i;
      updateProgress(); // first: the outline above changes its height, then the chapter is scrolled into view
      mount(scroll);
    }

    // Cards/quiz tabs: optional level filter above the drawn items.
    function filtered(panel, items, draw) {
      const body = el("div");
      const f = levelFilter(items, (lv) => draw(body, lv ? items.filter((x) => x.level === lv) : items), "f-level-" + panel.id);
      if (f) panel.append(f);
      panel.append(body);
      draw(body, items);
    }

    // ----- tabs -----
    let current = null;
    const rendered = {};
    function showTab(key, user) {
      if (current === key) return;
      if (current === "walk") unmount(); // stop widget timers when the walkthrough is off-screen
      current = key;
      tabs.forEach((t) => {
        tabBtns[t.key].setAttribute("aria-selected", String(t.key === key));
        tabBtns[t.key].tabIndex = t.key === key ? 0 : -1;
        panels[t.key].hidden = t.key !== key;
      });
      if (key === "walk") { mount(false); updateProgress(); }
      if (key === "cards" && !rendered.cards) { filtered(panels.cards, cards, (r, items) => flashcards(r, items)); rendered.cards = true; }
      if (key === "quiz" && !rendered.quiz) { filtered(panels.quiz, qs, (r, items) => quiz(r, items)); rendered.quiz = true; }
      if (key === "draw" && !rendered.draw) { StudyDraw.mount(panels.draw, topic.id, drawings); rendered.draw = true; }
      if (user) Tracker.activity();
    }
    window.addEventListener("pagehide", unmount);
    window.addEventListener("pageshow", (e) => { if (e.persisted && current === "walk") mount(false); });
    // Hidden tab / app in background: stop the widget entirely; rebuild it when visible again.
    document.addEventListener("visibilitychange", () => {
      if (current !== "walk") return;
      if (document.visibilityState === "hidden") unmount();
      else if (!article.firstChild) mount(false);
    });
    showTab("walk", false);
    // Another tab/device import changed sections: refresh stepper only.
    Tracker.onChange(() => { if (current === "walk") updateProgress(); });
  }
})();

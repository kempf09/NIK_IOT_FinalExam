// Shared helpers: syllabus lookups, topic-module loader, formatting, flashcard and quiz components.
// All learner-visible strings go through textContent. Only module `html` (repo-authored) uses innerHTML.
(function () {
  "use strict";
  const SY = window.SYLLABUS || { subjects: [], topics: [] };
  // Cache-busting: topic modules get the same ?v= as this script's own <script> tag (see README).
  const VERSION = (/[?&]v=([\w.-]+)/.exec((document.currentScript && document.currentScript.src) || "") || [])[1] || "";
  window.STUDY_TOPICS = window.STUDY_TOPICS || {};

  function el(tag, props, ...children) {
    const e = document.createElement(tag);
    if (props) {
      for (const k of Object.keys(props)) {
        const v = props[k];
        if (k === "class") e.className = v;
        else if (k === "text") e.textContent = v;
        else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
        else if (k.startsWith("aria-") || k.startsWith("data-") || k === "role" || k === "for") e.setAttribute(k, v);
        else e[k] = v;
      }
    }
    for (const c of children) if (c !== null && c !== undefined && c !== false) e.append(c);
    return e;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Stable short key for a flashcard (FNV-1a over the question text).
  function cardKey(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(36);
  }

  function fmtMin(seconds) {
    const m = Math.floor((seconds || 0) / 60);
    if (m < 60) return m + " perc";
    return Math.floor(m / 60) + " ó " + (m % 60) + " p";
  }
  function pct(x) { return x === null || x === undefined ? "–" : Math.round(x * 100) + "%"; }

  const topicById = (id) => SY.topics.find((t) => t.id === id) || null;
  const subjectById = (id) => SY.subjects.find((s) => s.id === id) || null;
  const moduleOf = (id) => {
    const m = window.STUDY_TOPICS[id];
    return m && Array.isArray(m.sections) ? m : null;
  };

  // Inject topics/tNN.js for every topic flagged module:true (or only `ids` if given).
  // Missing or broken files are tolerated: the promise always resolves.
  const failed = new Set(); // topics whose file could not be loaded (offline, blocked)
  function loadFailed() {
    const b = el("button", { type: "button", text: "Újratöltés" });
    b.addEventListener("click", () => location.reload());
    return el("div", { class: "panel soon", role: "alert" }, el("h3", { text: "Nem sikerült betölteni a tananyagot" }),
      el("p", { text: "Ellenőrizd az internetkapcsolatot, majd töltsd újra az oldalt. A haladásod nem veszett el." }), el("div", { class: "controls" }, b));
  }
  function loadModules(ids) {
    const want = (ids || SY.topics.filter((t) => t.module).map((t) => t.id))
      .filter((id) => /^\d{2}$/.test(id) && (topicById(id) || {}).module);
    return Promise.all(want.map((id) => new Promise((resolve) => {
      if (window.STUDY_TOPICS[id]) return resolve();
      const s = document.createElement("script");
      s.src = "topics/t" + id + ".js" + (VERSION ? "?v=" + VERSION : "");
      s.onload = () => resolve();
      s.onerror = () => { console.warn("Topic module missing: " + s.src); failed.add(id); resolve(); };
      document.head.append(s);
    })));
  }

  function itemsFor(ids, kind) {
    const out = [];
    ids.forEach((id) => {
      const m = moduleOf(id);
      if (!m || !Array.isArray(m[kind])) return;
      m[kind].forEach((x) => out.push(Object.assign({ topicId: id }, x)));
    });
    return out;
  }

  // ---------- Flashcards ----------
  // items: [{ topicId, q, a }]
  function flashcards(root, items, opts) {
    opts = opts || {};
    root.replaceChildren();
    if (!items.length) {
      root.append(el("p", { class: "hint", text: "Ehhez a válogatáshoz még nincsenek kártyák." }));
      return;
    }
    const weakFirst = (list) => {
      const stats = Tracker.getSummary().perTopic;
      const score = (c) => { const s = ((stats[c.topicId] || {}).cards || {})[cardKey(c.q)]; return s ? s.a - s.k : 0.5; };
      return shuffle(list).sort((x, y) => score(y) - score(x));
    };
    let deck = weakFirst(items), total = deck.length, known = 0, flipped = false;

    const progress = el("p", { class: "progress", "aria-live": "polite" });
    const label = el("span", { class: "card-label" });
    const text = el("span", { class: "card-text" });
    const meta = el("span", { class: "card-tip" });
    const card = el("button", { class: "card", type: "button", "aria-live": "polite" }, label, text, meta);
    const again = el("button", { class: "secondary", type: "button", text: "Újra" });
    const knew = el("button", { type: "button", text: "Tudtam" });
    const restart = el("button", { class: "secondary", type: "button", text: "Újrakeverés" });
    root.append(progress, card, el("div", { class: "controls" }, again, knew), el("div", { class: "controls" }, restart));

    function draw() {
      flipped = false;
      card.classList.remove("flipped");
      progress.textContent = known + " / " + total + " tudott · " + deck.length + " hátravan";
      again.disabled = knew.disabled = !deck.length;
      if (!deck.length) {
        label.textContent = "Kész";
        text.textContent = "Minden kártyát tudtál. Az Újrakeverés gombbal kezdheted elölről.";
        meta.textContent = "";
        return;
      }
      const c = deck[0];
      const s = ((Tracker.getSummary().perTopic[c.topicId] || {}).cards || {})[cardKey(c.q)];
      label.textContent = "Kérdés" + (opts.showTopic ? " · " + c.topicId + ". tétel" : "");
      text.textContent = c.q;
      meta.textContent = (s ? "Eddig: " + s.k + "× tudtam, " + s.a + "× újra · " : "") + "Koppints a megfordításhoz";
    }
    card.addEventListener("click", () => {
      if (!deck.length) return;
      flipped = !flipped;
      card.classList.toggle("flipped", flipped);
      const c = deck[0];
      label.textContent = (flipped ? "Válasz" : "Kérdés") + (opts.showTopic ? " · " + c.topicId + ". tétel" : "");
      text.textContent = flipped ? c.a : c.q;
    });
    knew.addEventListener("click", () => {
      const c = deck.shift();
      Tracker.recordCard(c.topicId, cardKey(c.q), true);
      known++;
      draw();
    });
    again.addEventListener("click", () => {
      const c = deck.shift();
      Tracker.recordCard(c.topicId, cardKey(c.q), false);
      deck.splice(Math.min(3, deck.length), 0, c); // comes back soon
      draw();
    });
    restart.addEventListener("click", () => { deck = weakFirst(items); total = deck.length; known = 0; draw(); });
    draw();
  }

  // ---------- Quiz ----------
  // items: [{ topicId, q, options, answer, explain }]
  function quiz(root, items, opts) {
    opts = opts || {};
    root.replaceChildren();
    const valid = items.filter((q) => Array.isArray(q.options) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length);
    if (!valid.length) {
      root.append(el("p", { class: "hint", text: "Ehhez a válogatáshoz még nincsenek kvízkérdések." }));
      return;
    }
    let qs = [], qi = 0, answers = [];

    function start() {
      const n = opts.count ? Math.min(opts.count, valid.length) : valid.length;
      qs = shuffle(valid).slice(0, n).map((q) => {
        const order = shuffle(q.options.map((_, i) => i));
        return { src: q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
      });
      qi = 0; answers = [];
      render();
    }

    function finish() {
      const per = {};
      answers.forEach((a) => { const p = per[a.topicId] || (per[a.topicId] = { s: 0, n: 0 }); p.n++; if (a.right) p.s++; });
      Object.keys(per).forEach((t) => Tracker.recordQuiz(t, per[t].s, per[t].n));
    }

    function render() {
      root.replaceChildren();
      const score = answers.filter((a) => a.right).length;
      if (qi >= qs.length) {
        const ratio = score / qs.length;
        root.append(
          el("p", { class: "score", text: score + " / " + qs.length + " (" + Math.round(ratio * 100) + "%)" }),
          el("p", { class: "hint", text: ratio === 1 ? "Hibátlan! Az eredményt elmentettük." : "Az eredményt elmentettük. Új kör: más sorrend, más válaszsorrend." })
        );
        const wrong = answers.filter((a) => !a.right);
        if (wrong.length) {
          root.append(el("h3", { text: "Ezeket érdemes átnézni" }));
          const ul = el("ul", { class: "review-list" });
          wrong.forEach((a) => ul.append(el("li", null, el("strong", { text: a.q }), el("br"), document.createTextNode("Helyes: " + a.correct))));
          root.append(ul);
        }
        root.append(el("div", { class: "controls" }, el("button", { type: "button", text: "Új kör", onclick: start })));
        return;
      }
      const q = qs[qi];
      const bar = el("div", { class: "bar", role: "progressbar", "aria-label": "Megválaszolt kérdések", "aria-valuemin": "0", "aria-valuemax": String(qs.length), "aria-valuenow": String(qi) },
        el("span", { style: "width:" + (qi / qs.length * 100) + "%" }));
      root.append(
        el("p", { class: "progress", text: (qi + 1) + ". kérdés / " + qs.length + " · " + score + " helyes" + (opts.showTopic ? " · " + q.src.topicId + ". tétel" : "") }),
        bar,
        el("p", { class: "question", text: q.src.q })
      );
      const box = el("div", { class: "options" });
      const buttons = q.options.map((o, i) => {
        const b = el("button", { type: "button", text: o });
        b.addEventListener("click", () => {
          const right = i === q.answer;
          answers.push({ topicId: q.src.topicId, right, q: q.src.q, correct: q.options[q.answer] });
          buttons.forEach((x) => (x.disabled = true));
          buttons[q.answer].classList.add("correct");
          buttons[q.answer].prepend(el("span", { class: "mark", text: "✓ ", "aria-hidden": "true" }));
          if (!right) { b.classList.add("wrong"); b.prepend(el("span", { class: "mark", text: "✗ ", "aria-hidden": "true" })); }
          const fb = el("div", { class: "feedback " + (right ? "good" : "bad"), role: "status" },
            el("strong", { text: right ? "Helyes. " : "Nem egészen. " }), document.createTextNode(q.src.explain || ""));
          const last = qi + 1 >= qs.length;
          const next = el("button", { type: "button", text: last ? "Eredmény" : "Következő kérdés" });
          next.addEventListener("click", () => { qi++; if (qi >= qs.length) finish(); render(); });
          root.append(fb, el("div", { class: "controls" }, next));
          next.focus({ preventScroll: true });
          fb.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
        box.append(b);
        return b;
      });
      root.append(box);
    }
    start();
  }

  // Derived status of a topic. Returns { key, label }.
  function topicStatus(id, summary) {
    const m = moduleOf(id);
    const p = summary.perTopic[id];
    if (!m) return { key: "none", label: "Nincs anyag" };
    const total = m.sections.length;
    const done = p ? m.sections.filter((s) => p.sections.has(s.id)).length : 0;
    const hasQuiz = p && p.quiz.length;
    if (total && done === total) return { key: "done", label: "Kész" };
    if (done || hasQuiz || (p && p.seconds >= 60) || (p && Object.keys(p.cards).length)) return { key: "progress", label: "Folyamatban" };
    return { key: "new", label: "Nincs elkezdve" };
  }

  function sectionsDone(id, summary) {
    const m = moduleOf(id);
    const p = summary.perTopic[id];
    if (!m) return { done: 0, total: 0 };
    return { done: p ? m.sections.filter((s) => p.sections.has(s.id)).length : 0, total: m.sections.length };
  }

  // ---------- Levels (alap / halado / intenziv), see docs/topic-module-spec.md ----------
  const LEVELS = [
    { key: "alap", label: "Alap", letter: "A", desc: "az alapfogalmak, egyszerűen" },
    { key: "halado", label: "Haladó", letter: "H", desc: "a tétel anyaga, pontos fogalmakkal" },
    { key: "intenziv", label: "Intenzív", letter: "I", desc: "a teljes vizsgafelelet, minden részlettel" },
  ];
  const levelRank = (k) => LEVELS.findIndex((l) => l.key === k);
  const hasLevels = (sections) => sections.some((s) => levelRank(s.level) >= 0);
  // Per-level section progress, or null when the module has no levels.
  function levelProgress(id, summary) {
    const m = moduleOf(id);
    if (!m || !hasLevels(m.sections)) return null;
    const p = summary.perTopic[id];
    return LEVELS.map((l) => {
      const list = m.sections.filter((s) => s.level === l.key);
      return { key: l.key, label: l.label, letter: l.letter, total: list.length, done: p ? list.filter((s) => p.sections.has(s.id)).length : 0 };
    }).filter((x) => x.total);
  }
  // "How far do I study" is a tiny UI preference, kept apart from the tracker data (own key per topic).
  const limitKey = (id) => "nikiot.level." + id;
  function getLevelLimit(id) {
    try { const v = localStorage.getItem(limitKey(id)); if (levelRank(v) >= 0) return v; } catch (e) { /* storage blocked */ }
    return "intenziv";
  }
  function setLevelLimit(id, v) { try { localStorage.setItem(limitKey(id), v); } catch (e) { /* storage blocked */ } }
  // The topic opened last on this device, for the "Folytatás" card on the dashboard.
  function getLastTopic() { try { return localStorage.getItem("nikiot.last") || ""; } catch (e) { return ""; } }
  function setLastTopic(id) { try { localStorage.setItem("nikiot.last", id); } catch (e) { /* storage blocked */ } }
  // Filter select Mind/Alap/Haladó/Intenzív; null when no item has a level. onChange(levelKey|"").
  function levelFilter(items, onChange, id) {
    if (!items.some((x) => levelRank(x.level) >= 0)) return null;
    const sel = el("select", { id: id || "f-level" }, el("option", { value: "", text: "Mind" }), ...LEVELS.map((l) => el("option", { value: l.key, text: l.label })));
    sel.addEventListener("change", () => onChange(sel.value));
    return el("label", { class: "field level-filter", for: sel.id }, "Szint", sel);
  }

  // Visible warning when stats cannot be saved (private mode, storage full or blocked).
  function storageNotice() {
    const main = document.querySelector("main");
    let box = document.getElementById("storage-warning");
    const show = () => {
      if (Tracker.storageOk) { if (box) box.hidden = true; return; }
      if (!box) {
        box = el("div", { id: "storage-warning", class: "warn-box", role: "alert" },
          el("strong", { text: "Figyelem: a statisztika nem menthető. " }),
          document.createTextNode("Ez a böngésző nem engedi az adatok tárolását (pl. privát mód vagy betelt tárhely), ezért a tanulási idő és az eredmények az oldal bezárásakor elvesznek."));
        main.prepend(box);
      }
      box.hidden = false;
    };
    show();
    Tracker.onChange(show);
  }

  window.Study = { getLastTopic, setLastTopic, LEVELS, levelRank, hasLevels, levelProgress, getLevelLimit, setLevelLimit, levelFilter, VERSION, storageNotice, topicStatus, sectionsDone, SY, el, shuffle, cardKey, fmtMin, pct, topicById, subjectById, moduleOf, loadModules, failed, loadFailed, itemsFor, flashcards, quiz };
})();

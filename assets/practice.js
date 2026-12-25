// Gyakorlás: flashcards (#cards), quiz (#quiz) and drawings (#draw) across all loaded topics, filterable by subject/topic.
(function () {
  "use strict";
  const { SY, el, moduleOf, loadModules, itemsFor, flashcards, quiz } = Study;
  const $ = (id) => document.getElementById(id);
  const NAMES = { cards: "Kártyák", quiz: "Kvíz", draw: "Rajzok" };
  const mode = () => (NAMES[location.hash.slice(1)] ? location.hash.slice(1) : "cards");

  Tracker.startSession("general");
  Study.storageNotice();

  function loadedTopics() { return SY.topics.filter((t) => moduleOf(t.id)); }

  function fillSubjects() {
    const sel = $("f-subject");
    sel.replaceChildren(el("option", { value: "", text: "Összes tantárgy" }),
      ...SY.subjects.map((s) => el("option", { value: s.id, text: s.title })));
  }
  function fillTopics() {
    const sub = $("f-subject").value;
    const sel = $("f-topic");
    const keep = sel.value;
    const list = loadedTopics().filter((t) => !sub || t.subject === sub);
    sel.replaceChildren(el("option", { value: "", text: list.length ? "Összes tétel (" + list.length + ")" : "Nincs még tananyag" }),
      ...list.map((t) => el("option", { value: t.id, text: t.n + ". " + t.title })));
    if (list.some((t) => t.id === keep)) sel.value = keep;
  }

  function selectedIds() {
    const sub = $("f-subject").value, top = $("f-topic").value;
    if (top) return [top];
    return loadedTopics().filter((t) => !sub || t.subject === sub).map((t) => t.id);
  }

  function run() {
    const m = mode();
    Object.keys(NAMES).forEach((k) => { if (k === m) $("nav-" + k).setAttribute("aria-current", "page"); else $("nav-" + k).removeAttribute("aria-current"); });
    $("page-title").textContent = NAMES[m];
    document.title = NAMES[m] + " – IoT záróvizsga";
    $("f-count-wrap").hidden = m !== "quiz";
    const ids = selectedIds();
    const lvl = $("f-level").value;
    const anyLevel = ["cards", "quiz"].some((k) => itemsFor(ids, k).some((x) => Study.levelRank(x.level) >= 0));
    $("f-level-wrap").hidden = !anyLevel || m === "draw";
    const byLevel = (items) => (anyLevel && lvl ? items.filter((x) => x.level === lvl) : items);
    const root = $("practice");
    if (!loadedTopics().length) {
      $("pool").textContent = "";
      if (Study.failed.size) { root.replaceChildren(Study.loadFailed()); return; }
      root.replaceChildren(el("p", { class: "hint", text: "Még egyik tételhez sincs feltöltött tananyag. Amint elkészül, itt gyakorolhatsz." }));
      return;
    }
    if (m === "draw") {
      const entries = [].concat(...ids.map((id) => { const mod = moduleOf(id), t = SY.topics.find((x) => x.id === id); return typeof mod.drawings === "function" ? mod.drawings(StudyDraw).map((def) => ({ topicId: id, def, topic: ids.length > 1 ? t.n + ". tétel" : "" })) : []; }));
      $("pool").textContent = entries.length + " rajz, " + ids.length + " tételből. Amit régen rajzoltál le, az előre kerül.";
      StudyDraw.mountAll(root, entries);
    } else if (m === "cards") {
      const items = byLevel(itemsFor(ids, "cards"));
      $("pool").textContent = items.length + " kártya, " + ids.length + " tételből. A gyengébb kártyák előre kerülnek.";
      flashcards(root, items, { showTopic: ids.length > 1 });
    } else {
      const items = byLevel(itemsFor(ids, "quiz"));
      const count = Number($("f-count").value) || 0;
      $("pool").textContent = items.length + " kérdés, " + ids.length + " tételből. Az eredmény tételenként mentődik.";
      quiz(root, items, { count, showTopic: ids.length > 1 });
    }
  }

  fillSubjects();
  fillTopics();
  $("f-subject").addEventListener("change", () => { fillTopics(); run(); });
  $("f-topic").addEventListener("change", run);
  $("f-count").addEventListener("change", run);
  $("f-level").addEventListener("change", run);
  window.addEventListener("hashchange", run);
  loadModules().then(() => { fillTopics(); run(); });
})();

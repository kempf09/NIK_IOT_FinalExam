// Gyakorlás: flashcards (#cards) and quiz (#quiz) across all loaded topics, filterable by subject/topic.
(function () {
  "use strict";
  const { SY, el, moduleOf, loadModules, itemsFor, flashcards, quiz } = Study;
  const $ = (id) => document.getElementById(id);
  const mode = () => (location.hash === "#quiz" ? "quiz" : "cards");

  Tracker.startSession("general");
  Study.storageNotice();

  function loadedTopics() { return SY.topics.filter((t) => moduleOf(t.id)); }

  function fillSubjects() {
    const sel = $("f-subject");
    sel.replaceChildren(el("option", { value: "", text: "Összes tantárgy" }),
      ...SY.subjects.map((s) => el("option", { value: s.id, text: s.code + " – " + s.title })));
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
    $("nav-cards").removeAttribute("aria-current");
    $("nav-quiz").removeAttribute("aria-current");
    $(m === "quiz" ? "nav-quiz" : "nav-cards").setAttribute("aria-current", "page");
    $("page-title").textContent = m === "quiz" ? "Kvíz" : "Kártyák";
    document.title = (m === "quiz" ? "Kvíz" : "Kártyák") + " – IoT záróvizsga";
    $("f-count-wrap").hidden = m !== "quiz";
    const ids = selectedIds();
    const lvl = $("f-level").value;
    const anyLevel = ["cards", "quiz"].some((k) => itemsFor(ids, k).some((x) => Study.levelRank(x.level) >= 0));
    $("f-level-wrap").hidden = !anyLevel;
    const byLevel = (items) => (anyLevel && lvl ? items.filter((x) => x.level === lvl) : items);
    const root = $("practice");
    if (!loadedTopics().length) {
      $("pool").textContent = "";
      root.replaceChildren(el("p", { class: "hint", text: "Még egyik tételhez sincs feltöltött tananyag. Amint elkészül, itt gyakorolhatsz." }));
      return;
    }
    if (m === "cards") {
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

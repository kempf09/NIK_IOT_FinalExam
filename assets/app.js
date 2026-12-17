(function () {
  "use strict";
  const S = window.STUDY;
  const $ = (id) => document.getElementById(id);
  const topicTitle = (id) => (S.topics.find((t) => t.id === id) || { title: id }).title;
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const el = (tag, props, text) => {
    const e = document.createElement(tag);
    Object.assign(e, props || {});
    if (text !== undefined) e.textContent = text;
    return e;
  };

  // ---- Tabs ----
  const tabs = document.querySelectorAll("nav button");
  function show(view) {
    tabs.forEach((b) => b.setAttribute("aria-selected", String(b.dataset.view === view)));
    document.querySelectorAll(".view").forEach((s) => (s.hidden = s.id !== view));
    history.replaceState(null, "", "#" + view);
  }
  tabs.forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));

  // ---- Topics ----
  const KEY = "iot-exam-done";
  const done = new Set(JSON.parse(localStorage.getItem(KEY) || "[]"));
  function renderTopics() {
    const list = $("topic-list");
    list.replaceChildren();
    S.topics.forEach((t) => {
      const li = el("li", { className: done.has(t.id) ? "done" : "" });
      const box = el("input", { type: "checkbox", id: "t-" + t.id, checked: done.has(t.id) });
      box.addEventListener("change", () => {
        box.checked ? done.add(t.id) : done.delete(t.id);
        localStorage.setItem(KEY, JSON.stringify([...done]));
        renderTopics();
      });
      const n = S.cards.filter((c) => c.topic === t.id).length;
      const q = S.quiz.filter((c) => c.topic === t.id).length;
      li.append(box, el("label", { htmlFor: box.id }, t.title), el("span", { className: "count" }, `${n} card${n === 1 ? "" : "s"} · ${q} question${q === 1 ? "" : "s"}`));
      list.append(li);
    });
    $("topic-progress").textContent = `${done.size} of ${S.topics.length} topics done`;
  }

  // Topic dropdowns
  ["card-topic", "quiz-topic"].forEach((id) => {
    const sel = $(id);
    sel.append(el("option", { value: "" }, "All topics"));
    S.topics.forEach((t) => sel.append(el("option", { value: t.id }, t.title)));
  });
  const byTopic = (items, topic) => items.filter((x) => !topic || x.topic === topic);

  // ---- Flashcards ----
  let deck = [], flipped = false, total = 0;
  function newDeck() {
    deck = shuffle(byTopic(S.cards, $("card-topic").value));
    total = deck.length;
    drawCard();
  }
  function drawCard() {
    flipped = false;
    $("card").classList.remove("flipped");
    const left = deck.length;
    $("card-progress").textContent = total ? `${total - left} of ${total} known` : "";
    $("card-know").disabled = $("card-again").disabled = !left;
    if (!left) {
      $("card-label").textContent = total ? "Done" : "Empty";
      $("card-text").textContent = total ? "You knew every card. Tap Shuffle to go again." : "No cards for this topic yet.";
      return;
    }
    $("card-label").textContent = "Question · " + topicTitle(deck[0].topic);
    $("card-text").textContent = deck[0].q;
  }
  $("card").addEventListener("click", () => {
    if (!deck.length) return;
    flipped = !flipped;
    $("card").classList.toggle("flipped", flipped);
    $("card-label").textContent = (flipped ? "Answer · " : "Question · ") + topicTitle(deck[0].topic);
    $("card-text").textContent = flipped ? deck[0].a : deck[0].q;
  });
  $("card-know").addEventListener("click", () => { deck.shift(); drawCard(); });
  $("card-again").addEventListener("click", () => { deck.push(deck.shift()); drawCard(); });
  $("card-shuffle").addEventListener("click", newDeck);
  $("card-topic").addEventListener("change", newDeck);

  // ---- Quiz ----
  let qs = [], qi = 0, score = 0;
  function startQuiz() {
    qs = shuffle(byTopic(S.quiz, $("quiz-topic").value));
    qi = 0; score = 0;
    renderQuestion();
  }
  function renderQuestion() {
    const body = $("quiz-body");
    body.replaceChildren();
    if (!qs.length) { body.append(el("p", { className: "hint" }, "No quiz questions for this topic yet.")); return; }
    if (qi >= qs.length) {
      body.append(
        el("p", { className: "score" }, `${score} / ${qs.length}`),
        el("p", { className: "hint" }, score === qs.length ? "Perfect score." : "Start again to retry in a new order.")
      );
      return;
    }
    const q = qs[qi];
    body.append(
      el("p", { className: "progress" }, `Question ${qi + 1} of ${qs.length} · ${topicTitle(q.topic)}`),
      el("p", { className: "question" }, q.q)
    );
    const opts = el("div", { className: "options" });
    const buttons = q.options.map((o, i) => {
      const b = el("button", {}, o);
      b.addEventListener("click", () => {
        const right = i === q.answer;
        if (right) score++;
        buttons.forEach((x) => (x.disabled = true));
        buttons[q.answer].classList.add("correct");
        if (!right) b.classList.add("wrong");
        const fb = el("div", { className: "feedback " + (right ? "good" : "bad") });
        fb.append(el("strong", {}, right ? "Correct. " : "Not quite. "), document.createTextNode(q.explain || ""));
        const next = el("button", {}, qi + 1 < qs.length ? "Next question" : "See score");
        next.addEventListener("click", () => { qi++; renderQuestion(); });
        const row = el("div", { className: "controls" });
        row.append(next);
        body.append(fb, row);
      });
      opts.append(b);
      return b;
    });
    body.append(opts);
  }
  $("quiz-start").addEventListener("click", startQuiz);
  $("quiz-topic").addEventListener("change", startQuiz);

  // ---- Init ----
  renderTopics();
  newDeck();
  startQuiz();
  const start = location.hash.slice(1);
  show(["topics", "cards", "quiz"].includes(start) ? start : "topics");
})();

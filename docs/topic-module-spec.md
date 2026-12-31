# Topic module contract

The site is static (GitHub Pages), vanilla HTML/CSS/JS, no build step, no external libraries, no CDN, no network calls.
All study text is **Hungarian**. Give the English technical term in brackets the first time it appears, e.g. "fokozatos közelítés (successive approximation, SAR)".

## Files

| Path | Owner | Purpose |
|---|---|---|
| `data/syllabus.js` | coordinator | `window.SYLLABUS`: subjects and the 20 official topics. `module: true` marks topics that have a module. |
| `topics/tNN.js` | one topic agent each | The topic module, e.g. `topics/t06.js`. |
| `assets/*`, `*.html` | framework agent | Shell, dashboard, renderer, tracker. |

A topic agent edits **only** its own `topics/tNN.js` (and may add `topics/tNN.css` if really needed). Never edit shared files.

## Module shape

```js
(window.STUDY_TOPICS = window.STUDY_TOPICS || {})["06"] = {
  id: "06",
  // Walkthrough: ordered sections that together cover EVERY point of the official prompt in data/syllabus.js.
  sections: [
    {
      id: "uart-keret",                 // unique within the topic, kebab-case
      title: "Az UART adatkeret",
      html: "<p>…</p>",                 // trusted static HTML: p, ul, ol, li, strong, em, code, table, figure, figcaption, svg, h3, h4
      widget: function (el, ctx) {      // optional interactive/animated part, rendered into `el` (an empty <div>)
        // build DOM/SVG here; return an optional cleanup function
        return function cleanup() {};
      },
      keyPoints: ["…", "…"]             // 2–5 one-line exam takeaways shown under the section
    }
  ],
  cards: [ { q: "…", a: "…" } ],                                        // 15–30 flashcards
  quiz:  [ { q: "…", options: ["…","…","…","…"], answer: 0, explain: "…" } ], // 10–20 questions, answer = index
  sources: ["NXP UM10204 I2C-bus specification, Rev. 7", "…"]           // what the content is based on
};
```

`ctx` passed to widgets:

- `ctx.reducedMotion` (boolean): if true, do not auto-animate; show the final state and allow manual stepping.
- `ctx.onInteract()`: call when the learner meaningfully uses the widget (counts toward stats).

## Widget rules

- Pure DOM + inline SVG (or `<canvas>`), created inside `el` only. No globals except the module registration. No `eval`, no network.
- Must work at **360 px** width and on touch (tap targets ≥ 44 px). Use `viewBox` SVGs scaled to 100% width.
- Colours only via CSS variables: `--text`, `--muted`, `--surface`, `--bg`, `--border`, `--accent`, `--good`, `--bad`, `--warn`, `--sig1`, `--sig2`, `--sig3`, `--sig4` (signal colours for timing diagrams). Dark mode then works automatically. The site accent is green; inside an SVG `--accent` is the figure blue (`--fig`), because green there means "right".
- Animations: `requestAnimationFrame` or CSS; always provide Play/Pause/Step/Reset controls where there is time-based animation; stop all timers in cleanup.
- Text in widgets is Hungarian.
- Prefer widgets where seeing beats reading: timing diagrams you can step through bit by bit, circuits where you toggle a switch and see voltages, frames you build field by field, arbitration you can race.

## Content depth

Computer science BSc final exam level. Cover every point the official prompt asks ("mutassa be", "ismertesse", "blokkvázlat", "idődiagram" …). Where the prompt asks for a block diagram or timing diagram, there must be one (static SVG or widget). Be precise with numbers (voltages, bit counts, timings) and state the standard/source they come from. Mark simplifications explicitly.

## Claims file (for the judges)

Each topic agent also writes `claims-tNN.md` **outside the repo** (path given in its task) listing every checkable technical statement in the module, numbered: `C1: <statement> — (section id)`. Judges vote on each claim; a claim stays only with 2 of 3 votes.

## Drawings (every topic has them)

`drawings: function (D) { return [ … ]; }` adds a "Rajz" tab: the learner rebuilds the topic's key drawings from parts on an empty grid (`assets/draw.js`, passed in as `D`). Each drawing:

- `id`, `title`, `task` (says what to show, never lists the parts; one short sentence per thing to do), `w`, `h` (board size, w about 340), `wires: true` if terminals can be joined (`rays: true`: straight light rays instead of routed wires; `straight: true`: plain straight wires; `links: true` (with `flow`): thick straight arm segments between joints, no direction; `colors: true`: every net gets its own colour (buses); `flow: true`: arrows between whole `D.node` blocks, graded with `b.flow([[from, to, text], …])`).
- `parts`: right parts and distractors together. Use `D.PARTS` (circuit symbols), `D.arrow`, `D.label`, or own `{ id, name, cap, g: "part"|"arrow"|"label", w, h, rots, term, solid, back, draw(r) }`. Terminals must land on the 10-unit grid. A part must look like the same part in the figures of the topic (topic 05: comparator with + and −, gate with a negated input). Terminals may have `lead` (length), `in` (arrow into the part), `wide` (n-bit line) and `col` (colour of the signal that starts there). Distractors must be definitely wrong here and each needs a reason.
- `check(b)`: grades by meaning (connections, order, direction, nearest label), never by position; mirrored layouts must pass; one mistake is reported once. Use `b.need`, `b.choice`, `b.foreign`, `b.linked`, `b.off`, `b.frac`, `b.near`, `b.sequence` (fields in reading order), `b.tags` / `b.wireTags` (labels beside boxes / arrows), `b.issue(kind, text, ...pieces)`. The reasons are shown only after the second check, so they may name the solution.
- `notes: [["Question?", "id1 id2 …"], …]`: labels whose place does not matter are statements. They become questions with one answer each and leave the board; grade them with `b.choice`. Every question needs at least one wrong alternative.
- `names: { id: "…" }`: spoken names. Every part of a drawing needs its own (screen readers, error messages).
- `mag: [[x, y, kind, axis, limit], …]` on parts: magnets, so that correct but loose placing is not a mistake ("+k" pulls to "-k", a kind without sign to the same kind; axis "x"/"y"; a number limits the reach, "once" allows one partner). Give magnets at wrong places too.
- Label checks use `b.at(label, right, list)` (or `b.tags` / `b.wireTags`): a label between two things counts for the right one.
- Quality bar: the solution shaken by one grid step passes in at least 95 % of the cases; removing any part or wire, or any wrong answer, is always caught; the solution can be built with taps only on a 390 px wide phone.
- `extra(b)` (optional): SVG drawn on top that depends on several parts. `solution`: one correct state (`p`, `w`); it must grade to zero issues. `say`: 3–4 sentences to say aloud.

## Levels and sources (optional, used from topic 11 on)

Topics may be written as a learning ladder: **alap** (beginner) → **haladó** (advanced) → **intenzív** (intensive). Each level builds on the previous one; the last one ends at the full exam answer.

Additional optional section fields:

```js
{
  id: "…", title: "…", html: "…",
  level: "alap",              // "alap" | "halado" | "intenziv". Sections must be ordered by level.
  src: "01: 19–24; 02a: 2–9"  // internal: slides this section is based on (deck codes of docs/forras/NIXSI1IBNE.md); never shown
}
```

Optional card/quiz field: `level` (same values), so practice can be filtered by level.

`src` and `sources` are internal review metadata only: the site never shows them to the learner.

## Learner-facing text rules (all topics)

- The learner never sees the slides or any source. The walkthrough must be self-explanatory and read as one structured Hungarian text.
- Never mention slides, decks, slide numbers, lectures, standards documents, datasheets, table numbers or other sources in learner-facing text (section html, keyPoints, widget texts, cards, quiz questions and explanations). No "a 18. dián", "(01: 12)", "UM10204 szerint", "4. táblázat".
- Hungarian only. English appears only as a technical term in brackets where the official exam question uses it or no Hungarian word exists, e.g. "átjáró (gateway)", MQTT, broker. No English sentences or quotes.
- Topics 11–15 (course NIXSI1IBNE): the official slides hold everything the exam can ask. Use ONLY content from the slide transcript `docs/forras/NIXSI1IBNE.md` and the supplementary student note `docs/forras/ZH-jegyzet.md` (where they differ, the slides win); do not add outside material. Structure and explain it well, in your own clear Hungarian, keeping definitions faithful to the slides.
- Topics 1–5 (course NKXBE1HBNF): use ONLY `docs/forras/NKXBE1HBNF.md`. Chapters A–F are the course book; chapter G is approved textbook knowledge for the parts of the official prompts the book does not cover. Add nothing else from outside. Always use the corrected version of anything listed in its error table (H1–H22), and never show the learner the ➕, ⚠, H and K markers.
- Topics 6–10 (course NKXBP1HBNF): use ONLY `docs/forras/NKXBP1HBNF.md`. Chapters A–E come from the official course notes, chapter G (P statements, G6 drawings) is approved gap fill. Chapter F (1-Wire, LIN, AVR registers) is not exam material and must not appear. Follow the cut plan in chapter K. Always teach the corrected version of anything in the error table (H1–H63); where the note is really wrong, mention the wrong version once as "gyakori tévedés", never as a note's or lecturer's mistake. Rows marked *(pontosítás)* are clarifications, not mistakes. No code examples. Never show the learner the ➕, ⚠, H and P markers.
- Topics 16–20 (course NBXRT1HBNF): use ONLY `docs/forras/NBXRT1HBNF.md`. Chapters A–F come from student notes, chapter G (R statements) is approved textbook knowledge. Always use the corrected version of anything in its error table (H1–H28), and never show the learner the ➕, ⚠, H and R markers.

Modules without `level` fields keep working as before.

## Quiz option balance (all topics)

The site shuffles option order, but option LENGTH can give the answer away. Write all four options of a question at a similar length and level of detail, so the correct one is not recognisable as the longest, most qualified or most "textbook-like". Across a topic, the correct option should be the strictly longest in no more than about a quarter of the questions. Explanations must never refer to an option by position ("az első válasz"), because the order is shuffled; name its content. Wrong options must be plausible and unambiguously wrong (for topics 11–15: wrong according to the course sources).

## Chapter structure: subheadings, official frame, equations

- **Subheadings** (`h3`/`h4` inside `html`) are shown in capitals by CSS. Write them in normal case; units and `IoT` keep their case.
- **Official frame**: `data/official.js` lists, per topic, which exact part of the official prompt is answered by which text (section id and subheading, `""` = the text before the first subheading). Only list text that the prompt really asks for; analogies, background and worked numbers stay outside. Renaming a subheading means updating this file.
- **Equations** stand on their own line, centred, with every part explained below:
  `<div class='eq' role='math' aria-label='spoken form'><i>D</i> = <span class='fr'><span>numerator</span><span>denominator</span></span></div><ul class='eq-parts'><li><strong>D</strong>: meaning</li>…</ul>`.
  Steps of a derivation use `class='eq is-step'` without a list. Calculations with numbers stay in the running text.

## Outline and figures

- **Outline**: chapters are grouped by subtopic, not by level. Put every new section id into `data/parts.js` (once), in learning order: `alap`, then `halado`, then `intenziv` within the subtopic. The level is shown as a label and used as a filter. Do not write "on the next level"; name the chapter instead.
- **Figure size** is relative and handled by the site (`.fig` in `style.css`, `sizeFigures` and `sideBySide` in `topic.js`): a drawing is limited by its column and by the height of the screen, and is never enlarged past 1.3x. Draw with a `viewBox` about 340 wide and at most about 450 high, text 13 or larger, and set no fixed width.
- **Interactive figures**: keep the drawing (one `svg`) and its controls as direct children of one container. From 720 px the drawing stands on the left and stays in view, the controls on the right; long lists and the closing note go below. A closing note over 170 characters folds under "Mit egyszerűsít az ábra?".

## The answer outline (`felelet-vazlat`)

The last chapter is a draft, written the way a student would note it on paper before the oral exam. One `<h3>` per part of the exam question, in the order of the question; `data/official.js` ties each heading to its part. Under it `<ul class="draft">` with keywords and half-sentences, at most one level below. Only the drawings to know by heart, no paragraphs. It starts with the memory thread (`Fonal`) and ends with `Le ne maradjon`.

## A chapter as a story (topics 08 and 09)

- Order: a scene (`.story`: what the learner wants to do and what goes wrong), the naive idea, why it fails, the solution, and only then its name. One example runs through the whole topic.
- `details.think`: a question to think about, the answer opens on a tap (and is open in print). `.say`: two or three sentences to say at the exam.
- `<div data-widget></div>` in the html puts the interactive part of the chapter there; without it the part goes to the end.

## Loops: figures that repeat by themselves

- `assets/loop.js`: `Loop.html("name", "caption")` in the html of a chapter. Common circuit loops are in `Loop.lib` (fet, npn, opendrain, wiredand, totem, tristate, npnshift, zener, bidir, schmitt); a module may add its own in `loops: { name: spec }` and pass them as the third argument.
- `{ h, secs, still, label, steps: [[start, text], …], draw(u, s) }`: u is the place in the loop (0…1), s the seconds since the start. `Loop.kit` has the symbols, moving dots (`FLOW`) and traces (`SCOPE`).
- The player adds pause and one button per step (holds and repeats that step). It stops off the screen and stands still with reduced motion; print shows the `still` moment.

## 3D figures

- `assets/solid.js` draws lit solids. A module lists its scenes in `solids: { name: spec }`; in the html a figure is `<div class="solid-fig" data-solid="name"><svg …plain sketch…></svg><p data-cap>caption</p></div>`. The sketch is required: it is shown by the "Vázlat" button, printed, and used where WebGL is missing. It should be what the learner can draw at the exam.
- `spec`: `label`, `cap`, `ratio`, `cam {yaw, pitch, at, r}`, `state`, `build(b, state)` and optionally `play {secs, steps, at(u), text(u)}`. The builder has `rod, drum, cone, beam, block, ball, arrow, turn, surface, label, spin`; `b.c` holds the theme colours. Convention: blue turns (R), orange slides (T), purple tool, green TCP.
- `Solid.kit` (`assets/solid-kit.js`) has ready parts: `arm` (six axes, from joint points), `down` (joint points for a tool that hangs down), `planar` (two links in a horizontal plane), `grip`, `pen`, `wrist`, `table`, `frame` (coordinate frame, seen through bodies), `dim`, `xmark`; `into(box, sketch, spec, onUse)` puts a view into a widget.
- `picks: [[text, state], …]` adds a row of buttons for the states of one figure. Graphs, timing diagrams, flow charts and the drawings to reproduce at the exam stay flat.
- In a widget call `Solid.view(host, spec, sketch, onUse)` and `set(state)` on every change; call `stop()` in the cleanup. Put it in a `div.solid-box`.

# NIK IoT záróvizsga – study site

Study site for the IoT / embedded systems / robotics final exam (official topic list 2026/27/1), published with GitHub Pages:

**https://kempf09.github.io/NIK_IOT_FinalExam/**

Open it on any device. On a phone, use "Add to Home Screen" to get it like an app.
All study content and UI text is Hungarian. Plain HTML/CSS/JS: no build step, no libraries, no network calls.

## Pages

| Page | What it shows |
|---|---|
| `index.html` – Áttekintés | Study stats (today / this week / all time, streak, sections done, quiz accuracy, flashcards reviewed), a 14-day minutes chart, all 20 topics grouped by subject with status, time, sections and quiz scores, and export/import. |
| `topic.html?id=NN` | The official exam prompt, then the walkthrough (sections with interactive widgets and key points, "Megértettem" per section), flashcards and quiz for that topic. Topics without material show the prompt and "Hamarosan". |
| `practice.html#cards` / `#quiz` | Flashcards and quiz across all topics that have material, filterable by subject and topic. |

## Files

- `data/syllabus.js` – the 20 official topics in 4 subjects. `module: true` marks topics whose module exists.
- `data/parts.js` – the outline of every topic: subtopics in learning order and their chapters from simple to deep. Every section id must be listed once.
- `data/official.js` – which text answers which part of the official prompt (green frames and the chapter list under the prompt).
- `topics/tNN.js` – one module per topic (walkthrough sections, widgets, flashcards, quiz, sources).
- `assets/tracker.js` – all stats storage, export and import.
- `assets/common.js` – module loader, shared flashcard and quiz components.
- `assets/draw.js` – "Rajz" tab: rebuild key drawings from parts in a full-screen workspace; grading, magnets, autosave, repetition.
- `assets/shell.js` – loaded in `<head>`: dark/light theme, reading mode (word beginnings in bold, `<strong>` highlighted; chapter text only), menu in the header and hiding it while scrolling. Settings are kept in `localStorage` (`nikiot.theme`, `nikiot.read`).
- `assets/loop.js` – animated figures that repeat (transistors, open-drain line, level shifters), with pause and step buttons.
- `assets/solid.js` – small 3D renderer (WebGL, no library) for figures: lit solids, shadow, turning by hand, view buttons, movement, and the plain sketch as an alternative.
- `assets/solid-kit.js` – robot arms, grippers, tables and coordinate frames for these figures (topics 18–20).
- `assets/dashboard.js`, `assets/topic.js`, `assets/practice.js` – page scripts.
- `assets/style.css` – styles; colours only via CSS variables (light and dark).

## Adding a topic

1. Write `topics/tNN.js` following [`docs/topic-module-spec.md`](docs/topic-module-spec.md).
2. Set `"module": true` for that topic in `data/syllabus.js`.

The loader injects `topics/tNN.js` for every topic flagged `module: true`; a missing file is tolerated and the topic shows "Hamarosan".

## Publishing changes (cache-busting)

Every local script and stylesheet is included with the same `?v=<version>` query, and topic modules are loaded with that version too (read from the `common.js` tag). After changing any file, bump the version in all pages at once:

```sh
sed -i 's/?v=20261217a/?v=NEWVERSION/g' index.html topic.html practice.html 404.html
```

The pages carry a Content-Security-Policy (`default-src 'self'`): no inline scripts, no external resources. Inline SVG and `style` attributes are allowed.

## Stats, export and import

- Time counts only while the tab is visible **and** there was input (tap, click, key, scroll, mouse movement) or widget use in the last 60 seconds. Opening a page or returning to its tab also counts as activity, so up to 60 s can be credited after that without further input. Time is credited to the open topic, or to "general" on the overview and practice pages. Dates are local.
- Stats are stored per browser under one key (`nikiot.stats.v1`) and grouped by a random device id, so data from several devices can be combined.
- **Exportálás** downloads a JSON file. **Importálás** on another device merges it: each device's data is kept separately and replaced only by a newer copy of the same device, so importing the same file twice never double counts. The overview shows the sum of all devices. Imported files are validated strictly and never executed.
- If the browser cannot store data (private mode, storage full), the pages show a warning that stats will be lost.
- Unreadable stored entries are dropped individually (the rest is kept); the previous raw data is kept once under `nikiot.stats.v1.backup`.
- Import never overwrites this device's own data.
- Real cross-device sync can be added later as an adapter in `assets/tracker.js` (see the `SYNC ADAPTER` comment); no other file needs to change.

## Notes

This repository is public. Do not commit university lecture slides or anything secret.

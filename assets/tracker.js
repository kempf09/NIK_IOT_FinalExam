// Study tracker: all statistics live here. (assets/draw.js keeps unfinished drawings, a few modules keep view settings.)
//
// State (one versioned key, data grouped per device):
//   { version: 1, me: "<this device's id>",
//     devices: { [deviceId]: { name, rev, updated,
//       days:      { "YYYY-MM-DD": { [topicId | "general"]: seconds } },
//       sections:  { [topicId]: [sectionId, ...] },
//       quiz:      { [topicId]: [{ t, score, total }] },
//       cards:     { [topicId]: { [cardKey]: { k: knownCount, a: againCount, t: lastTimestamp } } },
//       confident: { [topicId]: { on: bool, t: timestamp } },        (latest t wins across devices)
//       drawings: { [topicId]: { [drawingId]: { n: days it was drawn right, t: last time } } } } } }
//
// A device only ever writes its own bucket. Totals are merged across all buckets
// (time summed, sections unioned, quiz results concatenated). Import replaces a
// device's bucket when the incoming copy has a higher `rev` (never this device's own
// bucket), so importing the same file twice never double counts.
//
// SYNC ADAPTER: cloud sync plugs in at two places only:
//   1. after `save()` -> push this device's bucket (state.devices[state.me]) to the server;
//   2. on pull -> pass the downloaded { version, devices } object to `mergeState()`
//      (same rules as importJSON), then `save()` and `emit()`.
// Nothing else in the site needs to change.
(function () {
  "use strict";

  const KEY = "nikiot.stats.v1";
  const VERSION = 1;
  const ACTIVE_WINDOW_MS = 60000; // input within the last 60 s counts as active
  const TICK_MS = 5000;
  const MAX_FILE_BYTES = 2 * 1024 * 1024;

  const RE_DEVICE = /^[a-z0-9-]{4,64}$/;
  const RE_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const RE_TOPIC = /^\d{2}$/;
  const RE_TIMEKEY = /^(\d{2}|general)$/;
  const RE_SECTION = /^[a-z0-9][a-z0-9-]{0,79}$/;
  const RE_CARDKEY = /^[a-z0-9]{1,16}$/;
  const FORBIDDEN = new Set(["__proto__", "constructor", "prototype"]);

  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const isNum = (v, max) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max;
  const isInt = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const map = () => Object.create(null); // prototype-free maps for every keyed collection
  const okKey = (re, k) => typeof k === "string" && !FORBIDDEN.has(k) && re.test(k);

  function pad(n) { return String(n).padStart(2, "0"); }
  function dateKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function today() { return dateKey(new Date()); }
  // A real calendar date (no 2026-02-31), not later than tomorrow (allows for time-zone differences).
  function validDate(k) {
    const m = RE_DATE.exec(k);
    if (!m) return false;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (dateKey(d) !== k || +m[1] < 2000) return false;
    const n = new Date();
    return k <= dateKey(new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1));
  }

  function randomId() {
    const a = new Uint8Array(8);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return "d-" + Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
  }

  function defaultName() {
    const ua = navigator.userAgent || "";
    const kind = /iPhone|Android.+Mobile|Mobile/.test(ua) ? "Telefon" : /iPad|Android|Tablet/.test(ua) ? "Tablet" : "Számítógép";
    return kind;
  }

  function emptyBucket(name) {
    return { name: name || defaultName(), rev: 0, updated: 0, days: map(), sections: map(), quiz: map(), cards: map(), confident: map(), drawings: map() };
  }

  // ---------- validation (used for both stored and imported data; never executes anything) ----------
  // strict (import): any bad entry rejects the whole file.
  // lenient (own storage): bad entries are dropped, everything else is kept.
  function cleanBucket(b, lenient) {
    if (!isObj(b)) throw new Error("hibás eszköz-adat");
    const each = (fn) => { try { fn(); } catch (e) { if (!lenient) throw e; dropped++; } };
    const out = emptyBucket("");
    out.name = typeof b.name === "string" ? b.name.slice(0, 60) : "Eszköz";
    out.rev = isInt(b.rev, 1e12) ? b.rev : 0;
    out.updated = isNum(b.updated, 1e14) ? b.updated : 0;

    const part = (name, fn) => {
      if (b[name] === undefined) return;
      each(() => { if (!isObj(b[name])) throw new Error("hibás " + name); });
      if (isObj(b[name])) for (const k of Object.keys(b[name])) each(() => fn(k, b[name][k]));
    };
    part("days", (d, v) => {
      if (!validDate(d) || !isObj(v)) throw new Error("hibás dátum: " + d.slice(0, 20));
      const day = map();
      for (const k of Object.keys(v)) {
        if (!okKey(RE_TIMEKEY, k) || !isNum(v[k], 86400)) throw new Error("hibás időadat");
        day[k] = v[k];
      }
      out.days[d] = day;
    });
    part("sections", (t, arr) => {
      if (!okKey(RE_TOPIC, t) || !Array.isArray(arr) || arr.length > 200) throw new Error("hibás sections");
      if (!arr.every((s) => okKey(RE_SECTION, s))) throw new Error("hibás fejezet-azonosító");
      out.sections[t] = Array.from(new Set(arr));
    });
    part("quiz", (t, arr) => {
      if (!okKey(RE_TOPIC, t) || !Array.isArray(arr) || arr.length > 5000) throw new Error("hibás quiz");
      out.quiz[t] = arr.map((r) => {
        if (!isObj(r) || !isNum(r.t, 1e14) || !isInt(r.total, 1000) || !isInt(r.score, 1000) || r.score > r.total || r.total === 0)
          throw new Error("hibás kvíz-eredmény");
        return { t: r.t, score: r.score, total: r.total };
      });
    });
    part("cards", (t, m) => {
      if (!okKey(RE_TOPIC, t) || !isObj(m)) throw new Error("hibás cards");
      const keys = Object.keys(m);
      if (keys.length > 2000) throw new Error("túl sok kártya");
      const cm = map();
      for (const k of keys) {
        const c = m[k];
        if (!okKey(RE_CARDKEY, k) || !isObj(c) || !isInt(c.k, 1e6) || !isInt(c.a, 1e6) || !isNum(c.t, 1e14)) throw new Error("hibás kártya-adat");
        cm[k] = { k: c.k, a: c.a, t: c.t };
      }
      out.cards[t] = cm;
    });
    part("confident", (t, c) => {
      if (!okKey(RE_TOPIC, t) || !isObj(c) || typeof c.on !== "boolean" || !isNum(c.t, 1e14)) throw new Error("hibás confident");
      out.confident[t] = { on: c.on, t: c.t };
    });
    part("drawings", (t, m) => {
      if (!okKey(RE_TOPIC, t) || !isObj(m) || Object.keys(m).length > 100) throw new Error("hibás drawings");
      const dm = map();
      for (const k of Object.keys(m)) {
        const c = m[k];
        if (!okKey(RE_SECTION, k) || !isObj(c) || !isInt(c.n, 1e5) || !isNum(c.t, 1e14)) throw new Error("hibás rajz-adat");
        dm[k] = { n: c.n, t: c.t };
      }
      out.drawings[t] = dm;
    });
    return out;
  }
  let dropped = 0;

  function cleanState(s, lenient) {
    if (!isObj(s) || s.version !== VERSION || !isObj(s.devices)) throw new Error("ismeretlen fájlformátum");
    const ids = Object.keys(s.devices);
    if (ids.length > 50 && !lenient) throw new Error("túl sok eszköz");
    const devices = map();
    for (const id of ids.slice(0, 50)) {
      try {
        if (!okKey(RE_DEVICE, id)) throw new Error("hibás eszköz-azonosító");
        devices[id] = cleanBucket(s.devices[id], lenient);
      } catch (e) { if (!lenient) throw e; dropped++; }
    }
    return { version: VERSION, devices };
  }

  // ---------- load / save ----------
  let state;
  let storageOk = true;

  function backup(raw) {
    // Keep exactly one backup of unreadable data (overwritten each time).
    try { localStorage.setItem(KEY + ".backup", raw); } catch (e) { /* ignore */ }
  }

  function load() {
    let raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { storageOk = false; }
    let s = null, me = null;
    dropped = 0;
    try { // remove leftovers of the old multi-backup scheme
      for (let i = localStorage.length - 1; i >= 0; i--) { const k = localStorage.key(i); if (k && k.indexOf(KEY + ".broken-") === 0) localStorage.removeItem(k); }
    } catch (e) { /* ignore */ }
    if (raw) {
      let parsed = null;
      try { parsed = JSON.parse(raw); } catch (e) { /* unreadable */ }
      if (parsed && typeof parsed.me === "string" && okKey(RE_DEVICE, parsed.me)) me = parsed.me;
      if (!me) { const m = /"me"\s*:\s*"([a-z0-9-]{4,64})"/.exec(raw); if (m) me = m[1]; }
      try {
        s = cleanState(parsed, true);
      } catch (e) {
        s = null;
      }
      if (!s || dropped) {
        console.warn("Tracker: " + (s ? dropped + " unreadable stored entries dropped" : "stored data unreadable") + "; backup kept under " + KEY + ".backup");
        backup(raw);
      }
    }
    if (!s) s = { version: VERSION, devices: map() };
    s.me = me || randomId();
    if (!has(s.devices, s.me)) s.devices[s.me] = emptyBucket();
    return s;
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
      storageOk = true;
    } catch (e) {
      if (storageOk) console.warn("Tracker: save failed", e);
      storageOk = false;
    }
    // SYNC ADAPTER hook (1): push state.devices[state.me] here.
  }

  const listeners = new Set();
  function emit() { listeners.forEach((fn) => { try { fn(); } catch (e) { console.warn(e); } }); }

  state = load();
  save();

  // Another tab changed the data: reload and notify.
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    state = load();
    emit();
  });

  function mine() { return state.devices[state.me]; }
  function touch() {
    const b = mine();
    b.rev += 1;
    b.updated = Date.now();
    save();
    emit();
  }

  // ---------- write API (own device only) ----------
  function addTime(topicId, seconds) {
    const k = RE_TOPIC.test(String(topicId)) ? String(topicId) : "general";
    if (!(seconds > 0)) return;
    const b = mine();
    const d = today();
    const day = b.days[d] || (b.days[d] = map());
    day[k] = Math.min(86400, Math.round(((day[k] || 0) + seconds) * 10) / 10);
    touch();
  }

  function markSection(topicId, sectionId, done) {
    if (!RE_TOPIC.test(topicId) || !RE_SECTION.test(sectionId)) return;
    const b = mine();
    const list = new Set(b.sections[topicId] || []);
    if (done === false) list.delete(sectionId); else list.add(sectionId);
    b.sections[topicId] = Array.from(list);
    touch();
  }

  function recordQuiz(topicId, score, total) {
    if (!RE_TOPIC.test(topicId) || !isInt(total, 1000) || total === 0 || !isInt(score, total)) return;
    const b = mine();
    (b.quiz[topicId] || (b.quiz[topicId] = [])).push({ t: Date.now(), score, total });
    touch();
  }

  function recordCard(topicId, cardKey, known) {
    if (!RE_TOPIC.test(topicId) || !RE_CARDKEY.test(cardKey)) return;
    const b = mine();
    const m = b.cards[topicId] || (b.cards[topicId] = map());
    const c = m[cardKey] || (m[cardKey] = { k: 0, a: 0, t: 0 });
    if (known) c.k += 1; else c.a += 1;
    c.t = Date.now();
    touch();
  }

  function setConfident(topicId, on) {
    if (!RE_TOPIC.test(topicId)) return;
    mine().confident[topicId] = { on: !!on, t: Date.now() };
    touch();
  }

  // A drawing was completed without mistakes. `n` counts days, not repeats within a day. `when` only for moving old records.
  function recordDrawing(topicId, id, when) {
    if (!RE_TOPIC.test(topicId) || !okKey(RE_SECTION, id)) return;
    const all = mine().drawings, m = all[topicId] || (all[topicId] = map()), c = m[id] || (m[id] = { n: 0, t: 0 }), t = when || Date.now();
    if (!c.n || dateKey(new Date(c.t)) !== dateKey(new Date(t))) c.n++;
    c.t = Math.max(c.t, t);
    touch();
  }

  function setDeviceName(name) {
    mine().name = String(name || "").trim().slice(0, 60) || defaultName();
    touch();
  }

  // ---------- read API (merged across devices) ----------
  function weekStart(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const dow = (x.getDay() + 6) % 7; // Monday = 0
    x.setDate(x.getDate() - dow);
    return x;
  }

  function getSummary() {
    const perDay = map();   // date -> seconds
    const perTopic = map();    // topicId -> { seconds, sections:Set, quiz:[], cards:{key:{k,a}}, confident }
    const T = (id) => perTopic[id] || (perTopic[id] = { seconds: 0, sections: new Set(), quiz: [], cards: map(), confident: false, drawings: map() });
    let general = 0;

    for (const id of Object.keys(state.devices)) {
      const b = state.devices[id];
      for (const d of Object.keys(b.days)) {
        for (const k of Object.keys(b.days[d])) {
          const s = b.days[d][k];
          perDay[d] = (perDay[d] || 0) + s;
          if (k === "general") general += s; else T(k).seconds += s;
        }
      }
      for (const t of Object.keys(b.sections)) b.sections[t].forEach((s) => T(t).sections.add(s));
      for (const t of Object.keys(b.quiz)) T(t).quiz.push(...b.quiz[t]);
      for (const t of Object.keys(b.cards)) {
        const tc = T(t).cards;
        for (const k of Object.keys(b.cards[t])) {
          const c = b.cards[t][k];
          const m = tc[k] || (tc[k] = { k: 0, a: 0, t: 0 });
          m.k += c.k; m.a += c.a; m.t = Math.max(m.t, c.t);
        }
      }
    }
    for (const id of Object.keys(state.devices)) {
      const dr = state.devices[id].drawings;
      for (const t of Object.keys(dr)) for (const k of Object.keys(dr[t])) {
        const m = T(t).drawings[k] || (T(t).drawings[k] = { n: 0, t: 0 });
        m.n += dr[t][k].n; m.t = Math.max(m.t, dr[t][k].t);
      }
    }
    // "Confident" is last-writer-wins per topic across devices, so unticking on any device works.
    const conf = map();
    for (const id of Object.keys(state.devices)) {
      const c = state.devices[id].confident;
      for (const t of Object.keys(c)) if (!conf[t] || c[t].t > conf[t].t) conf[t] = c[t];
    }
    Object.keys(conf).forEach((t) => { if (conf[t].on) T(t).confident = true; });

    for (const t of Object.keys(perTopic)) perTopic[t].quiz.sort((a, b) => a.t - b.t);

    const now = new Date();
    const todayKey = dateKey(now);
    const ws = dateKey(weekStart(now));
    let week = 0, all = 0;
    for (const d of Object.keys(perDay)) {
      all += perDay[d];
      if (d >= ws && d <= todayKey) week += perDay[d];
    }
    // Streak: consecutive days with >= 60 s, ending today (or yesterday if nothing yet today).
    let streak = 0;
    const cur = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (!((perDay[dateKey(cur)] || 0) >= 60)) cur.setDate(cur.getDate() - 1);
    while ((perDay[dateKey(cur)] || 0) >= 60) { streak++; cur.setDate(cur.getDate() - 1); }

    let qScore = 0, qTotal = 0, cardsReviewed = 0;
    for (const t of Object.keys(perTopic)) {
      perTopic[t].quiz.forEach((r) => { qScore += r.score; qTotal += r.total; });
      for (const k of Object.keys(perTopic[t].cards)) cardsReviewed += perTopic[t].cards[k].k + perTopic[t].cards[k].a;
    }

    return {
      today: perDay[todayKey] || 0, week, all, general, streak,
      perDay, perTopic,
      quizScore: qScore, quizTotal: qTotal,
      quizAccuracy: qTotal ? qScore / qTotal : null,
      cardsReviewed,
      deviceCount: Object.keys(state.devices).length,
    };
  }

  function lastDays(n) {
    const out = [];
    const sum = getSummary().perDay;
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const k = dateKey(d);
      out.push({ date: k, d, seconds: sum[k] || 0 });
    }
    return out;
  }

  function getDevices() {
    return Object.keys(state.devices).map((id) => ({ id, name: state.devices[id].name, updated: state.devices[id].updated, me: id === state.me }));
  }

  // ---------- export / import ----------
  function exportJSON() {
    return JSON.stringify({ app: "nik-iot-study", version: VERSION, exported: new Date().toISOString(), devices: state.devices }, null, 1);
  }

  // Merge rule shared by import and (future) sync pull: per device, the copy with the higher rev wins.
  function mergeState(clean) {
    let replaced = 0, skipped = 0;
    for (const id of Object.keys(clean.devices)) {
      if (id === state.me) { skipped++; continue; } // this device's own data is never overwritten from outside
      const inc = clean.devices[id];
      const cur = has(state.devices, id) ? state.devices[id] : null;
      if (!cur || inc.rev > cur.rev) { state.devices[id] = inc; replaced++; } else skipped++;
    }
    return { replaced, skipped };
  }

  function importJSON(text) {
    try {
      if (typeof text !== "string") throw new Error("nem szöveg");
      if (text.length > MAX_FILE_BYTES) throw new Error("túl nagy fájl");
      let parsed;
      try { parsed = JSON.parse(text); } catch (e) { throw new Error("nem érvényes JSON"); }
      const clean = cleanState(parsed);
      const r = mergeState(clean);
      save();
      emit();
      return { ok: true, replaced: r.replaced, skipped: r.skipped };
    } catch (e) {
      return { ok: false, error: e.message };
    }
  }

  // ---------- active-time tracking ----------
  let lastInput = 0;
  let sessionTopic = null;
  let lastTick = 0;
  let timer = null;
  function activity() { lastInput = Date.now(); }

  function tick() {
    const now = Date.now();
    const dt = now - lastTick;
    lastTick = now;
    if (document.visibilityState !== "visible") return;
    if (now - lastInput > ACTIVE_WINDOW_MS) return;
    // Cap so a suspended laptop / throttled tab never adds a big jump.
    const sec = Math.min(dt, TICK_MS * 2) / 1000;
    if (sec > 0) addTime(sessionTopic, sec);
  }

  function startSession(topicId) {
    sessionTopic = RE_TOPIC.test(String(topicId)) ? String(topicId) : "general";
    if (timer) return;
    ["pointerdown", "pointermove", "keydown", "scroll", "touchstart", "wheel"].forEach((ev) =>
      window.addEventListener(ev, activity, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") { lastTick = Date.now(); activity(); } else tick();
    });
    window.addEventListener("pagehide", tick);
    lastTick = Date.now();
    activity(); // opening a page is an interaction
    timer = setInterval(tick, TICK_MS);
  }

  window.Tracker = {
    // write
    addTime, markSection, recordQuiz, recordCard, recordDrawing, setConfident, setDeviceName,
    // read
    getSummary, lastDays, getDevices,
    get deviceId() { return state.me; },
    get storageOk() { return storageOk; }, // false: stats cannot be saved in this browser (private mode, full, blocked)
    get deviceName() { return mine().name; },
    // files
    exportJSON, importJSON,
    // live time tracking
    startSession, activity,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // helpers
    dateKey,
  };
})();

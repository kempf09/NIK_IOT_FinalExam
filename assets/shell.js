// Page shell, loaded in <head> before anything is drawn: colour theme, reading mode, the menu in the header.
// Theme: dark unless the visitor chose light. Reading mode: word beginnings in bold, what is bold otherwise is highlighted.
// Both are kept on this device (localStorage) and set as attributes of <html>: data-theme, data-read.
(function () {
  "use strict";
  const root = document.documentElement;
  const get = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked: the choice lasts for this page */ } };
  const theme = (v) => { root.dataset.theme = v === "light" ? "light" : "dark"; };
  const mode = (v) => { if (v === "on") root.dataset.read = "on"; else delete root.dataset.read; };
  root.classList.add("js"); theme(get("nikiot.theme")); mode(get("nikiot.read"));

  // ---------- reading mode ----------
  const SKIP = "svg,style,button,code,pre,h3,h4,th,sub,sup,.solid,.solid-fig,.loop-fig,.eq,.fr,.rt,.mx,.official-tag,.widget,.wb";
  const start = (n) => (n < 4 ? Math.ceil(n / 2) : Math.ceil(n * 0.4)); // letters in bold out of n
  let page = null; // the chapter on the screen
  function wrap(box) {
    const W = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), L = [];
    while (W.nextNode()) { const t = W.currentNode; if (/\p{L}{2}/u.test(t.data) && !t.parentElement.closest(SKIP)) L.push(t); }
    L.forEach((t) => {
      const f = document.createDocumentFragment(); let at = 0;
      for (const m of t.data.matchAll(/[\p{L}\u00ad]{2,}/gu)) { // single letters stay as they are: articles and symbols of quantities
        if (!/[aáeéiíoóöőuúüű]/i.test(m[0]) || m[0] === m[0].toUpperCase()) continue; // units and abbreviations: nm, Hz, TCP
        const n = start(m[0].replace(/\u00ad/g, "").length); let i = 0, k = 0;
        while (k < n) if (m[0][i++] !== "\u00ad") k++;
        const b = document.createElement("b"); b.className = "wb"; b.textContent = m[0].slice(0, i);
        f.append(t.data.slice(at, m.index), b); at = m.index + i;
      }
      f.append(t.data.slice(at)); t.replaceWith(f);
    });
  }
  function read(article) { // called after a chapter is drawn, and again when the switch is used
    if (article) page = article;
    if (!page) return;
    const old = page.querySelectorAll("b.wb"), up = new Set(); old.forEach((b) => { up.add(b.parentNode); b.replaceWith(b.textContent); }); up.forEach((p) => p.normalize());
    if (root.dataset.read) page.querySelectorAll(".section-html,.keypoints ul").forEach(wrap);
  }
  window.Shell = { read };

  // ---------- header: menu button, settings, hiding ----------
  function build() {
    const head = document.querySelector("body > header"), nav = head && head.querySelector("nav"); if (!nav) return;
    const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const btn = mk("button", "menu-btn"), panel = mk("div", "menu"); btn.type = "button"; panel.id = "menu"; panel.hidden = true;
    btn.setAttribute("aria-controls", "menu"); btn.append(mk("span", "menu-icon"), mk("span", "", "Menü"));
    const open = (on) => { panel.hidden = !on; btn.setAttribute("aria-expanded", String(on)); }; open(false);
    function toggle(name, note, isOn, use) {
      const b = mk("button", "switch"), t = mk("span", "switch-text"), s = mk("span", "switch-note", note); b.type = "button"; b.setAttribute("role", "switch");
      t.append(mk("span", "", name), s); s.id = "sw-" + isOn.name; b.setAttribute("aria-label", name); b.setAttribute("aria-describedby", s.id); b.append(t, mk("span", "switch-dot"));
      const show = () => b.setAttribute("aria-checked", String(isOn())); show();
      b.addEventListener("click", () => { use(!isOn()); show(); }); return b;
    }
    const set1 = mk("div", "menu-set"); set1.setAttribute("role", "group"); set1.setAttribute("aria-label", "Megjelenés");
    set1.append(
      toggle("Világos mód", "Világos háttér, sötét betűk", function light() { return root.dataset.theme === "light"; }, (on) => { const v = on ? "light" : "dark"; theme(v); set("nikiot.theme", v); window.dispatchEvent(new Event("themechange")); }),
      toggle("Olvasássegítő mód", "A tananyagban félkövér szókezdetek, a fontos részek kiemelve. ADHD esetén segíthet.", function reading() { return !!root.dataset.read; }, (on) => { const v = on ? "on" : "off"; mode(v); set("nikiot.read", v); read(); }));
    nav.before(panel); panel.append(nav, set1); panel.before(btn);
    btn.addEventListener("click", () => open(panel.hidden));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) open(false); });
    document.addEventListener("click", (e) => { if (!panel.hidden && !head.contains(e.target)) open(false); });
    head.addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); } });
    head.addEventListener("focusout", (e) => { if (e.relatedTarget && !head.contains(e.relatedTarget)) open(false); });
    // Hidden while scrolling down, back on scrolling up; stays while the menu is open or the keyboard is in it.
    let y = window.scrollY;
    const bar = (off) => root.classList.toggle("bar-off", off);
    window.addEventListener("scroll", () => {
      const n = Math.max(0, Math.min(window.scrollY, root.scrollHeight - window.innerHeight)); // no rubber band
      if (n < 60 || !panel.hidden || head.querySelector(":focus-visible")) bar(false); else if (n > y + 4) bar(true); else if (n < y - 6) bar(false); else return;
      y = n;
    }, { passive: true });
    head.addEventListener("focusin", () => { if (head.querySelector(":focus-visible")) bar(false); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();
})();

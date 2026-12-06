import { animate as aAnimate, stagger as aStagger } from "animejs";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const M = window.Motion;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

/* ---------- Navigation ---------- */
function initNav() {
  const burger = $("#burger-menu");
  const links = $("#nav-links");
  const nav = $("#main-nav");
  const menuItems = () => [burger, ...$$("a[href]", links)].filter(Boolean);
  const isOpen = () => links.classList.contains("active");

  const setOpen = (open, { restoreFocus = false } = {}) => {
    const wasOpen = isOpen();
    links.classList.toggle("active", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Menü schliessen" : "Menü öffnen");
    document.body.style.overflow = open ? "hidden" : "";
    // Beim Schliessen (Escape, Resize) den Fokus zum Burger zurückgeben.
    if (!open && wasOpen && restoreFocus) burger.focus();
  };

  burger?.addEventListener("click", () => setOpen(!isOpen(), { restoreFocus: true }));
  $$("a", links).forEach((a) => a.addEventListener("click", () => setOpen(false)));
  window.addEventListener("resize", () =>
    window.innerWidth >= 768 && setOpen(false, { restoreFocus: links.contains(document.activeElement) })
  );

  // Escape schliesst das Menü, Tab/Shift+Tab bleiben im geöffneten Menü.
  document.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false, { restoreFocus: true });
      return;
    }
    if (e.key !== "Tab") return;
    const items = menuItems();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const current = document.activeElement;
    const inside = items.includes(current);
    const atEdge = e.shiftKey ? current === first || !inside : current === last || !inside;
    if (atEdge) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  });

  const bar = $("#scroll-progress");
  const onScroll = () => {
    nav.classList.toggle("nav--scrolled", window.scrollY > 10);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- Theme toggle ---------- */
function initTheme() {
  $("#theme-toggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {}
    window.dispatchEvent(new CustomEvent("themechange", { detail: next }));
  });
}

/* ---------- Scroll reveals (Motion) ---------- */
function initReveals() {
  const items = $$("[data-reveal]");
  if (reduceMotion) return;
  // Motion.js kann blockiert sein oder gar nicht laden. Dann darf die
  // `js`-Klasse nicht stehen bleiben, sonst bleiben alle Reveal-Inhalte
  // unsichtbar (opacity: 0 in site.css).
  if (!M || typeof M.inView !== "function" || typeof M.animate !== "function") {
    document.documentElement.classList.remove("js");
    return;
  }
  items.forEach((el, i) => {
    M.inView(
      el,
      () => {
        // stagger siblings that enter together (cards in a grid)
        const delay = (i % 3) * 0.08;
        M.animate(el, { opacity: [0, 1], transform: ["translateY(28px)", "translateY(0px)"] }, { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] });
      },
      { amount: 0.2 }
    );
  });
}

/* ---------- Hero text (Anime.js) ---------- */
function initHeroText() {
  const title = $("#hero-title");
  if (!title || reduceMotion) return;
  const lines = $$(".line", title);
  lines.forEach((l) => {
    l.innerHTML = `<span style="display:inline-block">${l.innerHTML}</span>`;
  });
  const inner = lines.map((l) => l.firstElementChild);
  inner.forEach((el) => (el.style.transform = "translateY(110%)"));
  aAnimate(inner, { translateY: ["110%", "0%"], duration: 1100, delay: aStagger(120, { start: 150 }), ease: "outExpo" });
  const rest = $$("[data-hero-in]");
  rest.forEach((el) => (el.style.opacity = 0));
  aAnimate(rest, { opacity: [0, 1], translateY: [20, 0], duration: 900, delay: aStagger(120, { start: 500 }), ease: "outQuart" });
}

/* ---------- Timeline line draws with scroll ---------- */
function initTimeline() {
  const tl = $("#timeline");
  const fill = tl && $(".timeline-line i", tl);
  if (!fill) return;
  if (reduceMotion || !M) {
    fill.style.transform = "scaleY(1)";
    return;
  }
  M.scroll(M.animate(fill, { transform: ["scaleY(0)", "scaleY(1)"] }, { ease: "linear" }), {
    target: tl,
    offset: ["start 80%", "end 60%"],
  });
}

/* ---------- Pillar cursor glow ---------- */
function initGlow() {
  $$(".pillar").forEach((el) =>
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    })
  );
}

/* ---------- Blog filter + search ---------- */
function initBlogFilter() {
  const grid = $("#blog-post-grid");
  if (!grid) return;
  const pills = $$(".blog-pill");
  const cards = $$(".blog-card", grid);
  const empty = $("#blog-empty-state");
  const search = $("#blog-search");
  const resultCount = $("[data-result-count]");
  const knownCategories = new Set(pills.map((pill) => pill.dataset.category));
  let category = "all";

  const apply = () => {
    const q = (search?.value || "").trim().toLowerCase();
    let visible = 0;
    cards.forEach((card) => {
      const cardCategory = (card.dataset.category || "").toLowerCase();
      const okCat = category === "all" || cardCategory === category.toLowerCase();
      const okQ = !q || (card.dataset.search || "").toLowerCase().includes(q);
      const show = okCat && okQ;
      card.hidden = !show;
      card.style.display = show ? "" : "none";
      if (show) {
        visible++;
        card.classList.toggle("blog-card--featured", visible === 1 && category === "all" && !q);
        if (!reduceMotion) aAnimate(card, { opacity: [0, 1], translateY: [16, 0], duration: 500, ease: "outQuart" });
      }
    });
    if (empty) empty.hidden = visible !== 0;
    if (resultCount) {
      resultCount.textContent =
        visible === 1 ? "1 Beitrag gefunden" : `${visible} Beiträge gefunden`;
    }
  };

  const setCategory = (next, updateUrl = false) => {
    const requested = (next || "all").toLowerCase();
    category = knownCategories.has(requested) ? requested : "all";

    pills.forEach((pill) => {
      const active = pill.dataset.category === category;
      pill.classList.toggle("active", active);
      pill.setAttribute("aria-pressed", String(active));
    });

    if (updateUrl) {
      const url = new URL(window.location.href);
      if (category === "all") {
        url.searchParams.delete("kategorie");
      } else {
        url.searchParams.set("kategorie", category);
      }
      window.history.replaceState(null, "", url);
    }

    apply();
  };

  pills.forEach((pill) =>
    pill.addEventListener("click", () => setCategory(pill.dataset.category, true))
  );
  search?.addEventListener("input", apply);

  // Deep-Link: /blogs/?kategorie=technik
  const initialCategory = new URLSearchParams(window.location.search).get("kategorie");
  setCategory(initialCategory || "all");
}

/* ---------- Copy feed link ---------- */
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }
  // Fallback for browsers/contexts without the async clipboard API
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const ok = document.execCommand("copy");
  field.remove();
  if (!ok) throw new Error("copy failed");
}

function initFeedCopy() {
  const buttons = $$("[data-copy-feed]");
  buttons.forEach((btn) => {
    const label = $("[data-copy-label]", btn);
    if (!label) return;
    const status = btn.parentElement?.querySelector("[data-copy-status]");
    const original = label.textContent.trim();
    const url = btn.dataset.feedUrl || new URL("/feed.xml", window.location.origin).href;
    let reset;

    btn.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await copyText(url);
        label.textContent = "Link kopiert";
        if (status) status.textContent = `Feed-Adresse kopiert: ${url}`;
      } catch {
        // Kein Zugriff auf die Zwischenablage: Adresse zum manuellen Kopieren zeigen
        label.textContent = original;
        if (status) status.textContent = `Feed-Adresse: ${url}`;
      }
      reset = setTimeout(() => {
        label.textContent = original;
        if (status) status.textContent = "";
      }, 3000);
    });
  });
}

/* ---------- Share post link ---------- */
function initShareCopy() {
  const buttons = $$("[data-copy-link]");
  buttons.forEach((btn) => {
    const label = $("[data-copy-link-label]", btn) || btn;
    const status = btn.closest(".post-share")?.querySelector("[data-copy-link-status]");
    const original = label.textContent.trim();
    // Immer die kanonische Adresse teilen, nicht die aktuell angezeigte URL.
    const url = btn.dataset.copyLink || $('link[rel="canonical"]')?.href || window.location.href;
    let reset;

    btn.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await copyText(url);
        label.textContent = "Link kopiert";
        if (status) status.textContent = "Link in die Zwischenablage kopiert.";
      } catch {
        label.textContent = original;
        if (status) status.textContent = `Link: ${url}`;
      }
      reset = setTimeout(() => {
        label.textContent = original;
        if (status) status.textContent = "";
      }, 3000);
    });
  });
}

/* ---------- Boot ---------- */
try {
  initNav();
  initTheme();
  initReveals();
  initHeroText();
  initTimeline();
  initGlow();
  initBlogFilter();
  initFeedCopy();
  initShareCopy();

  const canvas = $("#hero-canvas");
  if (canvas && !reduceMotion) {
    import("/js/hero.js").then((m) => m.initHero(canvas)).catch(() => document.documentElement.classList.add("no-webgl"));
  }
} catch (err) {
  console.error(err);
  document.documentElement.classList.remove("js"); // never leave content hidden
}

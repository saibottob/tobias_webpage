import { $, $$, reduceMotion } from "./dom.js";

/* ---------- Blog filter + search ---------- */
export function initBlogFilter() {
  const grid = $("#blog-post-grid");
  if (!grid) return;

  const pills = $$(".blog-pill");
  const cards = $$(".blog-card", grid);
  const empty = $("#blog-empty-state");
  const search = $("#blog-search");
  const resultCount = $("[data-result-count]");
  const knownCategories = new Set(pills.map((pill) => pill.dataset.category));
  let category = "all";

  // Animation ist optional: Filter und Suche funktionieren auch, wenn
  // Anime.js nicht geladen werden kann.
  let animateCards = null;
  if (!reduceMotion) {
    import("animejs")
      .then(({ animate }) => {
        animateCards = animate;
      })
      .catch((err) => console.error("[site] Anime.js konnte nicht geladen werden.", err));
  }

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
        if (animateCards) {
          animateCards(card, {
            opacity: [0, 1],
            translateY: [16, 0],
            duration: 500,
            ease: "outQuart",
          });
        }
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

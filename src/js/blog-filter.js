import { $, $$ } from "./dom.js";

export function matchesPost(post, { category, query }) {
  const okCategory = category === "all" || (post.category || "").toLowerCase() === category;
  const q = (query || "").trim().toLowerCase();
  return okCategory && (!q || (post.search || "").toLowerCase().includes(q));
}

/* ---------- Blog filter + search ---------- */
export function initBlogFilter() {
  const list = $("#blog-post-list");
  if (!list) return;

  const pills = $$(".blog-pill");
  const years = $$("[data-year]", list);
  const empty = $("#blog-empty-state");
  const search = $("#blog-search");
  const resultCount = $("[data-result-count]");
  const knownCategories = new Set(pills.map((pill) => pill.dataset.category));
  let category = "all";

  const apply = () => {
    let visible = 0;
    years.forEach((year) => {
      let inYear = 0;
      $$(".blog-row", year).forEach((row) => {
        const show = matchesPost(row.dataset, { category, query: search?.value });
        row.hidden = !show;
        if (show) inYear++;
      });
      // Jahre ohne Treffer ganz ausblenden, sonst bleibt eine leere Überschrift.
      year.hidden = inYear === 0;
      visible += inYear;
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
    pills.forEach((pill) =>
      pill.setAttribute("aria-pressed", String(pill.dataset.category === category))
    );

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
  setCategory(new URLSearchParams(window.location.search).get("kategorie"));
}

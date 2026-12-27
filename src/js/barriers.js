import { $, $$ } from "./dom.js";

export function toggleBarrier(open, index) {
  return open.map((value, i) => (i === index ? !value : value));
}

/* «Wege», solange eine Schranke offen ist, sonst «Gründe». */
export function barrierSummary(open) {
  return { title: open.some(Boolean) ? "open" : "closed", allOpen: open.every(Boolean) };
}

/* ---------- Politik: Schranken öffnen und schliessen ---------- */
export function initBarriers() {
  const root = $("[data-barriers]");
  if (!root) return;
  const items = $$("[data-barrier-item]", root);
  const parts = $$("[data-barrier-part]", root);
  const toggles = $$("[data-barrier-toggle]", root);
  const titles = $$("[data-barriers-title]", root);
  const allButtons = $$("[data-barriers-all]", root);
  let open = items.map((item) => item.dataset.open === "true");

  const render = () => {
    const summary = barrierSummary(open);
    items.forEach((item, i) => (item.dataset.open = String(open[i])));
    parts.forEach((part) => part.classList.toggle("is-open", open[part.dataset.barrierPart]));
    toggles.forEach((button) => {
      const isOpen = open[button.dataset.barrierToggle];
      button.setAttribute("aria-expanded", String(isOpen));
      if (button.classList.contains("barrier-hit")) {
        button.setAttribute(
          "aria-label",
          `Schranke ${button.dataset.label} ${isOpen ? "schliessen" : "öffnen"}`
        );
      }
    });
    titles.forEach((title) => (title.hidden = title.dataset.barriersTitle !== summary.title));
    allButtons.forEach((button) => {
      const pressed =
        button.dataset.barriersAll === "open" ? summary.allOpen : summary.title === "closed";
      button.setAttribute("aria-pressed", String(pressed));
    });
  };

  toggles.forEach((button) =>
    button.addEventListener("click", () => {
      const index = Number(button.dataset.barrierToggle);
      open = toggleBarrier(open, index);
      render();
      // Der Knopf unter dem Vorwand verschwindet beim Öffnen: Fokus weitergeben.
      if (!button.classList.contains("barrier-hit")) {
        $(".barrier-position", items[index])?.focus({ preventScroll: true });
      }
    })
  );
  allButtons.forEach((button) =>
    button.addEventListener("click", () => {
      open = open.map(() => button.dataset.barriersAll === "open");
      render();
    })
  );
  render();
  root.classList.add("is-ready");
}

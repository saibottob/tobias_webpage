import { $, $$ } from "./dom.js";

export function stationState(index, active) {
  if (index === active) return "active";
  return index < active ? "past" : "future";
}

/* ---------- Über mich: Stationen auf «Meine Reise» ---------- */
export function initStations() {
  const root = $("[data-stations]");
  if (!root) return;
  const buttons = $$("[data-station]", root);
  const cards = $$("[data-station-card]", root);

  const select = (active) => {
    root.style.setProperty("--active", active);
    buttons.forEach((button, i) => {
      button.dataset.state = stationState(i, active);
      button.setAttribute("aria-pressed", String(i === active));
    });
    cards.forEach((card, i) => (card.dataset.current = String(i === active)));
  };

  buttons.forEach((button, i) => button.addEventListener("click", () => select(i)));

  // Auf schmalen Bildschirmen beginnt der Weg bei der aktuellen Station rechts.
  const scroller = $("[data-stations-scroller]", root);
  if (scroller) scroller.scrollLeft = scroller.scrollWidth;
}

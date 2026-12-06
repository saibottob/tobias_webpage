import { $, $$ } from "./dom.js";

/* ---------- Navigation ---------- */
export function initNav() {
  const burger = $("#burger-menu");
  const links = $("#nav-links");
  if (!burger || !links) return;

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

  burger.addEventListener("click", () => setOpen(!isOpen(), { restoreFocus: true }));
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
}

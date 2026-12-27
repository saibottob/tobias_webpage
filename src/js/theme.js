import { $ } from "./dom.js";

export const THEME_COLORS = { light: "#F1F5F5", dark: "#091517" };

/* Eine gespeicherte Wahl gewinnt, sonst gilt die Einstellung des Geräts. */
export function resolveTheme(stored, prefersDark) {
  if (stored === "light" || stored === "dark") return stored;
  return prefersDark ? "dark" : "light";
}

function storedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch {
    return null;
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $("#theme-color")?.setAttribute("content", THEME_COLORS[theme]);
}

/* ---------- Theme toggle ----------
   Das Inline-Skript in base.html setzt den Startwert vor dem ersten Zeichnen. */
export function initTheme() {
  $("#theme-toggle")?.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem("theme", next);
    } catch {}
  });

  // Wechselt das Gerät (z. B. abends), folgt die Seite, solange nichts gewählt ist.
  window
    .matchMedia("(prefers-color-scheme: dark)")
    .addEventListener("change", (e) => applyTheme(resolveTheme(storedTheme(), e.matches)));
}

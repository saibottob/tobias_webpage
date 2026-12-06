import { $ } from "./dom.js";

/* ---------- Scroll progress + scrolled nav ---------- */
export function initScroll() {
  const nav = $("#main-nav");
  const bar = $("#scroll-progress");

  const onScroll = () => {
    nav?.classList.toggle("nav--scrolled", window.scrollY > 10);
    if (!bar) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
  };

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

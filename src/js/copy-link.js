import { $, $$ } from "./dom.js";

/* ---------- Clipboard helpers ---------- */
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

/* ---------- Copy feed link ---------- */
export function initFeedCopy() {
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

/* ---------- Copy e-mail address ---------- */
export function initEmailCopy() {
  const buttons = $$("[data-copy-email]");
  buttons.forEach((btn) => {
    const label = $("[data-copy-email-label]", btn) || btn;
    const status = btn.parentElement?.querySelector("[data-copy-email-status]");
    const original = label.textContent.trim();
    const email =
      btn.dataset.copyEmail ||
      btn
        .closest(".contact-actions")
        ?.querySelector(".contact-mail")
        ?.getAttribute("href")
        ?.replace(/^mailto:/i, "");
    if (!email) return;
    let reset;

    btn.addEventListener("click", async () => {
      clearTimeout(reset);
      try {
        await copyText(email);
        label.textContent = "Kopiert";
        if (status) status.textContent = `E-Mail-Adresse kopiert: ${email}`;
      } catch {
        // Kein Zugriff auf die Zwischenablage: Adresse zum manuellen Kopieren zeigen
        label.textContent = original;
        if (status) status.textContent = `E-Mail-Adresse: ${email}`;
      }
      reset = setTimeout(() => {
        label.textContent = original;
        if (status) status.textContent = "";
      }, 3000);
    });
  });
}

/* ---------- Share post link ---------- */
export function initShareCopy() {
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

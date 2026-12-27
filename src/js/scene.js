import { $, $$ } from "./dom.js";

/** Zweiter Klick auf dasselbe Gerät schliesst die Antwort wieder. */
export function nextAnswer(current, clicked) {
  return current === clicked ? null : clicked;
}

/* ---------- Startseite: Umschalter Energie/Sicherheit ----------
   Texte und Flüsse hängen per CSS am Attribut `data-scene`. Die Geräte sind
   Links ins FAQ; mit JavaScript erscheint die Antwort neben der Grafik. */
export function initScene() {
  const scene = $("[data-scene]");
  if (!scene) return;
  const buttons = $$("[data-scene-button]", scene);
  const spots = $$("[data-spot]", scene);
  const answers = $$("[data-answer]", scene);
  const hint = $(".scene-hint", scene);
  let current = null;

  function show(answer) {
    current = answer;
    spots.forEach((spot) => spot.setAttribute("aria-pressed", String(spot.dataset.spot === answer)));
    answers.forEach((el) => {
      el.hidden = el.dataset.answer !== answer;
    });
    scene.classList.toggle("has-answer", answer !== null);
    if (hint) hint.hidden = answer !== null;
  }

  spots.forEach((spot) => {
    spot.setAttribute("role", "button");
    spot.addEventListener("click", (event) => {
      // Neuer Tab oder Fenster: normaler Link ins FAQ.
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      show(nextAnswer(current, spot.dataset.spot));
    });
    spot.addEventListener("keydown", (event) => {
      if (event.key !== " ") return;
      event.preventDefault();
      show(nextAnswer(current, spot.dataset.spot));
    });
  });

  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      scene.dataset.scene = button.dataset.sceneButton;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
      show(null);
    })
  );
  show(null);
}

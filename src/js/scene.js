import { $, $$ } from "./dom.js";

/* ---------- Startseite: Umschalter Energie/Sicherheit ----------
   Texte und Flüsse hängen per CSS am Attribut `data-scene`. */
export function initScene() {
  const scene = $("[data-scene]");
  if (!scene) return;
  const buttons = $$("[data-scene-button]", scene);

  buttons.forEach((button) =>
    button.addEventListener("click", () => {
      scene.dataset.scene = button.dataset.sceneButton;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    })
  );
}

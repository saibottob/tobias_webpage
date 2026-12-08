import { dayPhase, formatTime, gridNet } from "./simulation.js";

/**
 * HUD des Hero: Anzeigen und Pause-Button.
 *
 * Das Modul kennt weder Three.js noch globale Selektoren. Es bekommt die
 * DOM-Elemente und den Simulationszustand übergeben, damit es ohne Browser
 * testbar bleibt und `hero.js` nur noch Szene und Animation steuert.
 */

/** Themen, die im HUD abwechselnd als "Gemeinde"-Aktivität erscheinen. */
export const HUD_TOPICS = Object.freeze([
  "Rahmenbedingungen",
  "Bewilligungen",
  "Raumplanung",
  "Energiepolitik",
  "Mitsprache",
  "Versammlung",
]);

/** Sekunden zwischen zwei HUD-Aktualisierungen (DOM bleibt ruhig). */
export const HUD_INTERVAL = 0.2;

/** Wechselintervall der Themen in Sekunden. */
const TOPIC_INTERVAL = 6;

const fmt = (kw) => `${Math.abs(kw).toFixed(1)} kW`;

/** Thema, das zum Zeitpunkt `t` (Sekunden) im HUD steht. */
export function hudTopic(t) {
  const index = Math.floor(t / TOPIC_INTERVAL) % HUD_TOPICS.length;
  return HUD_TOPICS[index];
}

/**
 * Textwerte für alle HUD-Zeilen aus einem (geglätteten) Simulationszustand.
 * Reine Funktion ohne DOM-Zugriff, damit die Ausgabe direkt prüfbar ist.
 */
export function hudValues(state, topic) {
  const net = gridNet(state);
  return {
    time: `${formatTime(state.h)} · ${dayPhase(state.h)}`,
    pv: fmt(state.pv),
    load: fmt(state.load),
    soc: `${Math.round(state.soc)} %${state.charge > 0.1 ? " ↑" : state.dis > 0.1 ? " ↓" : ""}`,
    grid: `${net < -0.05 ? "↑ " + fmt(net) : net > 0.05 ? "↓ " + fmt(net) : "ausgeglichen"}`,
    water: `${Math.round(state.tank)} %${state.rain > 0.1 ? " ↑ Regen" : state.irr > 0.3 ? " ↓ Garten" : ""}`,
    town: topic,
  };
}

/**
 * Schreibt die HUD-Werte in die übergebenen Elemente. Fehlende Elemente
 * werden übersprungen; der Zeitstempel `t` bestimmt das aktuelle Thema.
 */
export function updateHud(elements, state, t) {
  const values = hudValues(state, hudTopic(t));
  Object.entries(values).forEach(([key, text]) => {
    const el = elements[key];
    if (!el) return;
    el.textContent = text;
  });
}

/**
 * Erzeugt die HUD-Anzeige. `update` drosselt die Aktualisierung auf
 * `interval` Sekunden und gibt zurück, ob geschrieben wurde.
 *
 * @param {Record<string, Element | null>} elements  Zeit-, PV-, Last-, SOC-,
 *   Netz-, Wasser- und Gemeinde-Ausgabe.
 * @param {{ interval?: number }} [options]
 */
export function createHud(elements = {}, { interval = HUD_INTERVAL } = {}) {
  let timer = 0;
  return {
    update(state, t, dt) {
      timer -= dt;
      if (timer > 0) return false;
      timer = interval;
      updateHud(elements, state, t);
      return true;
    },
  };
}

/**
 * Verbindet den Pause-Button mit dem Pausenzustand der Animation: Klick
 * schaltet um, Beschriftung und ARIA-Attribute werden mitgeführt.
 *
 * `onChange` meldet jede Zustandsänderung – unabhängig davon, ob sie über
 * einen Klick (`toggle`) oder programmatisch (`set`) ausgelöst wurde. Ein
 * `set` auf den bereits gesetzten Wert ändert nichts und meldet nichts.
 *
 * @param {Element | null} button
 * @param {{ onChange?: (paused: boolean) => void }} [options]
 */
export function createPauseToggle(button, { onChange } = {}) {
  let paused = false;

  const render = () => {
    if (!button) return;
    button.setAttribute("aria-pressed", String(paused));
    button.textContent = paused ? "▶" : "❚❚";
    button.setAttribute(
      "aria-label",
      paused ? "Animation fortsetzen" : "Animation pausieren"
    );
  };

  const apply = (pausedNext) => {
    const next = Boolean(pausedNext);
    if (next === paused) return paused;
    paused = next;
    render();
    onChange?.(paused);
    return paused;
  };

  const toggle = () => apply(!paused);

  button?.addEventListener("click", toggle);
  render();

  return {
    get paused() {
      return paused;
    },
    set: apply,
    toggle,
  };
}

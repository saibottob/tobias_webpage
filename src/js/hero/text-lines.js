/**
 * DOM-Helfer für den Zeilen-Reveal des Hero-Titels.
 *
 * `hero-text.js` braucht für die Animation nur wenige DOM-Operationen. Sie
 * liegen hier, damit sie sich mit einfachen Element-Stellvertretern ohne
 * Browser testen lassen (siehe test/hero-text-lines.test.js) – analog zu
 * `hero/hud.js` und `hero/simulation.js`.
 */

/** Klassenname des inneren Spans, der beim Reveal hochfährt. */
export const REVEAL_LINE_CLASS = "line-inner";

/** Startversatz des Reveals in Prozent der Zeilenhöhe. */
export const REVEAL_LINE_OFFSET = "110%";

/**
 * Legt den inneren Span einer Hero-Zeile an und ersetzt den bisherigen Inhalt.
 *
 * Der Span ist per CSS `inline-block`, damit `transform` greift. Mehrzeilige
 * Inhalte – etwa die Rolle (`{{ site.jobTitle }}`) auf kleinen Bildschirmen –
 * umbrechen weiterhin normal, weil ein Inline-Block an der verfügbaren Breite
 * des Elternelements umbricht.
 *
 * @param {{ownerDocument: {createElement: Function}, innerHTML: string, replaceChildren: Function}} line
 * @returns {{className: string, innerHTML: string, style: {transform: string}}} innerer Span
 */
export function prepareRevealLine(line) {
  const inner = line.ownerDocument.createElement("span");
  inner.className = REVEAL_LINE_CLASS;
  inner.innerHTML = line.innerHTML;
  line.replaceChildren(inner);
  inner.style.transform = `translateY(${REVEAL_LINE_OFFSET})`;
  return inner;
}

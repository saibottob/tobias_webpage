/* Shared DOM helpers and browser preferences for the site modules. */
export const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

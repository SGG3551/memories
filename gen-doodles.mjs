// Regenerates assets/doodles.svg. Run: node scripts/gen-doodles.mjs
// KEY_CX/KEY_CY must stay in sync with #vault-key (right: 56px; bottom: 50px; 36px box) in style.css.
import { writeFileSync } from "node:fs";

const T = 320;
const STROKE = "#2c2c33";
const KEY_CX = T - 74, KEY_CY = T - 68, KEY_CLEAR = 30;
const MARGIN = 15;

const icons = {
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1.8 2 5.2 2 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
  wink: '<circle cx="12" cy="12" r="9"/><path d="M8 15c2 1.6 6 1.6 8 0"/><path d="M8.5 9.5h.01M14 9.8l2.5-.6"/>',
  heart: '<path d="M12 20s-7-4.4-8.6-8.8C2.3 8 4.3 5 7.3 5c2 0 3.3 1.2 4.7 3 1.4-1.8 2.7-3 4.7-3 3 0 5 3 3.9 6.2C19 15.6 12 20 12 20z"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/>',
  moon: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
  cloud: '<path d="M7 18h10.5a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 7.3 9.2 4.4 4.4 0 0 0 7 18z"/>',
  bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
  flower: '<circle cx="12" cy="12" r="2.2"/><path d="M12 9.8c-1.6-3.6 1.6-6 0-6.3-1.6.3 1.6 2.7 0 6.3zM12 14.2c1.6 3.6-1.6 6 0 6.3 1.6-.3-1.6-2.7 0-6.3zM9.8 12c-3.6 1.6-6-1.6-6.3 0 .3 1.6 2.7-1.6 6.3 0zM14.2 12c3.6-1.6 6 1.6 6.3 0-.3-1.6-2.7 1.6-6.3 0z"/>',
  note: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  spiral: '<path d="M12 12c0-1 1.5-1.2 2-.2.8 1.6-.8 3.4-2.6 3-2.6-.5-3.2-3.8-1.5-5.6 2.3-2.5 6.6-1.6 7.6 1.6 1.2 3.8-2 7.4-5.8 7.1-4.6-.3-7.3-5.2-5.4-9.3"/>',
  eye: '<path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/>',
  diamond: '<path d="M6 4h12l3.5 5L12 20.5 2.5 9z"/><path d="M2.5 9h19M9 4l3 16.5L15 4"/>',
  leaf: '<path d="M5 19C4 10 10 4.5 20 4.5 20 14 14 20 5 19z"/><path d="M5 19c4-5 7.5-8 11-10"/>',
  planet: '<circle cx="12" cy="12" r="5.5"/><path d="M5.2 15.8C2 18.4 2.6 20 6 19c3.4-1 8.8-4.4 12-7.6 2.9-3 3-4.6-.5-3.8"/>',
  fish: '<path d="M3 12c3-4.5 9-5.5 13-2l4-3v10l-4-3c-4 3.5-10 2.5-13-2z"/><path d="M8 11.5h.01"/>',
  cup: '<path d="M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16M9 3.5c-.8 1 .8 2 0 3M12.5 3.5c-.8 1 .8 2 0 3"/>',
  umbrella: '<path d="M3 12a9 9 0 0 1 18 0z"/><path d="M12 12v6.5a2 2 0 0 1-4 0"/>',
  mail: '<rect x="3" y="6" width="18" height="12.5" rx="1.5"/><path d="M3.5 7l8.5 6.5L20.5 7"/>',
  crown: '<path d="M3.5 8l4.3 4 4.2-7 4.2 7 4.3-4-1.8 10H5.3z"/>',
  ghost: '<path d="M5 20V11a7 7 0 0 1 14 0v9l-2.4-1.8L14.3 20 12 18.2 9.7 20l-2.3-1.8z"/><path d="M9.5 10.5h.01M14.5 10.5h.01"/>',
  plane: '<path d="M21 3L3 10.5l7 3 3 7z"/><path d="M10 13.5L21 3"/>',
  flame: '<path d="M12 21c-4 0-6.5-2.6-6.5-6.2 0-3.7 3.4-5.6 3.8-9.8 2.7 1.7 4.3 4 4.5 6.4.9-.8 1.4-2 1.5-3.2 1.9 1.7 3.2 4 3.2 6.6 0 3.6-2.5 6.2-6.5 6.2z"/>',
  cat: '<path d="M5 9.5L4.5 3.5l4.8 3a8 8 0 0 1 5.4 0l4.8-3-.5 6A7.5 7.5 0 0 1 12 20.5a7.5 7.5 0 0 1-7-11z"/><path d="M9.5 12h.01M14.5 12h.01M11 15l1 .8 1-.8"/>',
  sparkle: '<path d="M12 3c.6 4.6 2.4 6.4 7 7-4.6.6-6.4 2.4-7 7-.6-4.6-2.4-6.4-7-7 4.6-.6 6.4-2.4 7-7z"/>',
  waves: '<path d="M3 9c2-2 4 2 6 0s4 2 6 0 4 2 6 0M3 15c2-2 4 2 6 0s4 2 6 0 4 2 6 0"/>',
  dots: '<circle cx="7" cy="7" r="1.5"/><circle cx="17" cy="9" r="1.5"/><circle cx="10" cy="17" r="1.5"/>',
  triangle: '<path d="M12 4l8.5 15h-17z"/>',
  balloon: '<path d="M12 15c-3.6 0-6-3-6-6.3C6 5.3 8.7 3 12 3s6 2.3 6 5.7C18 12 15.6 15 12 15z"/><path d="M11 15l1 1.5 1-1.5M12 16.5c-1.5 1.5 1.5 3-.5 4.5"/>',
  hourglass: '<path d="M6.5 3h11M6.5 21h11M7.5 3c0 5 9 6.5 9 9s-9 4-9 9M16.5 3c0 5-9 6.5-9 9s9 4 9 9"/>',
  bulb: '<path d="M9 17.5h6M10 21h4M9 17.5c0-2.5-3-4-3-7.5a6 6 0 0 1 12 0c0 3.5-3 5-3 7.5"/>',
  cross: '<path d="M7 7l10 10M17 7L7 17"/>',
};

let seed = 20261231;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const names = Object.keys(icons);
const placed = [];
for (let attempts = 0; attempts < 20000; attempts++) {
  const size = 17 + rand() * 11;
  const r = size / 2;
  const cx = MARGIN + r + rand() * (T - 2 * (MARGIN + r));
  const cy = MARGIN + r + rand() * (T - 2 * (MARGIN + r));
  if (Math.hypot(cx - KEY_CX, cy - KEY_CY) < KEY_CLEAR + r) continue;
  if (placed.some((p) => Math.hypot(p.cx - cx, p.cy - cy) < p.r + r + 17)) continue;
  placed.push({ cx, cy, r, size, rot: -28 + rand() * 56, name: names[placed.length % names.length] });
}

const body = placed.map(({ cx, cy, size, rot, name }) => {
  const s = (size / 24).toFixed(3);
  return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${s}) translate(-12 -12)">${icons[name]}</g>`;
}).join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="0 0 ${T} ${T}" fill="none" stroke="${STROKE}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>\n`;

writeFileSync(new URL("../assets/doodles.svg", import.meta.url), svg);
console.log(`placed ${placed.length} doodles, ${svg.length} bytes`);

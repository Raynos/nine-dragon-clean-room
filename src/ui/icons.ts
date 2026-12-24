// The game's small pictures, drawn in code. DEEDS are what can be done in a fight, solid, in steel and one colour of light. ICONS are lines in one colour, for buttons and tabs: the inside of an
// <svg viewBox="0 0 24 24">. PICTURES are in colour, for things: a ware, a blade, what is carried, 64 by 64.

export const ICONS = {
  // ---- what the hero does
  cut: '<path d="M20.5 3.5 20 8 9.5 17 7 14.5 16 4z"/><path d="M4.5 13.5l6 6M7 17l-3.5 3.5"/>',
  heavy: '<path d="M14.5 9.5 8 16l-2.5-2.5L12 7l3.5-1z"/><path d="M3.5 12.5l5.5 5.5M5.5 16.5 3 19"/><path d="M13 3a9.5 9.5 0 0 1 8 13"/><path d="M18.5 13.5 21 16.5l2-3.5"/>',
  jump: '<path d="M12 17V4M6.5 9.5 12 4l5.5 5.5M5 21h14"/>',
  dodge: '<path d="M11 12h10M16.5 7.5 21 12l-4.5 4.5M3 6.5h7M2 12h4.5M3 17.5h7"/>',
  grapple: '<path d="M12 2v18M12 20c-4.5 0-7.5-2.8-7.5-7M12 20c4.5 0 7.5-2.8 7.5-7M2 15.5l2.5-3 3 2.5M22 15.5l-2.5-3-3 2.5"/>',
  fire: '<path d="M13.5 2 5 13.5h6L10 22l9-12h-6.5z"/>',
  aim: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',
  bow: '<path d="M3 8.5C7 3.500 17 3.500 21 8.500M3 8.500l9 5 9-5M12 4.800V21M9 18.500h6"/>',
  blade: '<path d="M12 2l2 3v10h-4V5zM7.500 15h9M12 15v6"/>',
  swap: '<path d="M4 9.500A8.500 8.500 0 0 1 19 7l1.500 2M20.500 4v5h-5M20 14.500A8.500 8.500 0 0 1 5 17l-1.500-2M3.500 20v-5h5"/>',
  talk: '<path d="M4 4.500h16v11h-9l-4.500 4v-4H4z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/>',
  // ---- the screens
  menu: '<path d="M4 6.500h16M4 12h16M4 17.500h16"/>',
  skills: '<path d="M12 2.500l2.600 6.200 6.900.6-5.200 4.500 1.600 6.700L12 17l-5.900 3.500 1.600-6.700L2.500 9.300l6.900-.6z"/>',
  map: '<path d="M3 6l6-2.500 6 2.500 6-2.500V18l-6 2.500L9 18l-6 2.500zM9 3.500V18M15 6v14.500"/>',
  character: '<path d="M2.500 9.500 12 3l9.500 6.500z"/><path d="M8.500 9.500v1.500a3.500 3.500 0 0 0 7 0V9.500M4.500 21c.5-4 3.500-6 7.500-6s7 2 7.500 6"/>',
  bag: '<path d="M4 9.500h16l-1 11H5zM8.500 9.500V7a3.500 3.500 0 0 1 7 0v2.500M4.500 14h15"/><path d="M12 13v2.500"/>',
  log: '<path d="M12 6C9.500 4.200 6.500 4 3 4.500v14c3.500-.5 6.500-.3 9 1.500 2.500-1.800 5.500-2 9-1.500v-14C17.500 4 14.500 4.200 12 6zM12 6v14"/><path d="M6 9h3M6 12.500h3M15 9h3"/>',
  settings: '<path d="M4 6.500h7M16 6.500h4M4 12h2M11 12h9M4 17.500h9M18 17.500h2"/><circle cx="13.500" cy="6.500" r="2.300"/><circle cx="8.500" cy="12" r="2.300"/><circle cx="15.500" cy="17.500" r="2.300"/>',
} as const;
export type IconId = keyof typeof ICONS;
export const icon = (id: IconId): string => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg>`;

// What the hero can do, 48 by 48: `s` is steel, `a` the light in it (both coloured by the sheet, ui/skin.css), `l` and `m` the
// same as lines. Solid, so that they read at the size of a thumb's button over a street full of signs.
export const DEEDS = {
  meal: '<path class="s" d="M6 24H42Q41 38 31 42H17Q7 38 6 24Z"/><path class="a" d="M17 20Q13 15 17 11T17 4L20 5Q23 9 20 12T20 20ZM28 20Q24 15 28 11T28 4L31 5Q34 9 31 12T31 20Z"/>',
  cut: '<path class="a" d="M4 25C6 12 17 3 32 3 21 7 11 14 4 25z"/><path class="s" d="M43 5l0 5-22 23-5-5z"/><path class="m" d="M40 8 20 29"/><path class="s" d="M11 26l11 11-3 3L8 29zM12.500 35.500l0 0 3 3-7 7-4-4z"/>',
  heavy: '<path class="s" d="M22 2h4v8h-4zM14 10h20v4H14zM19 14h10v17l-5 8-5-8z"/><path class="m" d="M24 15v20"/><path class="m w" d="M4 33l9 4M44 33l-9 4M9 45l8-5M39 45l-8-5"/>',
  parry: '<path class="s" d="M4 9l5-1 24 24-4 4L4 12z"/><path class="s" d="M44 9l-5-1-24 24 4 4 25-24z"/><path class="s" d="M26 37l10-10 2.500 2.500-10 10zM36 37l4-3 5 6-4 4zM22 37 12 27l-2.500 2.500 10 10zM12 37l-4-3-5 6 4 4z"/><path class="a" d="M24 1l2.500 8.500L35 12l-8.500 2.500L24 23l-2.500-8.500L13 12l8.500-2.500z"/>',
  dodge: '<circle class="s" cx="33" cy="8.500" r="5"/><path class="l" d="M28 17 21 28l8 6-3 11M21 28l-6 8-9 0M28 17l7 7 8-3M27 17l-9 0-4 6"/><path class="m w" d="M2 12h10M1 20h7M3 28h6"/>',
  jump: '<path class="s" d="M24 3 42 21v9L24 12 6 30v-9z"/><path class="a" d="M24 19 42 37v9L24 28 6 46v-9z"/>',
  grapple: '<path class="m w" d="M3 45c8 0 2-9 9-12"/><path class="l" d="M13 33 30 16M30 16C27 8 20 5 12 9M30 16c8 3 11 10 7 18M30 16c4-6 8-6 12-11"/><path class="s" d="M8 13l2-8 7 5zM34 39l-1-9 8 2zM45 2l-1 9-6-6z"/>',
  fire: '<path class="l" d="M5 43 31 17"/><path class="s" d="M44 4 40 22l-5-5-4 0 0-4-5-5zM4 33l7-3 7 7-3 7-4-5z"/><path class="a" d="M21 4 11 18h7l-4 11 14-15h-7z"/>',
  aim: '<circle class="l" cx="24" cy="24" r="14"/><path class="l" d="M24 2v12M24 34v12M2 24h12M34 24h12"/><circle class="a" cx="24" cy="24" r="4"/>',
  bow: '<path class="s" d="M3 20C10 5 38 5 45 20l-4 3C34 12 14 12 7 23z"/><path class="m" d="M6 21l18 12 18-12"/><path class="s" d="M21 8h6v36h-6zM17 33h14v5H17z"/>',
  blade: '<path class="s" d="M24 1l4 6v23h-8V7zM13 30h22v4H13zM21.500 34h5v9h-5z"/><path class="m" d="M24 6v22"/><circle class="a" cx="24" cy="45" r="2.500"/>',
  swap: '<path class="l" d="M8 20A17 17 0 0 1 38 13M40 28A17 17 0 0 1 10 35"/><path class="s" d="M44 6v15H29zM4 42V27h15z"/>',
  reload: '<path class="l" d="M39 12A19 19 0 1 0 43 27"/><path class="s" d="M44 3v15H29z"/><path class="a" d="M27 14 17 26h6l-3 9 11-13h-6z"/>',
  chase: '<path class="s" d="M8 42Q23 35 27 16L16 18 33 3 44 23 35 19Q31 40 8 42Z"/><path class="a" d="M4 33Q15 29 20 19Q19 31 4 33Z"/>',
  slam: '<path class="s" d="M20 4H28V22L39 18 24 35 9 18 20 22Z"/><path class="a" d="M2 31 17 38 8 37 4 45 17 41 25 46 32 41 45 45 39 37 46 31 31 37 24 40 17 37Z"/>',
  throw: '<path class="s" d="M5 32Q2 16 18 13L30 12V4L46 16 30 29V20L17 21Q5 23 5 32Z"/><path class="a" d="M7 33 13 25 22 27 26 36 18 44 8 42Z"/>',
  gale: '<path class="a" d="M3 20C10 8 27 3 44 9 29 8 14 12 3 20z"/><path class="s" d="M3 31C12 17 30 13 46 21 31 19 15 22 3 31z"/><path class="a" d="M6 42C14 29 30 25 45 33 31 31 17 34 6 42z"/>',
  swallow: '<path class="s" d="M3 9c10 1 17 5 21 11C29 11 36 6 46 5 41 11 37 18 33 25c1 5-1 8-4 10l2 11-7-8-9 4 4-10C10 27 5 19 3 9z"/><path class="m" d="M8 13c7 2 12 6 16 12M41 9c-6 4-11 9-14 15"/><circle class="a" cx="29" cy="27" r="2"/>',
  thunder: '<path class="s" d="M10 24V12a2.700 2.700 0 0 1 5.400 0V8a2.700 2.700 0 0 1 5.400 0V6a2.700 2.700 0 0 1 5.400 0v3a2.700 2.700 0 0 1 5.400 0v16l3-5c2-3 7-1 5 3l-7 15c-2 4-5 7-11 7-8 0-11.600-6-11.600-12z"/><path class="a" d="M25 17 15 30h7l-3 11 12-15h-7l4-9z"/>',
  dragon: '<text class="a" x="24" y="38" text-anchor="middle" font-size="40" font-weight="700">龍</text>',
} as const;
export type DeedId = keyof typeof DEEDS;
/** what a thumb's button is called now, and so which picture is on it */
export const NAMED: Record<string, DeedId> = { Jump: 'jump', Dodge: 'dodge', Parry: 'parry', Hook: 'grapple', Throw: 'throw', Cut: 'cut', Chase: 'chase', Slam: 'slam', Finish: 'cut', Counter: 'cut', Fire: 'fire', Sights: 'aim', Bow: 'bow', Ranged: 'bow', Blade: 'blade', Swap: 'swap', 'Swap ranged': 'swap' };
export const deed = (id: DeedId): string => `<svg class="deed" viewBox="0 0 48 48" aria-hidden="true">${DEEDS[id]}</svg>`;

// (every colour thing has the same ink round it, so they are one set)
const INK = 'stroke="#2a1c14" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
/** a bowl with something in it: what shows over the rim */
const steam = '<path d="M24 14c-4-4 4-6 0-11M34 13c-4-4 4-6 0-11" fill="none" stroke="#cfd8d8"/>';
const inBowl = (inside: string): string => `<g ${INK}>${inside}<path d="M7 30h50c0 13-7 22-16 25v4H23v-4C14 52 7 43 7 30z" fill="#eef3f2"/><path d="M12 38c5 3 9-2 13 1s9 2 13-1 9 2 14 0" fill="none" stroke="#3f74a8"/></g>`;
const DRAWN = {
  // ---- the counter
  edge: `<g ${INK}><path d="M6 46 44 36l14 8-38 12z" fill="#8d99a3"/><path d="M6 46v5l14 9v-4z" fill="#66737d"/><path d="M20 56v4l38-12v-4z" fill="#78858f"/><path d="M22 41 54 7l5 1-1 6-30 30z" fill="#e8f2f5"/><path d="M27 42 56 11" fill="none" stroke="#7ad9e6"/></g><g stroke="#ffd257" stroke-width="3" stroke-linecap="round"><path d="M12 33l-6-5M18 29l-3-8M9 39H2"/></g>`,
  lining: `<g ${INK}><path d="M22 8h20l14 10-6 13-6-3v30H20V28l-6 3-6-13z" fill="#28406b"/><path d="M27 8 32 17l5-9 5 0-4 50H26L22 8z" fill="#d94f35"/></g><path d="M25 22h14M25.500 30h13M26 38h12M26.500 46h11M32 18v39" stroke="#ffd9a0" stroke-width="1.800" stroke-dasharray="3 2.500" fill="none"/>`,
  bun: `<g ${INK}><path d="M6 46c0-14 10-23 26-23s26 9 26 23c0 6-6 9-26 9S6 52 6 46z" fill="#fff3dc"/><path d="M32 24c-1 6-5 9-9 11M32 24c1 6 5 9 9 11M32 24v12" fill="none" stroke="#c9a878"/><path d="M4 52h56l-5 7H9z" fill="#c58a3c"/></g><path d="M20 17c-3-4 3-6 0-11M32 15c-3-4 3-6 0-11M44 17c-3-4 3-6 0-11" stroke="#9a8a74" stroke-width="2.500" stroke-linecap="round" fill="none"/><circle cx="32" cy="27" r="2.500" fill="#d8452e"/>`,
  // ---- in the hand
  jian: `<g ${INK}><path d="M56 5l3 0 0 4L25 44l-5-5z" fill="#dff0f4"/><path d="M56 8 23 41" stroke="#46c7d8" fill="none"/><path d="M13 35l16 16-4 3-15-15z" fill="#e2b04a"/><path d="M17 43l5 5-12 11-5-5z" fill="#9c2116"/></g><path d="M7 57c-2 3-1 5-3 6M9 58c0 2 1 3 0 5" stroke="#d8452e" stroke-width="2" fill="none"/>`,
  butterfly: `<g ${INK}><path d="M8 8c9 0 20 8 25 22l-7 6C20 26 13 18 8 8z" fill="#dff0f4"/><path d="M22 38 36 27l3 4-14 11z" fill="#e2b04a"/><path d="M29 39l5-4 9 14-6 4z" fill="#9c2116"/><path d="M56 8c-9 0-20 8-25 22l7 6C44 26 51 18 56 8z" fill="#c9e0e6"/><path d="M42 38 28 27l-3 4 14 11z" fill="#e2b04a"/><path d="M35 39l-5-4-9 14 6 4z" fill="#9c2116"/></g>`,
  crossbow: `<g ${INK}><path d="M28 16h8v42h-8z" fill="#6b4a2c"/><path d="M4 24C14 8 50 8 60 24l-4 3C46 16 18 16 8 27z" fill="#28406b"/><path d="M7 26l25 12 25-12" fill="none"/><path d="M26 42h12v7H26z" fill="#e2b04a"/><path d="M36 50l8 8" fill="none"/></g><path d="M33 3l-5 9h6l-3 9" stroke="#46c7d8" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`,
  // ---- worn (game/items.ts)
  'rail-jian': `<g ${INK}><path d="M55 4l5 0 0 5L26 43l-5-5z" fill="#c9d3d8"/><path d="M57 7 24 40" stroke="#5ef2d6" fill="none" stroke-width="2.500"/><path d="M13 34l17 17-5 3-15-15z" fill="#66747a"/><path d="M17 43l5 5-12 12-5-5z" fill="#3a2a20"/><path d="M14 46l5 5M10 50l5 5" fill="none" stroke="#c99a44"/></g>`,
  'carp-jian': `<g ${INK}><path d="M60 4C62 22 46 38 28 46l-7-7C30 28 42 8 60 4z" fill="#e0c27a"/><path d="M53 11c-3 1-4 4-3 7M46 17c-3 1-4 4-3 7M39 24c-3 1-4 4-3 7M33 31c-3 1-4 4-2 7" fill="none" stroke="#9a5a1d"/><path d="M14 35l16 16-4 4-16-16z" fill="#d8452e"/><path d="M17 44l4 4-11 12-5-5z" fill="#6b1c12"/></g>`,
  'tram-bow': `<g ${INK}><path d="M28 14h8v44h-8z" fill="#6b4a2c"/><path d="M4 25C14 9 50 9 60 25l-4 3C46 17 18 17 8 28z" fill="#66747a"/><path d="M7 27l25 11 25-11" fill="none" stroke="#c99a44"/><path d="M25 41h14v7H25z" fill="#8c9a9e"/></g>`,
  'visor-bow': `<g ${INK}><path d="M27 8h10v50H27z" fill="#2c3a4a"/><path d="M3 30 14 12l13 4v8L14 20zM61 30 50 12l-13 4v8l13-4z" fill="#47596b"/><path d="M4 30l28 8 28-8" fill="none" stroke="#5ef2d6"/><path d="M24 42h16v8H24z" fill="#1a232c"/></g><path d="M32 13v22" stroke="#5ef2d6" stroke-width="3"/>`,
  'reed-hat': `<g ${INK}><path d="M32 12 61 42c-14 8-44 8-58 0z" fill="#d9b56a"/><path d="M32 12 18 46M32 12v36M32 12l14 34M14 31h36" fill="none" stroke="#8f6a2c"/><path d="M14 46c4 8 8 12 18 13 10-1 14-5 18-13" fill="none" stroke="#b3261a"/></g>`,
  'opera-hat': `<g ${INK}><path d="M32 10 61 42c-14 8-44 8-58 0z" fill="#2c2531"/><path d="M32 10 24 47M32 10l8 37" fill="none" stroke="#d8452e"/><path d="M8 37c14 7 34 7 48 0" fill="none" stroke="#e2b04a" stroke-width="3"/><circle cx="32" cy="11" r="5" fill="#d8452e"/><path d="M50 46c3 5 2 9 4 13" fill="none" stroke="#d8452e" stroke-width="3"/></g>`,
  'post-coat': `<g ${INK}><path d="M22 6h20l13 9 4 24-8 3-4-13v31H17V29l-4 13-8-3 4-24z" fill="#34507c"/><path d="M27 6l5 11 5-11M32 17v43" fill="none"/><path d="M21 33h8v8h-8zM35 33h8v8h-8zM21 46h8v7h-8zM35 46h8v7h-8z" fill="#28406b"/><path d="M17 28h30" stroke="#8a5a30" stroke-width="4"/></g>`,
  'plate-coat': `<g ${INK}><path d="M22 6h20l13 9 4 24-8 3-4-13v31H17V29l-4 13-8-3 4-24z" fill="#39454b"/><path d="M9 14l13-8v13l-12 5zM55 14 42 6v13l12 5z" fill="#8c9a9e"/><path d="M21 20h10v11H21zM33 20h10v11H33zM21 34h10v9H21zM33 34h10v9H33z" fill="#a3b0b4"/><path d="M19 46h26v5H19z" fill="#8a5a30"/><path d="M23 53v7M32 53v7M41 53v7" fill="none" stroke="#c99a44"/></g>`,
  'step-boots': `<g ${INK}><path d="M6 10h18v26c8 3 13 6 13 12v5H6z" fill="#7a4526"/><path d="M6 53h31v6H6z" fill="#2c1c14"/><path d="M30 6h18v26c8 3 12 6 12 12v5H38" fill="#95562f"/><path d="M38 49h22v6H38z" fill="#2c1c14"/><path d="M6 19h18M6 27h18M30 15h18M30 23h18" fill="none" stroke="#e2b04a"/></g>`,
  'roof-boots': `<g ${INK}><path d="M6 10h18v26c8 3 13 6 13 12v5H6z" fill="#2c3a44"/><path d="M6 53h31v3l-4 4-4-4-4 4-4-4-4 4-4-4-4 4-3-4z" fill="#8c9a9e"/><path d="M30 6h18v26c8 3 12 6 12 12v5H38" fill="#3a4c58"/><path d="M38 49h22v3l-4 4-4-4-4 4-4-4-4 4z" fill="#8c9a9e"/><path d="M6 20h18M30 16h18" fill="none" stroke="#5ef2d6" stroke-width="3"/></g>`,
  umbrella: `<g ${INK}><path d="M32 26v29c0 6-9 6-9 0" fill="none" stroke-width="7"/><path d="M32 26v29c0 6-9 6-9 0" fill="none" stroke="#a8703a" stroke-width="3"/><path d="M30 5h4v6h-4z" fill="#6b4a2c"/><path d="M4 34C6 18 18 9 32 9s26 9 28 25c-5-4-10-4-14 0-4-4-10-4-14 0-4-4-10-4-14 0-4-4-9-4-14 0z" fill="#d9a24a"/><path d="M32 9C24 15 19 24 18 34M32 9c8 6 13 15 14 25M32 9v25" fill="none"/><path d="M10 25c3-5 7-9 12-11" fill="none" stroke="#f6dc9c"/></g>`,
  parts: `<g ${INK}><path d="M27 4h10l1 7 6 3 6-4 7 7-4 6 3 6 7 1v9l-7 2-3 6 4 6-7 7-6-4-6 3-1 5H27l-2-6-5-2-6 4-7-7 4-6-3-6-6-1v-9l6-2 3-6-4-6 7-7 6 4 5-3z" fill="#8c9a9e"/><circle cx="32" cy="33" r="10" fill="#1a2327"/><circle cx="32" cy="33" r="5" fill="#c99a44"/></g>`,
  // ---- carried for somebody
  parcel: `<g ${INK}><path d="M8 20 34 10l22 10v28L32 58 8 48z" fill="#c9965a"/><path d="M8 20l24 10 24-10M32 30v28" fill="none"/><path d="M19 15.500 44 25v28" fill="none" stroke="#d8452e" stroke-width="3"/></g><path d="M13 33l11 4.500M13 39l7 3" stroke="#2a1c14" stroke-width="2"/>`,
  line: `<g ${INK}><path d="M12 6h40v7H12z" fill="#c9965a"/><path d="M32 13v25" fill="none"/><path d="M26 36h12v6l-6 18-6-18z" fill="#e2b04a"/><path d="M26 42h12" fill="none"/></g>`,
  crowbar: `<path d="M10 58 46 18c4-5 1-10-4-9M46 18c5-2 10 1 9 6" fill="none" stroke="#2a1c14" stroke-width="9" stroke-linecap="round"/><path d="M10 58 46 18c4-5 1-10-4-9M46 18c5-2 10 1 9 6" fill="none" stroke="#d8452e" stroke-width="5" stroke-linecap="round"/>`,
  lantern: `<g ${INK}><path d="M32 3v8" fill="none"/><path d="M23 11h18v5H23z" fill="#e2b04a"/><ellipse cx="32" cy="32" rx="21" ry="16" fill="#e23b26"/><path d="M32 16v32M20 19c-5 8-5 18 0 26M44 19c5 8 5 18 0 26" fill="none" stroke="#8e1b10"/><path d="M23 48h18v4H23z" fill="#e2b04a"/><path d="M28 52v8M32 52v9M36 52v8" fill="none" stroke="#c9781c"/></g>`,
  kitten: `<g ${INK}><path d="M14 10l9 7h18l9-7v22c0 11-8 18-18 18S14 43 14 32z" fill="#f0a24a"/><path d="M24 19l2 7M32 17v8M40 19l-2 7" fill="none" stroke="#b8651c"/><path d="M30 38h4l-2 3zM32 41v2" fill="#d8452e"/><path d="M20 38 8 36M20 41 9 44M44 38l12-2M44 41l11 3" fill="none"/></g><circle cx="24" cy="32" r="3" fill="#2a1c14"/><circle cx="40" cy="32" r="3" fill="#2a1c14"/>`,
  porridge: inBowl(`${steam}<path d="M9 30c4-8 14-11 23-11s19 3 23 11z" fill="#f7efdc"/><path d="M22 25l5 2M34 23l5 2M29 28h5" stroke="#5f9a3f"/>`),
  noodles: inBowl('<path d="M40 24 60 4M45 26 62 9" fill="none" stroke="#8a4a22" stroke-width="3"/><path d="M9 30c4-9 14-13 23-13s19 4 23 13z" fill="#a8622a"/><path d="M14 28c4-8 9-8 12 0M24 28c3-9 8-9 12 0M36 28c3-7 8-7 11 0" fill="none" stroke="#f6d488" stroke-width="3"/>'),
  wontons: inBowl(`${steam}<path d="M9 30c4-7 14-9 23-9s19 2 23 9z" fill="#d9a552"/><path d="M14 29c0-7 4-10 8-10s8 3 8 10zM33 29c0-7 4-10 8-10s8 3 8 10z" fill="#fff3dc"/>`),
  goose: inBowl('<path d="M9 30c4-10 14-15 23-15s19 5 23 15z" fill="#fbf6ea"/><path d="M17 26l6-13 8 3-5 13zM27 27l6-13 8 3-5 12zM37 28l5-12 8 4-5 9z" fill="#a8431c"/><path d="M23 13l8 3M33 14l8 3M42 16l8 4" fill="none" stroke="#f0a24a" stroke-width="3"/>'),
  dough: `<g ${INK}><path d="M8 44 42 8c5-4 11 1 8 6L16 52c-5 4-12-2-8-8z" fill="#d18a3a"/><path d="M20 54 52 20c5-3 10 2 7 7L29 60c-5 3-12-1-9-6z" fill="#e2a24c"/><path d="M15 42 43 13M27 53 53 26" fill="none" stroke="#9a5a1d"/></g>`,
  tart: `<g ${INK}><path d="M8 32h48l-6 18H14z" fill="#d9984a"/><path d="M17 33l2 16M27 33l1 16M37 33l-1 16M47 33l-2 16" fill="none" stroke="#9a5a1d"/><ellipse cx="32" cy="31" rx="25" ry="10" fill="#e8b064"/><ellipse cx="32" cy="31" rx="19" ry="7" fill="#ffd257"/></g>`,
  tea: inBowl(`${steam}<path d="M9 30c4-5 14-7 23-7s19 2 23 7z" fill="#5a2f16"/><path d="M20 27l6-2 3 3" fill="none" stroke="#8fae5a"/>`),
  dumplings: `<g ${INK}><path d="M14 36c0-10 5-15 10-15s9 5 9 15z" fill="#fff3dc"/><path d="M31 36c0-10 5-15 10-15s9 5 9 15z" fill="#fff3dc"/><path d="M22 26c0-9 5-14 10-14s10 5 10 14c0 4-20 4-20 0z" fill="#fff8e6"/><path d="M6 36h52v14H6z" fill="#d9a44c"/><path d="M6 43h52M16 36v14M28 36v14M40 36v14M50 36v14" fill="none" stroke="#9a6a1d"/></g>`,
  shoes: `<g ${INK}><path d="M6 24h16l3 10c8 4 16 4 18 10v6H6z" fill="#7a4526"/><path d="M6 50h37v5H6z" fill="#3a2418"/><path d="M28 12h14l2 10c7 4 13 5 15 10v6H44" fill="#95562f"/><path d="M24 33l5-3M28 36l5-3" fill="none" stroke="#fff3dc"/></g>`,
  coins: `<g ${INK}><ellipse cx="24" cy="46" rx="18" ry="8" fill="#b9822a"/><ellipse cx="24" cy="39" rx="18" ry="8" fill="#e2b04a"/><ellipse cx="40" cy="27" rx="18" ry="8" fill="#b9822a"/><ellipse cx="40" cy="20" rx="18" ry="8" fill="#f3cd74"/><path d="M36 17h8v6h-8z" fill="#7a4d10"/></g>`,
} as const;
/** a tailor's coats: cloth, its pockets, and the belt in the colour of the edge (six blue coats hung there, and the colour is all he sells) */
const DYED = { 'coat-slate': ['#5b6268', '#454b50', '#cfcabd'], 'coat-rust': ['#8a4526', '#6b331b', '#17130f'], 'coat-jade': ['#1f6b57', '#175243', '#c79a4a'], 'coat-plum': ['#6a2f62', '#50224a', '#c3c9d2'], 'coat-ink': ['#25262b', '#17181b', '#d9a93f'] } as const;
const dyed = (id: keyof typeof DYED): string => { const [cloth, pocket, edge] = DYED[id]; return DRAWN['post-coat'].replace('#34507c', cloth).replace('#28406b', pocket).replace('#8a5a30', edge); };
export type PictureId = keyof typeof DRAWN | keyof typeof DYED;
export const PICTURES: Readonly<Record<PictureId, string>> = { ...DRAWN, ...Object.fromEntries((Object.keys(DYED) as (keyof typeof DYED)[]).map((id) => [id, dyed(id)])) as Record<keyof typeof DYED, string> };
export const picture = (id: PictureId): string => `<svg class="picture" viewBox="0 0 64 64" aria-hidden="true">${PICTURES[id]}</svg>`;

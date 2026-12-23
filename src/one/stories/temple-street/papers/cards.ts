// The cards of the records hall, as they lie on its table: a face drawn in lines and flat colours over some lines of writing, and what lies about there to put them right. A picture is named
// by plain words ("card woman hat"), so that the game's data (story/games.json, five-that-dont-fit) can ask for one.
const INK = '#2a2420', PAPER = '#efe6d2';
function head(words: ReadonlySet<string>, x = 50, y = 58, k = 1): string {
  const has = (w: string): boolean => words.has(w), child = has('girl') || has('boy'), old = has('grey') || has('bald'), hair = has('grey') ? '#b9b4aa' : '#2b2320', r = child ? 19 : 21, tall = child ? 21 : 26;
  const p: string[] = [`<path d="M${50 - 34} 118 Q50 ${child ? 84 : 78} ${50 + 34} 118Z" fill="${has('woman') ? '#7a3f45' : has('girl') ? '#b98a3c' : '#4a5560'}"/><rect x="43" y="74" width="14" height="16" fill="#cf9f78"/>`];
  if (has('woman') || has('girl')) p.push(`<ellipse cx="50" cy="54" rx="${r + 6}" ry="${tall + 5}" fill="${hair}"/>`);
  p.push(`<ellipse cx="50" cy="58" rx="${r}" ry="${tall}" fill="#dcb08a"/>`);
  if (!has('bald')) p.push(`<path d="M${50 - r} 52 Q50 ${has('fringe') ? 60 : 38} ${50 + r} 52 Q${50 + r} 28 50 ${58 - tall - 4} Q${50 - r} 28 ${50 - r} 52Z" fill="${hair}"/>`);
  if (has('plait')) p.push(`<path d="M27 62 q-6 14 0 30 M73 62 q6 14 0 30" stroke="${hair}" stroke-width="7" fill="none"/>`);
  if (has('hat')) p.push(`<ellipse cx="50" cy="38" rx="35" ry="7" fill="#9c2b22"/><path d="M30 37 Q32 14 50 14 Q68 14 70 37Z" fill="#b5352a"/><path d="M31 33 h38" stroke="#e9c46a" stroke-width="4"/>`);
  if (has('cap')) p.push('<path d="M29 44 Q30 24 50 24 Q70 24 71 44Z" fill="#4a5a4a"/><path d="M44 43 h34" stroke="#36443a" stroke-width="5"/>');
  p.push(`<g fill="${INK}"><ellipse cx="42" cy="60" rx="2.4" ry="${child ? 3 : 2}"/><ellipse cx="58" cy="60" rx="2.4" ry="${child ? 3 : 2}"/></g><path d="M44 72 q6 ${child ? 5 : 2} 12 0 M50 61 v6" stroke="${INK}" stroke-width="1.6" fill="none"/>`);
  if (old) p.push('<path d="M33 66 q3 4 2 8 M67 66 q-3 4 -2 8 M40 50 h7 M53 50 h7" stroke="#9a7452" stroke-width="1.4" fill="none"/>');
  if (has('glasses')) p.push(`<g fill="none" stroke="${INK}" stroke-width="2"><circle cx="41.5" cy="60" r="7"/><circle cx="58.5" cy="60" r="7"/><path d="M48.500 60 h3"/></g>`);
  if (has('moustache')) p.push(`<path d="M41 70 q9 -6 18 0 q-9 3 -18 0Z" fill="${INK}"/>`);
  return `<g transform="translate(${x - 50 * k} ${y - 58 * k}) scale(${k})">${p.join('')}</g>`;
}
const card = (inside: string, two = false): string => `<rect x="4" y="4" width="92" height="132" rx="4" fill="${PAPER}" stroke="#a8977a" stroke-width="2"/><rect x="14" y="14" width="72" height="84" fill="#c9d0c8"/>${inside}<path d="M16 108 h${two ? 68 : 44} M16 118 h60 M16 127 h36" stroke="#8d8068" stroke-width="3"/>`;
const clip = (s: string): string => `<g clip-path="inset(0)"><svg x="14" y="14" width="72" height="84" viewBox="14 14 72 84">${s}</svg></g>`;
const TOOLS: Readonly<Record<string, string>> = {
  pencil: '<g transform="rotate(35 50 70)"><rect x="44" y="18" width="12" height="82" fill="#d9a62e"/><path d="M44 100 h12 l-6 20Z" fill="#e9cfa4"/><path d="M48 113 h4 l-2 7Z" fill="#222"/><rect x="44" y="10" width="12" height="10" fill="#b5534a"/></g>',
  stamp: '<rect x="24" y="112" width="52" height="24" fill="#f4ecd8"/><rect x="28" y="92" width="44" height="16" rx="3" fill="#caa06a"/><path d="M42 92 V58 a10 10 0 1 1 16 0 V92Z" fill="#e0bd86"/><text x="50" y="130" text-anchor="middle" font-size="18" fill="#b02a22">已故</text>',
  rubber: '<g transform="rotate(-14 50 72)"><rect x="20" y="56" width="60" height="30" rx="5" fill="#e6a7a0"/><rect x="48" y="56" width="32" height="30" rx="5" fill="#6f8fb0"/></g>',
  scissors: '<g fill="none" stroke="#4a5560" stroke-width="5"><circle cx="34" cy="106" r="12"/><circle cx="66" cy="106" r="12"/><path d="M41 97 L68 28 M59 97 L32 28"/></g>',
  drawer: '<rect x="10" y="44" width="80" height="62" fill="#7a5a38"/><rect x="16" y="52" width="68" height="46" fill="#8f6b44"/><path d="M18 44 l6 -14 h52 l6 14Z" fill="#efe6d2" stroke="#a8977a"/><rect x="40" y="70" width="20" height="7" rx="3" fill="#d9c07a"/>',
};
/** what is drawn, 100 by 140 */
function inside(draw: string): string {
  const [what, ...rest] = draw.split(' '), words = new Set(rest); if (what === 'tool') return TOOLS[rest[0] ?? ''] ?? '';
  if (what === 'face') return `<rect x="8" y="14" width="84" height="104" fill="#c9d0c8" stroke="#f4efe2" stroke-width="6"/>${clip(head(words))}`;
  const face = clip(head(words)); if (words.has('stuck')) return card(`${face}<path d="M70 8 l22 3 l-3 24Z" fill="#fbf4e2" stroke="#a8977a"/>`); if (words.has('peeled')) return card(`${face}<path d="M14 14 h72 l-16 30 h-56Z" fill="#fbf4e2" stroke="#a8977a"/>`);
  return `${card(face)}${words.has('other') ? '<path d="M16 108 h62" stroke="#8d8068" stroke-width="3"/>' : ''}`;
}
const svg = (s: string): string => `<svg viewBox="0 0 100 140" aria-hidden="true">${s}</svg>`;
export const picture = (draw: string): string => svg(inside(draw));
/** the card the round is about, lying behind the others; nothing where there is none */
export function under(name: string): string {
  if (name === 'table twins') return svg(card(`<svg x="14" y="14" width="72" height="84" viewBox="14 14 72 84">${head(new Set(['boy', 'fringe']), 32, 60, 0.72)}</svg><path d="M54 26 h26 v62 h-26Z" fill="none" stroke="#8d8068" stroke-dasharray="4 4" stroke-width="2"/>`, true));
  if (name === 'table blank') return svg(card(''));
  if (name === 'table old-man') return svg(card(clip(`<rect x="14" y="14" width="72" height="84" fill="#9fb4c4"/><path d="M50 14 v84 M14 50 h72" stroke="#7a5a38" stroke-width="4"/><g opacity=".96">${head(new Set(['man', 'bald']))}</g>`)));
  return '';
}

// What is written on the screen when someone speaks, and where. Story lines are always written. The street is not, or a crowd
// would fill the screen: of the street only the nearest line near enough to overhear, or one that matters. Plain numbers in
// CSS pixels, no DOM (page.ts draws it).
import { spoken, subtitleOf } from '../audio/voices/lines';
import type { Insets, ThumbLayout } from '../ui/thumbs';
import type { Said } from './player';

/** the rule for lines of kind 'street' (audio/voices/lines.ts), in metres from the speaker's feet to the hero's */
export const STREET = {
  /** overheard, and so written */
  near: 6,
  /** a line with `matters` (a warning, a clue), and it goes before the others */
  matters: 18,
  /** never more at once, and none while the story speaks */
  atOnce: 1,
} as const;

export const SIZES = { small: 0.86, normal: 1, large: 1.3 } as const;
export type SubSize = keyof typeof SIZES;

/** letters across at the normal size, and lines at once: more is read slower than it is said */
const ACROSS = { wide: 52, tall: 38 } as const;
const LINES = 2;
/** letter width as a share of the type size: system-ui, a little more than its average */
const LETTER = 0.52;
const LEADING = 1.3;

export interface SubBox { x: number; w: number; /** the lower edge */ bottom: number; px: number; namePx: number; across: number; /** tallest it gets */ h: number }
export interface Shown { id: string; name: string; text: string; street: boolean }

/** Where they go: over the thumbs on a tall screen, between them on a wide one. */
export function subtitleBox(w: number, h: number, safe: Insets, thumbs: ThumbLayout, stick: number, size: SubSize): SubBox {
  const tall = w < h, pad = 12, k = SIZES[size], px = Math.round((tall ? 18 : 17) * k), namePx = Math.round(14 * Math.sqrt(k)), high = LINES * px * LEADING + namePx * LEADING + pad;
  const discs = [{ ...thumbs.rest, r: stick }, ...Object.values(thumbs.buttons)];
  let left = safe.left + 16, right = w - safe.right - 16, bottom = h - safe.bottom - pad;
  if (tall) bottom = Math.min(...discs.map((d) => d.y - d.r)) - pad;
  else {
    // (the stick on one side, the buttons on the other: which is which is the player's own)
    // (and a button that hangs above the words is in nobody's way)
    const low = discs.slice(1).filter((d) => d.y + d.r + pad > bottom - high), [on, off] = thumbs.left ? [low, discs.slice(0, 1)] : [discs.slice(0, 1), low];
    left = Math.max(left, ...on.map((d) => d.x + d.r + pad));
    right = Math.min(right, ...off.map((d) => d.x - d.r - pad));
  }
  // in the middle of the screen when there is room, since the picture is
  const half = Math.min(w / 2 - left, right - w / 2), mid = half * 2 >= 320 ? w / 2 : (left + right) / 2, most = mid === w / 2 ? half * 2 : right - left;
  const width = Math.min(most, ACROSS[tall ? 'tall' : 'wide'] * px * LETTER + 2 * pad);
  return { x: mid - width / 2, w: width, bottom, px, namePx, across: Math.floor((width - 2 * pad) / (px * LETTER)), h: high };
}

/** The text cut into pages of so many words each, at the ends of sentences where that fits. */
export function pages(text: string, across: number): { from: number; text: string }[] {
  const words = text.split(/\s+/), out: { from: number; text: string }[] = [];
  const fits = (a: number, b: number) => { let lines = 1, n = 0; for (let i = a; i < b; i++) { if (n && n + 1 + words[i].length > across) { lines++; n = 0; } n += (n ? 1 : 0) + words[i].length; } return lines <= LINES; };
  for (let a = 0; a < words.length;) {
    let b = a + 1;
    while (b < words.length && fits(a, b + 1)) b++;
    // the rest does not fit: end this page where a thought ends, if that leaves it at least half full
    if (b < words.length) {
      const half = a + (b - a) / 2, end = (mark: RegExp) => { for (let e = b; e > half; e--) if (mark.test(words[e - 1])) return e; return 0; };
      b = end(/[.!?…]["')]*$/) || end(/[,;:]["')]*$/) || b;
    }
    out.push({ from: a, text: words.slice(a, b).join(' ') });
    a = b;
  }
  return out;
}

/** which lines are written now */
export function written(said: readonly Said[]): Said[] {
  const story = said.filter((x) => x.s.line.kind === 'story');
  if (story.length) return story.slice(-1);
  return said.filter((x) => x.far <= (x.s.line.matters ? STREET.matters : STREET.near)).sort((a, b) => Number(!!b.s.line.matters) - Number(!!a.s.line.matters) || a.far - b.far).slice(0, STREET.atOnce);
}

/** and the page of each that is being said */
export function subtitles(said: readonly Said[], across: number): Shown[] {
  return written(said).flatMap(({ id, s, t, words }) => {
    const street = s.line.kind === 'street';
    if (s.subs) return s.subs.filter(([a, b]) => t >= a - 0.08 && t < b + 0.25).slice(-1).map(([, , text]) => ({ id, name: s.name, text, street }));
    if (t >= s.end - s.t + 0.25) return [];
    const text = subtitleOf(s.line), list = pages(text, across), n = text.split(/\s+/).length, length = s.end - s.t;
    // its own words give the moment of each page; a translation has others, so there by their share of it
    const at = (w: number) => (text === spoken(s.line.text) && words.length === n ? words[w] : (w / n) * length);
    const now = list.filter((p, i) => i === 0 || at(p.from) <= t + 0.1).at(-1)!;
    return { id, name: s.name, text: now.text, street };
  });
}

// What a kit room says never lies across a button, on any phone, in either hand.
import { expect, it } from 'vitest';
import { LEADING, type SaysBox, saysPlace } from '../../src/kit/says';
import { promptPlace } from '../../src/ui/prompt';
import { type Insets, thumbLayout, type ThumbLayout } from '../../src/ui/thumbs';

const NONE: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
const PHONES: [string, number, number, Insets][] = [['upright', 390, 844, { ...NONE, top: 47, bottom: 34 }], ['lying', 844, 390, { ...NONE, left: 47, right: 47, bottom: 21 }], ['small', 375, 667, NONE], ['small, lying', 667, 375, NONE], ['smallest', 320, 568, NONE]];

/** every line of every room, out of its source */
const files = import.meta.glob<string>(['../../src/kit/bouts/*.ts', '../../src/kit/rooms/*.ts', '../../src/kit/*.ts'], { eager: true, query: '?raw', import: 'default' });
const LINES = [...new Set(Object.values(files).flatMap((s) => [...s.matchAll(/\bsay\((?:[^'()]*\? )?'((?:\\'|[^'])+)'(?: : '((?:\\'|[^'])+)')?/g)].flatMap((m) => [m[1], m[2]]).filter((x): x is string => !!x).map((x) => x.replaceAll("\\'", "'"))))];

/** so many lines it takes, with letters a little wider than they are */
const rows = (text: string, wide: number, px: number): number => { let n = 1, x = 0; for (const w of text.split(' ')) { const l = w.length * px * 0.56; if (x && x + px * 0.3 + l > wide) { n++; x = 0; } x += (x ? px * 0.3 : 0) + l; } return n; };
/** the first thing this text lies on, or null */
function meets(w: number, h: number, at: SaysBox, l: ThumbLayout, text: string): string | null {
  const wide = w - at.left - at.right, x0 = at.left, x1 = w - at.right, y1 = h - at.bottom, y0 = y1 - rows(text, wide, at.px) * at.px * LEADING;
  for (const [name, b] of Object.entries(l.buttons)) if (Math.hypot(Math.max(x0 - b.x, 0, b.x - x1), Math.max(y0 - b.y, 0, b.y - y1)) < b.r + 4) return name;
  const p = promptPlace(w, h, l), px0 = l.left ? p.side : w - p.side - p.wide, py1 = h - p.bottom;
  if (x0 < px0 + p.wide && x1 > px0 && y0 < py1 && y1 > py1 - 60) return 'the prompt';
  return y0 < 56 + 2 * 18 * 1.4 ? 'the goal' : null; // (at the top, two lines of it)
}

it('reads what the rooms say', () => { expect(LINES.length).toBeGreaterThan(30); expect(LINES).toContain('The lamp. Stand still, and hear them.'); });
it.each(PHONES)('%s, %i by %i: no line of any room lies on a button, the prompt or the goal', (_, w, h, safe) => {
  for (const left of [false, true]) {
    const l = thumbLayout(w, h, safe, left), at = saysPlace(w, h, safe, l);
    expect(w - at.left - at.right, 'room to read').toBeGreaterThan(150);
    for (const text of LINES) expect(meets(w, h, at, l, text), `${left ? 'left hand' : 'right hand'}: ${text}`).toBe(null);
  }
});
it('would have caught the line that ran across the buttons', () => {
  const l = thumbLayout(390, 844, PHONES[0][3]);
  expect(meets(390, 844, { left: 0, right: 0, bottom: 844 * 0.24, px: 19 }, l, 'The lamp. Stand still, and hear them.')).not.toBe(null);
});

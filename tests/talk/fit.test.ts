// In a fight on an upright phone a caption takes two lines at most: every line there is fits, in letters one can read.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { FILLED, LEAST, letters } from '../../src/talk/fit';

/** every text in the story's lines */
const texts = (o: unknown): string[] => (Array.isArray(o) ? o.flatMap(texts) : o && typeof o === 'object' ? [...('who' in o && 'text' in o ? [String(o.text)] : []), ...Object.values(o).flatMap(texts)] : []);
it('no line of the story needs smaller letters than 14 px on a phone 390 wide, or 13 on one of 360', () => {
  const all = readdirSync('story/lines').flatMap((f) => texts(JSON.parse(readFileSync(`story/lines/${f}`, 'utf8')))); expect(all.length).toBeGreaterThan(500);
  // (a letter of the system's font is about half as wide as it is high)
  for (const t of all) for (const [wide, least] of [[390, 14], [360, 13]] as const) { const room = wide - 68, px = letters(t.length * 0.5, room, 19); expect(px, t).toBeGreaterThanOrEqual(least); expect(t.length * 0.5 * px, t).toBeLessThanOrEqual(FILLED * room + 1); }
});
it('short words keep the size they always had, and nothing gets too small to read', () => { expect(letters(5, 322, 19)).toBe(19); expect(letters(500, 322, 19)).toBe(LEAST); });

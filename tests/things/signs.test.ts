// A board that says what is really behind it, and leaves all the others as they were (src/things/signs.ts)
import { expect, it } from 'vitest';
import { saysAt, TELLS, WORDS } from '../../src/things/signs';

it('the dry goods shop has its own board, and no other board says anything else for it', () => {
  const l = 3.44, h = 0.62, is = saysAt(2_000_600, l, h), far = saysAt(2_000_601, l, h); expect([...TELLS.values()].flatMap(([, w]) => [...w])).toEqual(['南', '北', '雜', '貨']); expect(is.cells.length).toBe(4); expect(new Set(is.cells).size).toBe(4);
  // (its letters come after all the others' in the sheet, or are among them already)
  const words = new Set(WORDS.flat().flatMap(([face, w]) => [...w].map((c) => face + c))); expect(Math.max(...far.cells)).toBeLessThan(words.size); expect(Math.max(...is.cells)).toBeGreaterThanOrEqual(words.size);
});

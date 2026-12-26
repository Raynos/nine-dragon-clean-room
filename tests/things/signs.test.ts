// Boards that say what is really behind them, and leave all the others as they were (src/things/signs.ts)
import { expect, it } from 'vitest';
import { saysAt, TELLS, WORDS } from '../../src/things/signs';

const letters = [...new Set(WORDS.flat().flatMap(([face, w]) => [...w].map((c) => face + c)))];
it('a board over a shop says one of its own words, with a cell for every letter', () => {
  for (const [no, words] of TELLS) for (const [l, h] of [[3.44, 0.62], [1.9, 0.6], [1.2, 0.6], [0.6, 0.6]] as const) {
    const { cells } = saysAt(no, l, h); expect(cells.every((c) => c >= 0), `${no}`).toBe(true); expect(words.map((w) => w.length), `${no}`).toContain(cells.length);
  }
});
it('the dry goods shop on the ring street has its four letters', () => {
  expect(TELLS.get(2_000_600)![0]).toBe('南北雜貨'); const { cells } = saysAt(2_000_600, 3.44, 0.62); expect(new Set(cells).size).toBe(4); expect(Math.max(...cells)).toBeGreaterThanOrEqual(letters.length);
});
it('no other board changes for them', () => {
  // (as it was before any board had its own words: the dice's word, and its letters' first places in the sheet)
  for (let no = 0; no < 4000; no++) if (!TELLS.has(no)) expect(Math.max(...saysAt(no, 3, 0.6).cells)).toBeLessThan(letters.length);
});

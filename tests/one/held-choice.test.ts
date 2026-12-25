// Whoever plays the missions by keys holds the first answer until the choice is made, however little of his holding counts (by-keys.ts, `holder`)
import { expect, it } from 'vitest';
import { FIRST, HOLDS, holder } from './by-keys';

const DT = 1 / 60, CHOICE = 'Cut her down / Hand her a can';
/** the choice goes when he has held for `wants` s, and of each s only `counts` is counted. s until it is gone, or null */
function made(wants: number, counts: number, secs: number): { at: number | null; unmade: string[] } {
  const h = holder(); let held = 0;
  for (let t = 0; t < secs; t += DT) { if (h.tick(DT, CHOICE)) held += DT * counts; else held = 0; if (held >= wants) return { at: t, unmade: h.unmade }; }
  return { at: null, unmade: h.unmade };
}

it('holds a choice of 1.5 s until it is made, though only half of his holding counts', () => {
  const whole = made(1.5, 1, 20), half = made(1.5, 0.96 / 1.8, 20);
  expect(whole.at).toBeCloseTo(FIRST + 1.5, 1); expect(half.at).toBeCloseTo(FIRST + (1.5 * 1.8) / 0.96, 1); expect(half.unmade).toEqual([]);
});
it('lets go after 10 s, says which choice did not go, and tries again', () => {
  const { at, unmade } = made(1.5, 0, 2.5 * (FIRST + HOLDS)); expect(at).toBe(null); expect(unmade).toEqual([CHOICE, CHOICE]);
});
it('lets go when the choice is gone, and takes a new one as a new one', () => {
  const h = holder(), holds = (choice: string | null, secs: number): boolean => { let on = false; for (let t = 0; t < secs; t += DT) on = h.tick(DT, choice); return on; };
  expect(holds('a / b', 1)).toBe(true); expect(h.tick(DT, null)).toBe(false); expect(holds('a / b', 1)).toBe(true); expect(h.tick(DT, 'c / d')).toBe(false); expect(holds('c / d', 1)).toBe(true); expect(h.unmade).toEqual([]);
});

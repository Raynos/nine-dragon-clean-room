import { describe, expect, it } from 'vitest';
import { EVERY } from '../../src/kit/breath';
import { Breaths, MISSES } from '../../src/life/breaths';

/** plays it at 60 steps a second; `when` gives for each click how late he presses (s), null if he doesn't */
function play(of: number, when: (n: number) => number | null): Breaths {
  const b = new Breaths(of), done = new Set<number>(); for (let i = 0; i < 60 * 120 && !b.over; i++) { b.tick(1 / 60); for (let n = 2; n < of + 4; n++) { const w = when(n); if (w !== null && !done.has(n) && b.t >= n * EVERY + w) { done.add(n); b.press(); } } } return b;
}
describe('breathing for somebody', () => {
  it('gives gold to whoever keeps the beat, and less for a hand that is late', () => {
    expect(play(12, () => 0.03).medal).toBe('gold'); expect(play(12, (n) => (n % 3 ? 0.1 : 0.4)).medal).toBe('silver'); expect(play(12, () => 0.4).medal).toBeNull(); expect(play(12, () => 0.4).given).toBe(12);
  });
  it('ends after three breaths in a row that were missing, and not after two', () => {
    const none = play(12, () => null); expect(none.lost).toBe(true); expect(none.missed).toBe(MISSES); const some = play(12, (n) => (n % 3 === 0 ? 0 : null)); expect(some.lost).toBe(false); expect(some.good).toBe(4);
  });
  it('counts one press for a click, however often he presses', () => { const b = new Breaths(12); while (b.t < 2 * EVERY) b.tick(1 / 60); expect(b.press()).toBe('good'); expect(b.press()).toBe('again'); expect(b.given).toBe(1); });
});

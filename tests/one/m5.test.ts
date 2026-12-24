// Nine o'clock by itself (src/one/m5-nine.ts): what goes dark, and what comes back. The mission in the city: nine-oclock.test.ts; Foreman Wu: m5-wu.test.ts.
import { describe, expect, it } from 'vitest';
import { M } from '../../src/metrics';
import { NINE, Show } from '../../src/one/m5-nine';
import { TOWER } from '../../src/one/m5-roof';

describe('nine o\'clock', () => {
  const play = (s: Show, line: string | null, secs: number, over = false): void => { for (let t = 0; t < secs; t += M.tick) s.tick(M.tick, line, over); }, lit = (s: Show): number => { let n = 0; for (let f = 1; f <= 70; f++) for (let w = 1; w <= TOWER.wide; w++) if (s.at(f, w) > 0.5) n++; return n; };
  it('goes dark from the top to the bottom in four seconds, and one window comes back', () => {
    const s = new Show(); play(s, 'brother', 6); expect(lit(s)).toBe(TOWER.lit * TOWER.wide); play(s, 'watch', NINE.waits + 0.1); const half = NINE.sweep / 2; play(s, 'watch', half); expect(s.at(TOWER.lit, 1)).toBe(0); expect(s.at(1, 1)).toBe(1); play(s, 'watch', half); expect(lit(s)).toBe(0);
    play(s, 'tell', 4); play(s, 'ten-past', 3); expect(lit(s)).toBe(0); play(s, null, NINE.window + 0.4); expect(lit(s)).toBe(1); expect(s.at(TOWER.lit, TOWER.his)).toBe(1); play(s, 'there', 2); expect(lit(s)).toBe(1);
  });
  it('is never late for "There he is", however fast one taps', () => { const s = new Show(); for (const l of ['brother', 'watch', 'tell', 'ten-past', 'there']) play(s, l, 0.1); expect(lit(s)).toBe(1); });
  it('plays by itself when the talk is skipped, and ends', () => { const s = new Show(); play(s, 'brother', 1); play(s, null, 5, true); expect(lit(s)).toBe(0); play(s, null, 4, true); expect(lit(s)).toBe(1); play(s, null, 5, true); expect(s.over).toBe(true); });
});

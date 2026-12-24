import { expect, test } from 'vitest';
import { Stale } from '../../src/zone/city/stale';

test('a district that comes while he stands has its shadow in the next picture, once', () => {
  const s = new Stale(); expect(s.tick(0.016, 5, false)).toBe(false); s.now(); expect(s.tick(0.016, 5, false)).toBe(true); expect(s.tick(0.016, 5, false)).toBe(false);
});
test('cells that come one after another redraw it every second or so at most, and the last one is not forgotten', () => {
  const s = new Stale(); let n = 0; s.tick(0.016, 0, true); for (let i = 1; i <= 150; i++) if (s.tick(1 / 60, i, false)) n++;
  expect(n).toBeGreaterThan(0); expect(n).toBeLessThan(4); for (let i = 0; i < 90; i++) if (s.tick(1 / 60, 150, false)) n++; expect(n).toBeLessThan(5); expect(s.tick(2, 150, false)).toBe(false);
});
test('what he redraws by walking is not drawn twice', () => { const s = new Stale(); s.now(); expect(s.tick(0.016, 1, true)).toBe(false); expect(s.tick(1, 1, false)).toBe(false); });

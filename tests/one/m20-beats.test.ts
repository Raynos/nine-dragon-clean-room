// Mission 20 as far as it goes, beat by beat (src/one/m20): one thing about each that a player would miss first if it broke.
import { describe, expect, it } from 'vitest';
import { mission } from '../../src/one/m20';
import { HILL, hillside } from '../../src/one/m20/hill';
import { DARK } from '../../src/one/m20/windows';
import { looks, STAIR } from '../../src/one/m20/stairs';
import { starts } from './a-beat';

const start = starts(mission, 20);
describe('mission 20, beat by beat', () => {
  it('the hill: every window has a number of its own, the street goes first, and never row by row', () => { const { order, windows } = hillside(); expect(windows).toBeGreaterThan(1200); expect(Math.min(...order)).toBeGreaterThan(0); expect(Math.max(...order)).toBeLessThan(1); const per = windows / HILL.rows, mean = (a: number[]): number => a.reduce((x, y) => x + y, 0) / a.length, low = order.slice(0, Math.floor(per)), high = order.slice(-Math.floor(per)); expect(mean(low)).toBeLessThan(mean(high) - 0.4); expect(Math.max(...low)).toBeGreaterThan(Math.min(...order.slice(Math.floor(per * 3), Math.floor(per * 4)))); expect(new Set(order).size).toBeGreaterThan(windows * 0.95); });
  it('stairs-one: it goes dark when he is at the window, whether he waits there or walks on, and he hears them', async () => { const s = await start('stairs-one'), dark = (): number => (s.p as unknown as { dark: number }).dark; s.run(3); expect(dark()).toBe(DARK.parts[0]); expect(s.cues).toEqual([]); const w = looks(STAIR.first); s.g.hero.teleport({ ...w, y: w.y + 0.02 }, 0); let was = 0; s.run(DARK.takes[0] + 1, () => { expect(dark()).toBeGreaterThanOrEqual(was); was = dark(); }); expect(dark()).toBeCloseTo(DARK.parts[1]); expect(s.cues).toEqual(['first-windows']); expect(s.end).toBe('on'); s.g.hero.teleport({ x: 0, y: STAIR.landing.y + 0.02, z: STAIR.landing.z0 - 1 }, 0); s.run(0.5); expect(s.end).toBe('done'); });
  it('stairs-two: whoever runs past the window finds the whole hill dark all the same', async () => { const s = await start('stairs-two'); s.g.hero.teleport({ x: 0, y: STAIR.second.y + 1.2, z: STAIR.second.z1 - 2 }, 0); s.run(1); expect(s.cues).toEqual(['second-windows']); s.g.hero.teleport({ x: 0, y: STAIR.top.y + 0.02, z: STAIR.top.z0 - 1 }, 0); s.run(0.5); expect(s.end).toBe('done'); s.p.stop(); expect((s.p as unknown as { dark: number }).dark).toBe(1); });
});

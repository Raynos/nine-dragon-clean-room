// The moths of the lamp bridge: none until the widow has her lamp, then up beside the bridge, never through it, and as many to each lamp.
import { expect, it } from 'vitest';
import { ALL, DEEP, LEAVE, Moths, placed } from '../../src/districts/tower-bridge/moths';
import { HALF, POSTS } from '../../src/districts/tower-bridge/where';

const all = placed(336), run = (m: Moths, secs: number): void => { for (let t = 0; t < secs; t += 1 / 30) m.tick(1 / 30); };
it('has them come when she is given her lamp, and stay', () => { const m = new Moths(true); m.tells(0, false); m.tells(1, false); run(m, 5); expect(m.since).toBeNull(); m.tells(2, true); expect(m.since).toBe(0); run(m, ALL); m.tells(0, false); expect(m.since).toBeGreaterThan(ALL - .1); m.end(); });
it('has them all there when she had it before', () => { const m = new Moths(true); m.tells(2, false); expect(m.since).toBe(ALL); m.end(); });
it('brings them up beside the bridge and out of the deep', () => { for (const m of all) { expect(Math.abs(m.from[0])).toBeGreaterThan(HALF + 1.5); expect(m.from[1]).toBeLessThanOrEqual(-DEEP[0]); expect(m.sets).toBeLessThanOrEqual(LEAVE); } });
it('gives each lamp its own, and hers first', () => {
  for (const [, z] of POSTS) expect(all.filter((m) => m.lamp[2] === z).length).toBe(336 / POSTS.length); const first = (z: number): number => Math.min(...all.filter((m) => m.lamp[2] === z).map((m) => m.sets)); expect(first(-57.6)).toBeLessThan(first(-12));
});

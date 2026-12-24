// The painted sea in the painters' yard: a cloth like any other until she has her red, and then it lies before all that is painted there and behind the waves on the stage.
import { expect, it } from 'vitest';
import { BEFORE, HIGH, LivingSea, RISES, WIDE } from '../../src/districts/painters-yard/living-sea';
import { stage, STAGE } from '../../src/districts/painters-yard/where';

const run = (s: LivingSea, secs: number): void => { for (let t = 0; t < secs; t += 1 / 30) s.tick(1 / 30); };
it('stays a painting until she has the red, and moves from then on', () => {
  const s = new LivingSea(); run(s, 30); s.tells(0, false); s.tells(1, false); run(s, 5); expect(s.since).toBeNull(); s.tells(2, true); expect(s.since).toBe(0); run(s, 40); expect(s.since).toBeGreaterThan(39);
  // (once it lives it isn't painted dead again, also when somebody takes the contract anew)
  s.tells(0, false); s.tells(1, false); run(s, 2); expect(s.since).toBeGreaterThan(41); s.end();
});
it('is there at once, with the sun up, when it was brought before', () => { const s = new LivingSea(); s.tells(2, false); expect(s.since).toBe(RISES); s.end(); });
it('hangs before the painted cloth and behind the sawn waves, on the stage', () => {
  const s = new LivingSea(), [x, z] = stage(0, BEFORE); expect(s.mesh.position.x).toBeCloseTo(x); expect(s.mesh.position.z).toBeCloseTo(z); expect(WIDE / 2).toBeLessThan(STAGE.half); expect(HIGH).toBeGreaterThan(6);
  // the last painted line lies 0.1 + 10 x 0.02 m and the cloth's folds before the wall; the first waves stand at 1.05
  const p = s.mesh.geometry.getAttribute('position'); let far = -9; for (let i = 0; i < p.count; i++) far = Math.max(far, p.getZ(i)); expect(BEFORE).toBeGreaterThan(.1 + 10 * .02 + .02); expect(BEFORE + far).toBeLessThan(.95); s.end();
});

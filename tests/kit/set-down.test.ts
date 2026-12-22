// A child set down stands on the floor. Without setDown() the feet stayed at the height of his arm, and they sat on air.
import { expect, it } from 'vitest';
import type { HeroState } from '../../src/hero/state';
import { bodyOf, seat, setDown } from '../../src/kit/people';

const stand = (x: number) => ({ pos: { x, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', load: null } as unknown as HeroState);
function foot(down: boolean): number {
  const man = bodyOf('rail'), child = bodyOf('sister'), run = (f: () => void) => { for (let i = 0; i < 60; i++) f(); };
  run(() => { man.update(1 / 60, stand(0)); seat(child, man, 'onArmL', 0, 1 / 60); });
  if (down) setDown(child, { x: 0.3, y: 0, z: 0.7 }, 0);
  // a fifth of a second later: the animator lets the feet sink by itself too, but one of them hangs there for half a second
  for (let i = 0; i < 12; i++) child.update(1 / 60, { ...stand(0.3), pos: { x: 0.3, y: 0, z: 0.7 } });
  return Math.max(...(['footL', 'footR'] as const).map((j) => child.bones[child.rig.id[j]].matrixWorld.elements[13]));
}
it('a child set down has both feet on the floor', () => {
  expect(foot(true)).toBeLessThan(0.12);
  expect(foot(false)).toBeGreaterThan(0.3); // as it was
});

// Zhen has one body for the film before the duel, the duel and the film after it. What a film did with it may not be left on it: she stood with her
// back to him, for the film turned her round again after every picture of the fight.
import { Euler } from 'three/webgpu';
import { expect, it } from 'vitest';
import { angDiff } from '../../src/core/rng';
import { ZHEN } from '../../src/duel/body';
import { RealPerson } from '../../src/film/cast';
import { create, type Hero } from '../../src/hero/hero';

it('after a film her body turns where the fight turns it, and in the next film where the film does', () => {
  const body = create(ZHEN.params, ZHEN.seed, 'hero', { outfit: ZHEN.outfit }), zero = { x: 0, y: 0, z: 0 };
  const film = new (RealPerson as unknown as new (kind: 'zhen', body: Hero, worn: null) => RealPerson)('zhen', body, null), yaw = () => new Euler().setFromQuaternion(body.group.quaternion, 'YXZ').y;
  const show = (facing: number) => film.show({ pos: { ...zero }, facing, vel: { ...zero }, lookAt: null } as never, 1 / 30, zero as never);
  const fights = (facing: number) => body.update(1 / 30, { pos: { ...zero }, facing, vel: { ...zero }, grounded: true, mode: 'move', armed: true, tied: true });
  for (const facing of [0.4, 2.5, -2]) { fights(facing); expect(Math.abs(angDiff(yaw(), facing)), `before any film, ${facing}`).toBeLessThan(0.01); }
  show(1); expect(Math.abs(angDiff(yaw(), 1)), 'in the film').toBeLessThan(0.01); film.let();
  for (const facing of [3, -1.2]) { fights(facing); expect(Math.abs(angDiff(yaw(), facing)), `after it, ${facing}`).toBeLessThan(0.01); }
  show(-0.7); expect(Math.abs(angDiff(yaw(), -0.7)), 'in the next film').toBeLessThan(0.01);
});

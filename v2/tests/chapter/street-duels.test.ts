import { expect, it } from 'vitest';
import { walk } from './walk';

it.each([
  ['under the awning', -101, -32, -101, -29],
  ['coming off the stairs', -100, -25, -101, -28],
  ['round the end post', -101, -25, -101, -28],
  ['by the lift', -99, -31, -101.725, -31],
] as const)('a lone cleaver can reach a stationary Courier %s', async (_, x, z, hx, hz) => {
  const { game, hero, tick, nav, look } = await walk('quiet');
  const start = nav.nearest({ x, y: 250, z }, 3)!;
  const at = nav.nearest({ x: hx, y: 250, z: hz }, 3)!;
  tick(77);
  hero.teleport({ ...at, y: at.y + .04 }, 1.81);
  look.yaw = -1.35;
  const foe = game.fight.spawn('cleaver_boy', 1, { ...start, y: start.y + .02 });
  foe.wake();
  const hits: number[] = [];
  game.fight.on(e => {
    if (e.type === 'hurt' && e.tell.foe === foe) hits.push(game.fight.time - e.tell.t0);
  });
  for (let i = 0; i < 6 * 60 && !hits.length; i++) tick();
  expect(hits).toHaveLength(1);
  expect(hits[0]).toBeGreaterThanOrEqual(.6 - 1e-6);
  expect(foe.rescued).toBe(0);
});

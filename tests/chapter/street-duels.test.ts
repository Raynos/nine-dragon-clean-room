import { expect, it } from 'vitest';
import { Hints } from '../../src/game/hints';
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

it('teaches parry, then counter, then retires each hint after the matching input', async () => {
  const { game, hero, tick, hand, look } = await walk('quiet');
  const { fight } = game;
  const hints = new Hints(game);
  // Opening chatter waits until the player moves, as in Play.tick.
  game.held = true;
  tick(77);
  hero.teleport({ x: -101, y: 250.04, z: -28 }, 1.81);
  look.yaw = -1.35;
  const foe = fight.spawn('cleaver_boy', 1, { x: -99, y: 250.02, z: -28.5 });
  foe.wake();
  const read = () => { hints.tick(); return hints.now?.id; };
  for (let i = 0; i < 200 && !foe.act; i++) tick();
  const tell = foe.act!.tell;
  expect(read()).toBe('parry');
  for (let i = 0; i < 120 && tell.strikeAt - fight.time > .08; i++) tick();
  hand.tap('parry');
  for (let i = 0; i < 15 && !hints.seen.parried; i++) tick();
  expect(hints.seen.parried).toBe(true);
  expect(read()).toBe('counter');
  tick(12);
  hand.tap('attack');
  for (let i = 0; i < 15 && !hints.seen.countered; i++) tick();
  expect(hints.seen.countered).toBe(true);
  expect(read()).not.toBe('counter');
});

import { expect, test } from 'vitest';
import { laid } from '../../src/drains/look';
import { Set4 } from '../../src/look/hall/build';
import { Shape } from '../../src/look/hall/paints';
import { DRAINS } from '../../src/one/m11/where';
import { Bot, rig } from '../bot';
import { towardsShaft } from '../one/m11-keys';

// At 118.0 s on the earned Foundry save a shove in the lamp fight put
// the pilot here, behind the final turn. Its goal was still the far end.
const shoved = DRAINS.from({ x: -149.5, y: 72.04, z: -93.4 });
const head = { x: 36.6, z: 50.1 };

test('after a fight in the bend the M11 hand walks back into the right tunnel', async () => {
  const set = new Set4(new Shape());
  laid(set);
  const place = await rig(set.solids), bot = new Bot(place, shoved);
  const walk = (recover: boolean) => bot.run(8, () => {
    const p = bot.hero.pos;
    const to = recover ? towardsShaft(p, head) : head;
    const d = Math.hypot(to.x - p.x, to.z - p.z);
    bot.stick((to.x - p.x) / d, (to.z - p.z) / d);
    return p.x > 34.6;
  });
  expect(walk(false)).toBe(false);
  expect(walk(true)).toBe(true);
  bot.remove();
  place.phys.world.free();
});

test('leave the first fork, the right tunnel and the shaft approach alone', () => {
  expect(towardsShaft(shoved, { x: 9, z: 47 })).toEqual({ x: 9, z: 47 });
  expect(towardsShaft({ x: 14.1, z: 51.9 }, head)).toEqual(head);
  expect(towardsShaft({ x: 35, z: 48 }, head)).toEqual(head);
});

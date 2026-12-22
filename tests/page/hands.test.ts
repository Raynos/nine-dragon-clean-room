// The page watches over him in case he is stuck (src/core/rescue.ts). Hanging by his hands he is as still as somebody who is stuck,
// and it used to put him back at the start after a second.
import { expect, it } from 'vitest';
import { Rescue } from '../../src/core/rescue';
import type { Climber } from '../../src/move/climber';
import { box, floor, Hands, yard } from '../move/hands';

const START = { x: 20, y: 0.05, z: 20 };
/** he falls past a wall, his hands catch its top, and he hangs there for `secs`. `seen`: how the watch sees him */
async function hangs(secs: number, seen: (h: Climber) => Climber): Promise<{ hung: boolean; put: string | null; st: string }> {
  const h = new Hands(await yard([floor(0), box(0, 10, -3, 6, 10, 1)]), START), rescue = new Rescue(seen(h.hero), () => START);
  h.hero.teleport({ x: 0, y: 18.6, z: -1.6 }, Math.PI); rescue.placed(); h.stick(0, -1);
  const hung = h.run(3, () => h.hero.st === 'hang'); h.stick(0, 0); let put: string | null = null;
  h.run(secs, () => { put = rescue.tick(h.hero.dead); return put !== null; });
  return { hung, put, st: h.hero.st };
}

it('leaves him alone while he hangs by his hands. Seen as one who only stands still, as it was, he is put back', async () => {
  expect(await hangs(8, (h) => h)).toEqual({ hung: true, put: null, st: 'hang' });
  const as = (st: string) => (h: Climber): Climber => new Proxy(h, { get: (t, k) => (k === 'st' ? st : Reflect.get(t, k)) });
  for (const st of ['climb', 'mantle', 'swim']) expect((await hangs(4, as(st))).put, st).toBeNull();
  const old = await hangs(8, as('move'));
  expect(old.hung).toBe(true); expect(old.put).not.toBeNull();
});

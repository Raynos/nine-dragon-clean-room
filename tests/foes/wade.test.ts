// A foe in deep water makes less way, and nothing else about him changes.
import { expect, it } from 'vitest';
import type { Foe } from '../../src/foes/foe';
import { yard } from './yard';

/** where he is after each tick, and how long each of his warnings was */
async function goes(id: string, far: number, secs: number, wade?: number): Promise<{ way: number[]; told: number[] }> {
  const y = await yard({ level: 6 }), f: Foe = y.add(id, 0, -far), way: number[] = [];
  if (wade !== undefined) f.wade = wade;
  y.run(secs, () => { y.fighter.hp = y.fighter.maxHp; way.push(f.pos.x, f.pos.y, f.pos.z); return false; });
  return { way, told: y.of('tell').map((e) => e.tell.strikeAt - e.tell.t0) };
}

it('on dry ground he goes exactly as if there were no such thing', async () => {
  const dry = await goes('cleaver', 9, 8), one = await goes('cleaver', 9, 8, 1);
  expect(dry.told.length).toBeGreaterThan(1);
  expect(one).toEqual(dry);
});
it('at 0.5 he makes half the way in the same time', async () => {
  const gone = async (wade: number) => { const { way } = await goes('cleaver', 24, 2, wade); return 24 + way.at(-1)!; };
  const all = await gone(1), half = await gone(0.5);
  expect(all).toBeGreaterThan(4);
  expect(half / all).toBeCloseTo(0.5, 2);
});
it.each(['cleaver', 'baton', 'dashsword', 'spear'])('%s: no warning is shorter for it', async (id) => {
  const dry = Math.min(...(await goes(id, 3, 12)).told), wet = (await goes(id, 3, 12, 0.5)).told;
  expect(wet.length).toBeGreaterThan(0);
  expect(Math.min(...wet)).toBeGreaterThanOrEqual(dry - 1e-6);
});

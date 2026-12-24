// A low parapet at a deadly drop, with the unseen edge over it: he does not leap over it, and does not pull himself up on it to go over that way either. From the drop's side he still climbs back in.
import { expect, it } from 'vitest';
import { box, floor, Hands, yard } from './hands';

/** a roof 40 m up as far as z 0, a parapet 1.6 m high at its end, and over that the edge */
const roof = (held: boolean) => yard([floor(0, 60), box(0, 39.5, 10, 20, .5, 10), box(0, 40.8, .3, 20, .8, .3), ...(held ? [{ ...box(0, 43.6, .3, 20, 2, .05), edge: -1 as const }] : [])]);
/** at a run towards the parapet, with a leap before it */
async function leaps(held: boolean): Promise<Hands> {
  const h = new Hands(await roof(held), { x: 0, y: 40.03, z: 8 }); h.hero.umbrella = false; h.stick(0, -1); h.pad.press('sprint');
  h.run(3, () => h.hero.pos.z < 2.4); h.pad.press('jump'); h.run(.1); h.pad.release('jump'); h.run(3); return h;
}

it('without the edge he pulls himself up on the parapet and goes over', async () => { const h = await leaps(false); expect(h.hero.pos.z).toBeLessThan(-.5); expect(h.hero.pos.y).toBeLessThan(39); });
it('with it he stays on the roof', async () => { const h = await leaps(true); expect(h.hero.pos.z).toBeGreaterThan(.3); expect(h.hero.pos.y).toBeGreaterThan(39.9); });
it('and from outside he climbs in over the same parapet', async () => {
  const h = new Hands(await roof(true), { x: 0, y: 40.8, z: -.5 }, undefined, 0); h.hero.umbrella = false; h.stick(0, 1); h.run(2.5);
  expect(h.hero.pos.z).toBeGreaterThan(.3); expect(h.hero.pos.y).toBeGreaterThan(39.9);
});
it('a story opens it for a leap, there and nowhere else, and shuts it again', async () => {
  const place = await roof(true), goes = async (gap?: { x: number; y: number; z: number }, then?: true): Promise<number> => {
    const shut = gap && place.phys.opens(gap, 1.2); if (then) shut?.(); const h = new Hands(place, { x: 0, y: 40.03, z: 8 }); h.hero.umbrella = false; h.stick(0, -1); h.pad.press('sprint'); h.run(3, () => h.hero.pos.z < 2.4); h.pad.press('jump'); h.run(.1); h.pad.release('jump'); h.run(3); shut?.(); return h.hero.pos.z;
  };
  expect(await goes({ x: 0, y: 42.4, z: .3 })).toBeLessThan(-.5); expect(await goes()).toBeGreaterThan(.3); expect(await goes({ x: 0, y: 42.4, z: .3 }, true)).toBeGreaterThan(.3); expect(await goes({ x: 30, y: 42.4, z: .3 })).toBeGreaterThan(.3);
});

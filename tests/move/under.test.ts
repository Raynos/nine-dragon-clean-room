// A thin floor over his head is nothing to hold: he hangs from its edge or not at all, and never climbs up through it.
import { describe, expect, it } from 'vitest';
import { findLip } from '../../src/move/feel-walls';
import { N } from '../../src/move/numbers';
import { box, floor, Hands, yard } from './hands';

/** a plate 2 m square and 16 cm thick, its top 2 m over the ground: a board of a water wheel, or a balcony */
const TOP = 2, plate = box(0, TOP - 0.08, 0, 1, 0.08, 1);
const lipFrom = async (x: number, z: number, y = 0, still = true) => {
  const place = await yard(still ? [floor(0), plate] : [floor(0)]);
  if (!still) { const p = place.phys.platform([box(0, -0.08, 0, 1, 0.08, 1)]); place.phys.movePlatform(p, 0, TOP, 0, { x: 0, y: 0, z: 0, w: 1 }); }
  place.phys.step(); place.phys.step();
  return findLip(place.phys, { x, y, z }, -1, 0, N.handLow, N.handReach, N.handOut);
};

describe.each([['a still balcony', true], ['a board that moves', false]] as const)('%s over his head', (_name, still) => {
  it.each([[0.4, 0], [0, 0], [0.55, -0.6], [-0.3, 0.5]])('is no lip from under it, at %f, %f', async (x, z) => { expect(await lipFrom(x, z, 0, still)).toBeNull(); });
  it('and is not one while he is in the air under it', async () => { expect(await lipFrom(0.4, 0, 0.1, still)).toBeNull(); });
  it('but its edge still is, from in front of it', async () => {
    const lip = await lipFrom(1.5, 0, 0, still); expect(lip).not.toBeNull(); expect(lip!.x).toBeCloseTo(1, 1); expect(lip!.y).toBeCloseTo(TOP, 1); expect(lip!.nx).toBeCloseTo(1, 1); expect(lip!.stand).not.toBeNull();
  });
});

it('a lip at his chest has nothing to do with it: a table is gone over as before', async () => {
  const place = await yard([floor(0), box(0, 0.95, 0, 1, 0.08, 1)]); place.phys.step();
  expect(findLip(place.phys, { x: 1.5, y: 0, z: 0 }, -1, 0, N.handLow, N.handReach, N.handOut)).not.toBeNull();
});

it('he jumps under a balcony with the stick held, wherever he stands, and stays under it', async () => {
  const place = await yard([floor(0), box(0, 2.42, 0, 1.5, 0.08, 1.5)]);
  for (const [x, z] of [[0, 0], [0.6, 0.3], [-0.5, 0.8]]) for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1]]) {
    const h = new Hands(place, { x, y: 0.03, z }); h.stick(sx * 0.4, sz * 0.4); h.pad.tap('jump');
    let most = 0; h.run(1.2, () => { if (Math.abs(h.hero.pos.x) < 1.2 && Math.abs(h.hero.pos.z) < 1.2) most = Math.max(most, h.hero.pos.y); return Math.abs(h.hero.pos.x) > 1.1 || Math.abs(h.hero.pos.z) > 1.1; });
    expect(most, `from ${x}, ${z} towards ${sx}, ${sz}`).toBeLessThan(0.7); h.remove();
  }
});

// He comes back exactly where he left, in ten tight places too: he walks into each by himself, up to where it stops him, closes the page there, and stands on the same spot when he opens it.
// Only where something solid stands in his place now is he moved, and then to the nearest free spot beside it.
import { describe, expect, it } from 'vitest';
import { bodyBlocked, sameSpot } from '../../src/core/safe-ground';
import type { BoxCol } from '../../src/core/physics';
import type { Vec } from '../../src/core/hook';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';
import { Bot, box, rig } from '../bot';

const START: Vec = { x: 0, y: 50, z: 0 }, turned = (b: BoxCol, deg: number): BoxCol => ({ ...b, rot: { x: 0, y: Math.sin(deg * Math.PI / 360), z: 0, w: Math.cos(deg * Math.PI / 360) } });
const steps = (x: number, n: number, rise = 0.17, run = 0.28): BoxCol[] => Array.from({ length: n }, (_, i) => box(x + i * run + 2, 50 + (i + 1) * rise / 2, 0, 2, (i + 1) * rise / 2, 1.5));
/** what stands there, which way he pushes, for how long */
const TIGHT: Readonly<Record<string, readonly [boxes: BoxCol[], x: number, z: number, secs: number]>> = {
  'his nose at a wall': [[box(4, 52, 0, 0.5, 2, 3)], 1, 0, 2.5],
  'a corner': [[box(4, 52, 0, 0.5, 2, 4), box(0, 52, 4, 4.5, 2, 0.5)], 0.7, 0.7, 3],
  'a sharp corner': [[turned(box(4, 52, 0.9, 3, 2, 0.4), 25), turned(box(4, 52, -0.9, 3, 2, 0.4), -25)], 1, 0, 3],
  'the foot of a stair': [steps(1, 8), 1, 0, 0.35],
  'half way up a stair': [steps(1, 14), 1, 0, 1.1],
  'on a stair, a shoulder at its wall': [[...steps(1, 14), box(4, 53, 1.2, 4, 3, 0.4)], 1, 0.4, 1.2],
  'between a counter and a wall': [[box(3, 50.5, 0.85, 2, 0.5, 0.45), box(3, 52, -0.85, 2, 2, 0.45)], 1, 0, 1],
  'in a doorway': [[box(3, 52, 1.5, 0.1, 2, 1.05), box(3, 52, -1.5, 0.1, 2, 1.05)], 1, 0, 1],
  'under a stair, his hat at it': [[box(3, 52.35, 0, 1.5, 0.5, 2)], 1, 0, 1],
  'on a ledge at a wall': [[box(3, 50.1, 0, 2, 0.1, 0.35), box(3, 52, -0.8, 2, 2, 0.45)], 1, -0.2, 1],
};
describe('he stands where he closed the page', () => {
  it.each(Object.entries(TIGHT))('%s', async (_what, [boxes, x, z, secs]) => {
    const place = await rig(boxes), { phys } = place, b = new Bot(place, START); b.stick(x, z); b.run(secs); b.stick(0, 0); b.run(0.6); const { pos } = b.hero, at = { x: pos.x, y: pos.y, z: pos.z }; expect(Math.hypot(at.x, at.z)).toBeGreaterThan(0.5);
    expect(sameSpot(phys, at)).toEqual(at);
  });
  it('a house has been built there since: beside it, at the nearest free spot, and never in it', async () => {
    for (const [boxes, most] of [[[box(0.2, 52, 0, 0.5, 2, 3)], 1], [[box(0, 50.4, 0, 0.4, 0.4, 0.4)], 1], [[box(0, 52, 0, 0.9, 2, 0.9)], 1.5]] as const) {
      const { phys } = await rig([...boxes]), at = sameSpot(phys, START)!; expect(at).not.toBe(null); const far = Math.hypot(at.x, at.z); expect(far).toBeGreaterThan(0.2); expect(far).toBeLessThan(most); expect(Math.abs(at.y - 50)).toBeLessThan(0.1); expect(bodyBlocked(phys, at.x, at.y, at.z)).toBe(false);
    }
  });
  it('a big one, or no floor at all any more: nothing near is good, and the wider search has to say where', async () => { expect(sameSpot((await rig([box(0, 55, 0, 6, 5, 6)])).phys, START)).toBe(null); expect(sameSpot((await rig([])).phys, { x: 500, y: 50, z: 0 })).toBe(null); });
});
it('whoever closes the page in a room comes back right before its door, looking at it, also out of the save', () => {
  const m = new Map<string, string>(), s: Shelf = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }, one = new Visit(new City(s), s); one.goesIn({ at: { x: 1, y: 2, z: 3 }, facing: 0.5 }); expect(one.spot.on).toBe(null);
  one.stands('city', { x: 9, y: 2, z: 3 }, 'b', null, 1); one.goesIn({ at: { x: 1, y: 2, z: 3 }, facing: 0.5 }); one.keep(); const { spot } = new Visit(new City(s), s); expect(spot).toMatchObject({ on: 'city', shape: 'b', at: { x: 1, y: 2, z: 3 } }); expect(spot.facing).toBeCloseTo(0.5 + Math.PI);
});

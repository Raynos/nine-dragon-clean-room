// The camps of the big city's districts: everybody stands on the open road, in his own camp, and none where somebody arrives.
import { expect, it } from 'vitest';
import { card } from '../../src/districts/west-market/card';
import { HALF, outOf } from '../../src/districts/west-market/where';
import { zone } from '../../src/districts/west-market/zone';
import { eliteOf } from '../../src/zone/grounds';

it('West Market: two gangs on the open road, inside the district, away from the bridge\'s end where he comes in', () => {
  expect(zone.id).toBe(card.id); expect(zone.camps.length).toBeGreaterThan(1); const { min, max } = card.box, come = card.spots.bridge!.at;
  for (const c of zone.camps) {
    expect(c.id.startsWith(`${zone.id}.`)).toBe(true); expect(Math.hypot(c.mark.x - come.x, c.mark.z - come.z), c.name).toBeGreaterThan(9); expect(come.x > c.box.max.x || come.z > c.box.max.z, 'they do not see him at once').toBe(true);
    for (const b of c.bands) { expect(b.length).toBeGreaterThanOrEqual(3); expect(b.some(eliteOf)).toBe(false); for (const { at } of b) {
      const { q } = outOf(at.x, at.z); /* (behind the kerb the shelf is as open as the road, one step lower) */ expect(q, `${c.name} ${at.x} ${at.z}`).toBeLessThan(HALF); expect(q).toBeGreaterThan(-HALF - 4.5); expect(at.x > c.box.min.x && at.x < c.box.max.x && at.z > c.box.min.z && at.z < c.box.max.z).toBe(true); expect(at.x > min.x && at.x < max.x && at.z > min.z && at.z < max.z).toBe(true);
      for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1);
    } }
  }
  for (const j of zone.jobs) expect(zone.camps.some((c) => j.counts({ den: c.id } as never)), j.name).toBe(true);
});

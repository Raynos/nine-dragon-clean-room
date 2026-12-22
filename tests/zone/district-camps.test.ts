// The camps of the big city's districts: everybody stands on the open road, in his own camp, and none where somebody arrives.
import { expect, it } from 'vitest';
import { card } from '../../src/districts/west-market/card';
import { HALF, outOf } from '../../src/districts/west-market/where';
import { zone } from '../../src/districts/west-market/zone';
import { eliteOf } from '../../src/zone/grounds';
import { ring } from '../combat/ring';

it('West Market: two gangs and a patrol on the open road, inside the district, away from the bridge\'s end where he comes in', () => {
  expect(zone.id).toBe(card.id); expect(zone.camps.length).toBeGreaterThan(1); const { min, max } = card.box, come = card.spots.bridge!.at;
  for (const c of zone.camps) {
    expect(c.id.startsWith(`${zone.id}.`)).toBe(true); expect(Math.hypot(c.mark.x - come.x, c.mark.z - come.z), c.name).toBeGreaterThan(9); expect(come.x > c.box.max.x || come.z > c.box.max.z, 'they do not see him at once').toBe(true);
    for (const b of c.bands) { expect(b.length).toBeGreaterThanOrEqual(3); expect(b.some(eliteOf)).toBe(!!c.hard); for (const { at } of b) { if (c.walks) { const { by } = c.walks, to = outOf(at.x + by.x, at.z + by.z); expect(to.q).toBeLessThan(HALF); expect(to.q).toBeGreaterThan(-HALF - 4.5); expect(at.z + by.z).toBeGreaterThan(c.box.min.z); }
      const { q } = outOf(at.x, at.z); /* (behind the kerb the shelf is as open as the road, one step lower) */ expect(q, `${c.name} ${at.x} ${at.z}`).toBeLessThan(HALF); expect(q).toBeGreaterThan(-HALF - 4.5); expect(at.x > c.box.min.x && at.x < c.box.max.x && at.z > c.box.min.z && at.z < c.box.max.z).toBe(true); expect(at.x > min.x && at.x < max.x && at.z > min.z && at.z < max.z).toBe(true);
      for (const o of b) if (o.at !== at) expect(Math.hypot(o.at.x - at.x, o.at.z - at.z)).toBeGreaterThan(1.1);
    } }
  }
  for (const r of zone.rares) for (const { x, z } of Object.values(r.spots)) { expect(outOf(x, z).q).toBeLessThan(HALF); expect(z > min.z && z < max.z && x > min.x && x < max.x, r.name).toBe(true); expect(Math.hypot(x - card.spots.luk!.at.x, z - card.spots.luk!.at.z)).toBeGreaterThan(20); }
  for (const j of zone.jobs) expect(zone.camps.some((c) => j.counts({ den: c.id, rank: c.hard ? 'elite' : 'common' } as never)), j.name).toBe(true);
});

it('a patrol walks there and back until he comes near, then all of it fights', async () => {
  const r = await ring({ level: 3 }), { fight } = r, set = (x: number, z: number): void => { Object.assign(fight.hero.pos, { x, z }); };
  const box = { min: { x: -14, y: 49, z: -14 }, max: { x: 14, y: 53, z: 14 } }, foes = [{ kind: 'cleaver_boy' as const, at: { x: 10, y: 50, z: -8 } }, { kind: 'cleaver_boy' as const, at: { x: 11.6, y: 50, z: -8 } }]; set(-12, 0);
  fight.dens.add({ id: 'walk', name: 'Patrol', level: 3, box, foes, walks: { by: { x: 0, y: 0, z: 14 }, pace: 1.5, notices: 6 } }); r.run(1);
  const men = fight.dens.of('walk'); expect(men.length).toBe(2); let far = -8, back = false;
  r.run(30, () => { set(-12, 0); const { z } = men[0].pos; far = Math.max(far, z); if (far > 4.5 && z < -5) back = true; return back; });
  expect(far).toBeGreaterThan(4.5); expect(back, 'and back').toBe(true); expect(men.some((m) => m.awake)).toBe(false);
  set(men[0].pos.x - 4, men[0].pos.z); r.run(0.5); expect(men.every((m) => m.awake)).toBe(true);
});

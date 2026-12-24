// The iron flower in the yard under the iron stair: a throw once in a while, five in a row for whoever brought old iron, and nobody stands in the furnace or in the way.
import { expect, it } from 'vitest';
import { faces, FEAST, THROW, Throws } from '../../src/districts/yard-stair/iron-flower';
import { shapes } from '../../src/districts/yard-stair/shapes';
import { GROUND, OPENS, POT, STANDS } from '../../src/districts/yard-stair/where';
import { people, yardSolids } from '../../src/districts/yard-stair/yard';
import { zone } from '../../src/districts/yard-stair/zone';

const DT = 1 / 60, play = (t: Throws, secs: number): { left: number[]; opened: number[] } => { const left: number[] = [], opened: number[] = []; for (let s = 0; s < secs; s += DT) t.tick(DT, () => left.push(s), () => opened.push(s)); return { left, opened }; };
it('opens over the yard once in a while, just after it has left the ladle', () => {
  const { left, opened } = play(new Throws(), 40), all = THROW.all + THROW.rests; expect(opened.length).toBeGreaterThanOrEqual(3); opened.forEach((s, i) => { expect(s - left[i]!).toBeCloseTo(THROW.opens - THROW.leaves, 1); if (i) expect(s - opened[i - 1]!).toBeCloseTo(all, 0); });
});
it('opens five times in a row for whoever brought him old iron, and then as before', () => {
  const t = new Throws(); play(t, 9); t.feast(); const { opened } = play(t, 30), close = opened.filter((s, i) => i && s - opened[i - 1]! < 3).length; expect(close).toBeGreaterThanOrEqual(FEAST.many - 1); expect(opened.at(-1)! - opened.at(-2)!).toBeGreaterThan(5);
});
it('lights the yard as it opens, and lets it go dark again', () => { const t = new Throws(); expect(t.light).toBe(0); play(t, 2.5 + THROW.opens + .1); expect(t.light).toBeGreaterThan(.6); play(t, 4.2); expect(t.light).toBeLessThan(.05); });
it('looks to the pot while he dips, and over the yard when he throws', () => { expect(Math.cos(faces(.9) - Math.atan2(POT.x - STANDS.x, POT.z - STANDS.z))).toBeGreaterThan(.99); expect(Math.cos(faces(THROW.leaves) - Math.atan2(OPENS.x - STANDS.x, OPENS.z - STANDS.z))).toBeGreaterThan(.99); });
it('has a lamp of its own as the first of the place, which the flower brightens', () => { const { lamps } = shapes({ phone: false } as never); expect(Math.hypot(lamps[0]!.at[0] - POT.x, lamps[0]!.at[2] - POT.z)).toBeLessThan(.1); });
it('leaves the paths free: nobody and no box before the stair, before the gate in the west, or where the pans are given', () => {
  const work = zone.jobs[0]!.work!, give = work.kind === 'bring' ? work.give.at : null, ways = [[-166.5, 234.2], [-160, 234], [-155, 233.4], [-166.5, 222], [-163.4, 223]] as const;
  for (const p of people.stands) if (Math.abs(p.at.y - GROUND) < .3) { for (const [x, z] of ways) expect(Math.hypot(p.at.x - x, p.at.z - z), p.id).toBeGreaterThan(1.4); expect(Math.hypot(p.at.x - give!.x, p.at.z - give!.z), p.id).toBeGreaterThan(1); for (const b of yardSolids()) expect(Math.abs(p.at.x - b.x) > b.hx + .2 || Math.abs(p.at.z - b.z) > b.hz + .2, p.id).toBe(true); }
  for (const b of yardSolids()) for (const [x, z] of [...ways, [give!.x, give!.z] as const]) expect(Math.abs(x - b.x) > b.hx + .4 || Math.abs(z - b.z) > b.hz + .4).toBe(true);
});

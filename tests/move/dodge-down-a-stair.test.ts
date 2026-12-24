// A dodge down a narrow stair, along its railing, lost the treads: he flew on level and went over the rail at the flight's end (the folded stair of the Hanging Village,
// 24 December 2026: ten times on the way down). He follows the treads now; off a single ledge he goes as before.
import { expect, it } from 'vitest';
import { box, floor, Hands, yard } from './hands';

/** the measures of the flights there */
const RISE = 0.175, DEEP = 0.27, MANY = 17, HALF = 0.575, TOP = RISE * MANY, END = DEEP * MANY;
const under = (z: number): number => Math.max(0, Math.min(TOP, TOP - Math.ceil(z / DEEP) * RISE));
/** a flight going down towards +z from a landing to another, with a railing on both its sides and at its end */
const flight = () => [floor(-20), box(0, TOP - 0.1, -3, HALF, 0.1, 3), ...Array.from({ length: MANY }, (_, i) => box(0, TOP - RISE * (i + 1) - 0.1, DEEP * (i + 0.5), HALF, 0.1, DEEP / 2)), box(0, -0.1, END + 0.7, HALF, 0.1, 0.7), box(0, 0.55, END + 1.4, HALF, 0.55, 0.05),
  ...[-1, 1].flatMap((k) => [box(k * (HALF + 0.03), TOP + 0.5, -3, 0.04, 0.6, 3), box(k * (HALF + 0.03), 0.5, END + 0.7, 0.04, 0.6, 0.75), ...Array.from({ length: 6 }, (_, i) => box(k * (HALF + 0.03), under((i + 0.5) * 0.8) + 0.25, (i + 0.5) * 0.8, 0.04, 0.835, 0.4))])];
const goes = async (solids: ReturnType<typeof box>[], from: { x: number; y: number; z: number }, secs: number, aslant: number, when: number): Promise<{ low: number; far: number; air: number; high: number }> => {
  const h = new Hands(await yard(solids), from); h.run(0.2); let air = 0, far = -9, high = 0, k = 0; h.stick(aslant, 1);
  h.run(secs, () => { h.stick(aslant, 1); if (k++ === when) h.pad.tap('dodge'); if (!h.hero.grounded) air++; far = Math.max(far, h.hero.pos.z); high = Math.max(high, h.hero.pos.y - under(h.hero.pos.z)); return false; });
  const low = h.hero.pos.y; h.remove(); return { low, far, air, high };
};
it.each([-0.4, -0.2, -0.05, 0, 0.05, 0.2, 0.4])('dashing down between the railings he stays on the treads: aslant %s', async (aslant) => {
  for (const when of [0, 8, 16, 24]) { const r = await goes(flight(), { x: 0, y: TOP + 0.03, z: -1 }, 2, aslant, when);
    expect(r.high, JSON.stringify(r)).toBeLessThan(0.6); expect(r.low, JSON.stringify(r)).toBeGreaterThan(-0.1); expect(r.far, JSON.stringify(r)).toBeLessThan(END + 1.4); }
});
it.each([0.42, 0.48, 0.7])('off a single ledge of %s m he goes through the air as before', async (high) => {
  const r = await goes([floor(0), box(0, high / 2, -3, 3, high / 2, 3)], { x: 0, y: high + 0.03, z: -1 }, 0.4, 0, 0); expect(r.air, JSON.stringify(r)).toBeGreaterThan(2);
});

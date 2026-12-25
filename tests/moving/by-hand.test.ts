import { expect, it } from 'vitest';
import { FREE, SCREENS, STREET, TITLE } from '../../src/moving/by-hand';
import rows from '../../src/moving/878defec.json';
import { movers, TOLD } from '../../src/moving/movers';
import { burns } from '../../src/moving/screens';
import { RUNS } from '../../src/zone/city/painters/lift-cars';

/** where one sees the ring street from when one steps out of the lift */ const LENS = [34.12, 198.71, -8.22] as const;
const points = (row: readonly number[]): number[][] => Array.from({ length: row.length / 3 }, (_, i) => [0, 1, 2].map((k) => row[i * 3 + k]! / 10));
it('no small drone comes close to whoever steps out of the lift into the ring street', () => { for (const row of rows.couriers) for (const p of points(row)) expect(Math.hypot(...p.map((v, k) => v - LENS[k]!))).toBeGreaterThan(9); });
it('what was placed by hand is in the layout', () => { expect(rows.drips.length).toBeGreaterThan(STREET.drips.length); const [x, y, z] = STREET.grates[0], [a, b, c] = rows.smokes[0]!; expect([a! / 10, b! / 10, c! / 10]).toEqual([x, y, z]); const [fx, fy, fz] = STREET.fans[0], fan = rows.fans[0]!; expect(Math.hypot(fan[0]! / 10 - fx, fan[1]! / 10 - fy, fan[2]! / 10 - fz)).toBeLessThan(.1); });
it('nothing of ours stands where the title is seen from', () => { const { min, max } = FREE[0]; for (const l of [rows.drones.flatMap((r) => [r.slice(2, 5), r.slice(-3)]), rows.smokes, rows.lamps, rows.fans, rows.washing]) for (const r of l) { const [x, y, z] = r.map((v) => v / 10); expect(x! > min.x && x! < max.x && y! > min.y && y! < max.y && z! > min.z && z! < max.z).toBe(false); } });
it('no drone passes close to the lens of the title', () => { for (const row of rows.drones) for (const p of points(row.slice(2))) expect(Math.hypot(...p.map((v, k) => v - TITLE.at[k]!))).toBeGreaterThan(12); });
it('the two screens one sees from the stair over the drop are there, and burn steadily', () => { SCREENS.forEach((r, i) => { expect(rows.screens[i]).toEqual(r); for (let t = 1000; t < 1600; t += 1) expect(burns(t, i)).toBe(1); }); });
it('no craft and no drone comes near the lift that runs', () => {
  const o = new Float32Array(TOLD), air = { wind: 1, power: 1 }; let near = 99;
  for (const m of movers(rows as unknown as Parameters<typeof movers>[0], false, null).filter((m) => ['barge', 'drone'].includes(m.name))) for (let t = 1000; t < 1900; t += .7) { m.put(t, o, air as Parameters<typeof m.put>[2]); if (o[1]! > RUNS.foot - 3 && o[1]! < RUNS.top + 3) near = Math.min(near, Math.hypot(o[0]! - RUNS.x, o[2]! - RUNS.z) - (m.name === 'barge' ? 7.4 * o[3]! : .9)); }
  expect(near).toBeGreaterThan(2.5);
});

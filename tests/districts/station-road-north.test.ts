// The street north of Station Road (D24): it goes on where the road ends, the street kit takes it, and nothing stands in the way to the stair.
import { expect, test } from 'vitest';
import { card as road } from '../../src/districts/station-road/card';
import { card } from '../../src/districts/station-road-north/card';
import { solids as climbSolids } from '../../src/districts/station-road-north/climb';
import { people } from '../../src/districts/station-road-north/people';
import { EDGES, on, PLAN, TERRACE, WALLS, Y, YARD } from '../../src/districts/station-road-north/plan';
import { shedSolids } from '../../src/districts/station-road-north/shed';
import { wallSolids } from '../../src/districts/station-road/walls';
import { field } from '../../src/districts/station-road/along';
import { faults } from '../../src/look/street/plan';
import { Shape } from '../../src/look/parts/shape';
import type { Solid } from '../../src/core/place';

test('the street kit takes the plan as it is', () => { expect(faults(PLAN)).toEqual([]); });
test('it begins where Station Road ends, and their shutters are one', () => {
  const there = road.ways!.find((w) => w.to === card.id)!, back = card.ways!.find((w) => w.to === road.id)!; expect(back.at).toEqual(there.at); expect(Math.abs(Math.cos(there.facing - back.facing) + 1)).toBeLessThan(1e-6); expect(back.wide).toBe(there.wide);
});
const over = (b: Solid, x: number, z: number, more = 0): boolean => { const yaw = b.rot ? 2 * Math.atan2(b.rot.y, b.rot.w) : 0, dx = x - b.x, dz = z - b.z; return Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) <= b.hx + more && Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) <= b.hz + more; };
const floors = [TERRACE, YARD].flatMap((f) => field(new Shape(), f.west, f.east, f.z0, f.z1, Y + .1)), walls = [...wallSolids(WALLS), ...EDGES.solids(), ...shedSolids()];
test('the raised ground lies beside the paving and not on it, and reaches the stair', () => {
  for (let a = 2; a < 58; a += .8) for (const c of [-3.4, 0, 3.1]) { const [x, , z] = on(a, c).at; if (z < -51) expect(floors.filter((b) => over(b, x, z)).length, `${a.toFixed(1)}, ${c}`).toBe(0); }
  for (const [x, z] of [[122, -60], [112, -66], [135, -70], [118, -78], [111, -95], [112, -106], [114, -114]] as const) expect(floors.some((b) => over(b, x, z)), `${x}, ${z}`).toBe(true);
});
test('whoever walks from the arch to the stair meets no wall', () => {
  const line = people.rounds![0]!.along; for (let i = 0; i + 1 < line.length; i++) for (let t = 0; t <= 1; t += .1) { const x = line[i]!.x + (line[i + 1]!.x - line[i]!.x) * t, z = line[i]!.z + (line[i + 1]!.z - line[i]!.z) * t; expect(walls.filter((b) => over(b, x, z, .35)).length, `${x.toFixed(1)}, ${z.toFixed(1)}`).toBe(0); }
});
test('beside the topmost flight an unseen edge runs on over the low wall, with no gap after the rail', () => {
  const edges = climbSolids().filter((q) => q.edge && q.y - q.hy < 332 && q.y + q.hy > 335); for (let x = 110; x <= 120; x += .1) { const z = -112 - (x - 114.2) * .14; expect(edges.some((q) => over(q, x, z, .1)), `x ${x.toFixed(1)}`).toBe(true); }
});

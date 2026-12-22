// Ground that leans, with a wall along it: the one thing the old controller could not walk (docs/research/v2-for-real/engine.md, section 7).
// Shared by the tests and by whoever wants to measure the walk again.
import type { BoxCol, TriCol } from '../../src/core/physics';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { cellOf } from '../../src/core/space';
import { M } from '../../src/metrics';
import { Bot } from '../bot';

/** `across`: how much it falls towards the wall (under 0: away from it), `along`: how much it climbs along it. Both as 0.1 for 10% */
export interface Lean { across: number; along: number; tris: boolean; /** the wall is made of blocks 1.5 m long, each up to this far (m) out of line */ rough?: number }
const Y = 200, LONG = 60, WALL = 2;
export const floorAt = (l: Lean, x: number, z: number): number => Y - l.across * x + l.along * -z;

/** a floor that leans, 60 m of it along -z, and an upright wall at x = 2 */
export async function leaning(l: Lean): Promise<Place> {
  const phys = await Physics.create(), wall: BoxCol = { x: WALL + 0.5, y: Y, z: 0, hx: 0.5, hy: 40, hz: LONG };
  const at = (x: number, z: number) => [x, floorAt(l, x, z), z];
  let tris: TriCol | undefined; const boxes: BoxCol[] = [];
  if (!l.rough) boxes.push(wall);
  else for (let z = LONG, n = 7; z > -LONG; z -= 1.5) { n = (n * 16807) % 2147483647; boxes.push({ ...wall, x: wall.x + (n / 2147483647 - 0.5) * 2 * l.rough, z: z - 0.75, hz: 0.75 }); }
  if (l.tris) {
    const verts: number[] = [], idx: number[] = [], s = 2, nx = 6, nz = LONG;
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) verts.push(...at(-8 + i * s, -LONG + k * s));
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = i * (nz + 1) + k, b = a + nz + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    tris = { verts, idx };
  } else {
    // one slab, turned so that its top is the plane
    const n = { x: l.across, y: 1, z: l.along }, d = Math.hypot(n.x, n.y, n.z), ax = { x: n.z / d, z: -n.x / d }, s = Math.hypot(ax.x, ax.z), a = Math.asin(s) / 2, k = s ? Math.sin(a) / s : 0;
    boxes.push({ x: -(n.x / d) * 0.5, y: Y - (n.y / d) * 0.5, z: -(n.z / d) * 0.5, hx: 9, hy: 0.5, hz: LONG, rot: { x: ax.x * k, y: 0, z: ax.z * k, w: Math.cos(a) } });
  }
  const place = new Place(phys);
  phys.addCell(cellOf(0, Y, 0), { boxes, tris }); phys.refreshQueries();
  return place;
}

export interface Walk { /** m/s along the wall, against what it should be */ pace: number; /** longest wait (s) without getting on */ stuck: number; /** deepest the body got into the wall, and under the floor (m) */ in: number; under: number; /** ticks off the ground */ air: number }
/** `push`: how far round towards the wall the stick is held (rad); `hard`: the stick, 0 to 1; `up`: which way along it */
export function walk(place: Place, l: Lean, push: number, hard: number, up: 1 | -1, secs = 3, /** his middle, so far (m) from the wall when he sets off */ off = 0.6): Walk {
  const z0 = up * 25, b = new Bot(place, { x: WALL - off, y: floorAt(l, WALL - off, z0) + 0.15, z: z0 });
  b.run(0.3); b.stick(Math.sin(push) * hard, -up * Math.cos(push) * hard); b.run(0.5);
  const from = b.hero.pos.z, r: Walk = { pace: 0, stuck: 0, in: 0, under: 0, air: 0 };
  let last = b.hero.pos.z, wait = 0;
  b.run(secs, () => {
    const p = b.hero.pos, on = (last - p.z) * up; last = p.z;
    wait = on < 0.15 * M.walkSpeed * M.tick * Math.cos(push) ? wait + M.tick : 0; r.stuck = Math.max(r.stuck, wait);
    r.in = Math.max(r.in, p.x + M.bodyRadius - WALL); r.under = Math.max(r.under, floorAt(l, p.x, p.z) - p.y); if (!b.hero.grounded) r.air++;
    return false;
  });
  const speed = hard < 0.45 ? M.walkSpeed : M.runSpeed * hard;
  r.pace = ((from - b.hero.pos.z) * up) / secs / (speed * Math.cos(push));
  b.remove();
  return r;
}

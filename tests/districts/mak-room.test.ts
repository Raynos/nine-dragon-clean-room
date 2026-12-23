// Mak's round room keeps the measures the fight was promised: 9 m clear, twelve doors clockwise from the west, leaves that lie flat between them.
import { expect, test } from 'vitest';
import { DOORS, GROUPS, LEAVES, ROOM, atRest, leaf, leafTurn, makSolids, room, shows, SPOTS, wedge } from '../../src/districts/new-tower/mak';
import { Shadows } from '../../src/districts/new-tower/shadows';
import { Shape } from '../../src/look/parts/shape';

const RAD = Math.PI / 180, far = (x: number, z: number): number => Math.hypot(x - ROOM.x, z - ROOM.z);
/** both ends of a leaf on the floor, when it stands so far open */
const ends = (l: (typeof LEAVES)[number], open: number): [number, number][] => { const t = leafTurn(l, open) * RAD, [x, , z] = l.hinge; return [[x, z], [x + l.side * Math.cos(t) * l.wide, z - l.side * Math.sin(t) * l.wide]]; };
const degrees = (x: number, z: number): number => (Math.atan2(ROOM.z - z, ROOM.x - x) / RAD + 360) % 360;
/** is that place in the hole of a door, seen from the room's middle? */
const inHole = (deg: number): number | undefined => DOORS.find((d) => Math.abs(((deg - d.deg + 540) % 360) - 180) < d.half - .15)?.n;

test('twelve doors clockwise from the west, 4 in the north, 7 in the east, 10 in the south; two ways of 1.6 m, ten doors of .9', () => {
  expect(DOORS.map((d) => d.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]); expect(DOORS.filter((d) => d.wide === 1.6).map((d) => d.n)).toEqual([1, 7]); expect(LEAVES).toHaveLength(14);
  const at = (n: number): readonly number[] => DOORS[n - 1]!.at; expect(at(1)[0]).toBeLessThan(ROOM.x - 4.4); expect(at(7)[0]).toBeGreaterThan(ROOM.x + 4.4); expect(at(4)[2]).toBeLessThan(ROOM.z - 4.3); expect(at(10)[2]).toBeGreaterThan(ROOM.z + 4.3);
  expect(GROUPS.flat().sort((a, b) => a - b)).toEqual(DOORS.map((d) => d.n));
});
test('nothing solid within 4.45 m of its middle, and no hole in the wall but the doors', () => {
  const walls = makSolids(), low = walls.filter((q) => q.y - q.hy < 251), inside = (q: (typeof walls)[number], x: number, z: number): boolean => { const t = 2 * Math.atan2(q.rot!.y, q.rot!.w), dx = x - q.x, dz = z - q.z; return Math.abs(dx * Math.cos(t) - dz * Math.sin(t)) < q.hx && Math.abs(dx * Math.sin(t) + dz * Math.cos(t)) < q.hz; };
  for (let a = 0; a < 360; a += .5) { const at = (r: number): [number, number] => [ROOM.x - Math.cos(a * RAD) * r, ROOM.z - Math.sin(a * RAD) * r], hits = (from: number, to: number): boolean => { for (let r = from; r < to; r += .03) if (low.some((q) => inside(q, ...at(r)))) return true; return false; };
    expect(hits(0, 4.45), `wall inside at ${a}`).toBe(false); const near = DOORS.some((d) => Math.abs(Math.abs(((a - d.deg + 540) % 360) - 180) - d.half) < .6); if (!near) expect(hits(4.4, 5), `at ${a}`).toBe(inHole(a) === undefined); }
});
test('shut, a leaf fills its hole; open, it lies flat before the bare wall, in no wall, over no hole and over no other leaf', () => {
  for (const l of LEAVES) { for (const [x, z] of ends(l, 0)) expect(Math.abs(far(x, z) - ROOM.r)).toBeLessThan(.09); const [, tip] = ends(l, 90); expect(far(...tip), `leaf of ${l.door} swings inward`).toBeLessThan(4.1); }
  const walls = makSolids().filter((q) => q.y - q.hy < 251), deep = (x: number, z: number): number => Math.max(...walls.map((q) => { const t = 2 * Math.atan2(q.rot!.y, q.rot!.w), dx = x - q.x, dz = z - q.z; return Math.min(q.hx - Math.abs(dx * Math.cos(t) - dz * Math.sin(t)), q.hz - Math.abs(dx * Math.sin(t) + dz * Math.cos(t))); }));
  const lies = LEAVES.map((l) => { const [[a, b], [c, d]] = ends(l, l.open) as [[number, number], [number, number]]; return { door: l.door, open: l.open, spots: Array.from({ length: 9 }, (_, i): [number, number] => [a + (c - a) * i / 8, b + (d - b) * i / 8]) }; }); console.log(lies.map((l) => `${l.door}: ${l.open}`).join(', '));
  for (const { door, open, spots } of lies) { expect(open).toBeGreaterThan(150); for (const [x, z] of spots.slice(1)) { expect(deep(x, z), `the open leaf of ${door} in a wall`).toBeLessThan(0); expect(far(x, z), `leaf of ${door} stands out`).toBeGreaterThan(4.35); expect(inHole(degrees(x, z)), `the open leaf of ${door} over a hole`).toBeUndefined(); } }
  const spans = lies.map(({ door, spots }) => ({ door, at: spots.map(([x, z]) => degrees(x, z)) })); for (const [i, p] of spans.entries()) for (const q of spans.slice(i + 1)) for (const a of p.at.slice(1)) for (const b of q.at.slice(1)) expect(Math.abs(((a - b + 540) % 360) - 180), `leaves of ${p.door} and ${q.door}`).toBeGreaterThan(.3);
});
test('at rest one walks through; the spots stand free; it is cheap', () => {
  expect(atRest().map((d, i) => [LEAVES[i]!.door, d]).filter(([, d]) => d).map(([n]) => n)).toEqual([1, 1, 7, 7]);
  for (const id of ['mak', 'mak-in', 'mak-out', ...DOORS.map((d) => `mak-door-${d.n}`)]) { const { at } = SPOTS[id]!; expect(Math.abs(far(at.x, at.z) - ROOM.r), id).toBeGreaterThan(.5); }
  const s = new Shape(); room(s); const all = s.triangles + LEAVES.reduce((n, l) => n + leaf(l.wide, l.side).triangles, 0); console.log('the room', all, 'triangles'); expect(all).toBeLessThan(20000);
});
test('a wedge lies flat in its sill, no higher than a hand is wide', () => {
  const g = wedge().build(); g.computeBoundingBox(); const { min, max } = g.boundingBox!; expect([min.y, max.y < .09, max.x - min.x < .13, max.z < .25]).toEqual([0, true, true, true]);
});
test('the fight can put somebody behind any one door, take him away, and give the quiet room back', () => {
  const s = new Shadows(), of = (name: string) => s.group.children.filter((m) => m.name.startsWith(name)); expect(of('lit pane').map((m) => m.name)).toEqual(DOORS.map((d) => `lit pane of door ${d.n}`));
  const waits = (): boolean => of('who').every((m) => m.visible), lit = (): string[] => s.panes().filter(([, on]) => on > .99).map(([door]) => `${door}`);
  try { expect([waits(), lit()]).toEqual([true, []]); shows(9); for (let i = 0; i < 30; i++) s.see(1 / 60, null); expect([waits(), lit()]).toEqual([false, ['9']]); shows(null); for (let i = 0; i < 30; i++) s.see(1 / 60, null); expect([waits(), lit()]).toEqual([false, []]); } finally { shows(); }
  s.see(1 / 60, null); expect([waits(), lit()]).toEqual([true, []]);
});

// The border of the open districts (src/zone/city/edge.ts): what is closed, and who is set back.
import { expect, test } from 'vitest';
import { spread, type Card } from '../../src/zone/city/district';
import { columns } from '../../src/zone/city/bake';
import { Edge, closed, gateSolid, shuts } from '../../src/zone/city/edge';
import { boardOf } from '../../src/zone/city/gates';

const box = (x: number) => ({ min: { x, y: 0, z: 0 }, max: { x: x + 20, y: 20, z: 20 } });
const way = (to: string) => ({ at: { x: 20, y: 0, z: 10 }, facing: Math.PI / 2, wide: 6, high: 4, to });
const card = (id: string, x: number, more: Partial<Card> = {}): Card => ({ id, number: x, name: id, box: box(x), spots: {}, ...more });
const him = (x: number, grounded = true) => ({ pos: { x, y: 0, z: 10 }, facing: 0, grounded, dead: false });

test('a way is closed only into a district that a mission has shut for him, never into what is not dressed yet', () => {
  const a = card('a', 0, { open: true, ways: [way('b')] }), after = { mission: 'm9', card: {} };
  expect(closed([a], () => false)).toHaveLength(0); expect(closed([a, card('b', 20)], () => false)).toHaveLength(0); expect(closed([a, card('b', 20, { open: true, after })], () => false)).toHaveLength(0);
  expect(closed([a, card('b', 20, { after })], () => false)).toHaveLength(1); expect(closed([card('a', 0, { ways: [way('b')] }), card('b', 20, { after })], () => false)).toHaveLength(0);
});
test('outside he is set back to where he last stood, later from the air than from the ground', () => {
  for (const [grounded, s] of [[true, 1], [false, 3]] as const) {
    const e = new Edge([card('a', 0, { open: true })]); expect(e.tick(him(15), 0.1)).toBeNull();
    let t = 0, back = null; while (!back && t < 10) { t += 0.1; back = e.tick(him(30, grounded), 0.1); }
    expect(back?.at.x).toBe(15); expect(t).toBeCloseTo(s, 0);
  }
});
test('the floor above an open hall is not open with it', () => {
  const e = new Edge([card('a', 0, { open: true })]); expect(e.inside({ x: 10, y: 20.4, z: 10 })).toBe(true); expect(e.inside({ x: 10, y: 21, z: 10 })).toBe(false); expect(e.inside({ x: 22, y: 5, z: 10 })).toBe(true);
});
test('whoever was never inside is set to the nearest open spot', () => {
  const e = new Edge([card('a', 0, { open: true })], () => ({ at: { x: 10, y: 0, z: 10 }, facing: 0 })); let back = null; for (let i = 0; i < 20 && !back; i++) back = e.tick(him(500), 0.1);
  expect(back?.at.x).toBe(10);
});
test('a stall shuts the floor it stands on, a paving stone does not, and a roof does not either', () => {
  const on = (b: Parameters<typeof shuts>[0], y: number, x = 0): boolean => { const { min, max } = shuts(b); return y >= min.y && y <= max.y && x >= min.x && x <= max.x; }, box = { tone: 'wall' as const, x: 0, z: 0, hx: 2, hz: 0.5 };
  expect(on({ ...box, y: 0.5, hy: 0.5 }, 0)).toBe(true); expect(on({ ...box, y: 0.02, hy: 0.02 }, 0)).toBe(false); expect(on({ ...box, y: 3, hy: 0.1 }, 0)).toBe(false);
  // (turned by a quarter it is as wide as it was deep)
  const turned = { ...box, y: 0.5, hy: 0.5, rot: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } }; expect(on(turned, 0, 1.5)).toBe(false); expect(on(turned, 0, 0.7)).toBe(true);
});
// (Temple Street's wall of stone doors, 52 m long: two of three grave robbers had no floor within 4 m on their map, and were gone before he saw them)
test('what stands askew shuts the floor under it, and not the whole box round it', () => {
  const a = -31.34 * Math.PI / 180, wall = { tone: 'wall' as const, x: 0, y: 9, z: 0, hx: 0.74, hy: 9, hz: 26, rot: { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) } }, { min, max, on } = shuts(wall);
  const at = (u: number, v: number) => [u * Math.cos(a) + v * Math.sin(a), -u * Math.sin(a) + v * Math.cos(a)] as const, shut = (u: number, v: number): boolean => { const [x, z] = at(u, v); return x >= min.x && x <= max.x && z >= min.z && z <= max.z && on!(x, 0, z); };
  for (const v of [-25, 0, 25]) { expect(shut(0, v)).toBe(true); expect(shut(0.95, v)).toBe(true); expect(shut(1.3, v)).toBe(false); expect(shut(-8, v)).toBe(false); } expect(shuts({ ...wall, rot: undefined }).on).toBeUndefined();
});
test('a ramp shuts the floor under it while a man is taller than the room there, and never the one on it', () => {
  const a = 30 * Math.PI / 180, ramp = { tone: 'floor' as const, x: 0, y: 3, z: 0, hx: 6, hy: .1, hz: 1, rot: { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) } }, { min, max, on } = shuts(ramp), top = (x: number): number => 3 + x * Math.tan(a) + .1 / Math.cos(a);
  const shut = (x: number, y: number, z = 0): boolean => y >= min.y && y <= max.y && z >= min.z && z <= max.z && on!(x, y, z);
  for (const x of [-4.8, -2, 0, 2, 4.8]) { expect(shut(x, top(x))).toBe(false); expect(shut(x, top(x) - 1)).toBe(true); expect(shut(x, top(x) - 1, 1.2)).toBe(true); expect(shut(x, top(x) - 1, 1.4)).toBe(false); expect(shut(x, top(x) - 2.5)).toBe(false); }
});
test('a wall given by its corners shuts what it stands on, and not the upright box round it', () => {
  const c = Math.SQRT1_2, hull = [-8, 8].flatMap((u) => [-1, 1].flatMap((v) => [-3, 3].flatMap((y) => [(u - v) * c, y, (u + v) * c]))), { min, max, on } = shuts({ tone: 'wall', x: 0, y: 3, z: 0, hx: 9 * c, hy: 3, hz: 9 * c, hull });
  const shut = (x: number, z: number, y = 0): boolean => y >= min.y && y <= max.y && x >= min.x && x <= max.x && z >= min.z && z <= max.z && on!(x, y, z);
  expect(shut(0, 0)).toBe(true); expect(shut(5, 5)).toBe(true); expect(shut(1.7 * c, -1.7 * c)).toBe(false); expect(shut(1.2 * c, -1.2 * c)).toBe(true); expect(shut(5, -5)).toBe(false); expect(shut(0, 0, 6.2)).toBe(false); expect(shut(0, 0, -1.8)).toBe(false);
});
test('a long wall counts as it stands, turned by a quarter', () => {
  const { hx, hz } = spread({ x: 0, y: 0, z: 0, hx: 4.5, hy: 1, hz: 0.2, yaw: Math.PI / 2 }); expect(hx).toBeCloseTo(0.2); expect(hz).toBeCloseTo(4.5);
});
test('a gate that a mission opens is its district\'s own until then', () => {
  const all = [card('a', 0, { open: true, ways: [{ ...way('b'), until: 'm18' }] })]; expect(closed(all, () => false)).toHaveLength(0); expect(closed(all, () => true)).toHaveLength(0);
});
test('nothing is a border while no district is open', () => { const e = new Edge([card('a', 0)]); for (let i = 0; i < 100; i++) expect(e.tick(him(500), 0.1)).toBeNull(); });
test('the cells to bake are those a box touches, and two boxes in one column make it taller', () => {
  const square = { min: { x: -30, y: 226, z: 82 }, max: { x: 32, y: 251, z: 146 } }, deep = { min: { x: 1, y: 70, z: 70 }, max: { x: 9, y: 80, z: 80 } };
  expect(columns([square, deep]).sort((a, b) => a.i - b.i || a.k - b.k)).toEqual([{ i: 3, k: 5, lo: 3, hi: 3 }, { i: 3, k: 6, lo: 3, hi: 3 }, { i: 4, k: 5, lo: 1, hi: 3 }, { i: 4, k: 6, lo: 3, hi: 3 }]);
});
test('a gate has an unseen wall above it only where the card asks for one', () => { const g = { ...way('b'), high: 4 }, top = (o: object): number => { const s = gateSolid({ ...g, ...o }); return s.y + s.hy - g.at.y; }; expect(top({})).toBeCloseTo(4); expect(top({ over: 3 })).toBeCloseTo(7); });
test('who falls below all that is open is fetched before he lands', () => {
  const e = new Edge([card('a', 0, { open: true })]), box = card('a', 0).box, x = box.min.x, z = box.min.z; e.tick({ pos: { x, y: box.min.y, z }, facing: 0, grounded: true, dead: false }, 0.1);
  let y = box.min.y, v = 0, t = 0; for (; t < 5; t += 1 / 60) { v += 20 / 60; y -= v / 60; if (e.tick({ pos: { x: x - 5, y, z }, facing: 0, grounded: false, dead: false }, 1 / 60)) break; }
  expect(t).toBeLessThan(0.8); expect(box.min.y - y).toBeLessThan(8);
});
test('the board on a shutter says why the way is shut, and no other board is hung without a reason', () => {
  expect(boardOf({ wide: 6 })).toEqual({ id: 'no-way', wide: 2.4, tall: 0.62 }); expect(boardOf({ wide: 6, why: 'collapse' }).id).toBe('closed-collapse');
  for (const wide of [2, 3.2, 8]) { const b = boardOf({ wide, why: 'collapse' }); expect(b.wide).toBeLessThan(wide - 0.5); expect(b.tall).toBeLessThanOrEqual(0.8 + 1e-9); }
});

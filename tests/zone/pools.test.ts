// Pools under lamps that stand still, in the plain city's walls (src/zone/city/pools.ts).
import { expect, it } from 'vitest';
import { boxOf, fieldOf, nearest, throws } from '../../src/zone/city/pools';

type V3 = [number, number, number];
const LAMP = { at: [3.3, 4.6, 2.9] as V3, reach: 5.5, power: 11, colour: [1, .6, .27] as V3 };
/** as the graphics chip reads it: between the eight places round it */
const read = ({ low, n, arrows }: ReturnType<typeof fieldOf>, p: V3): number[] => { const g = p.map((v, a) => v - low[a]!), i = g.map(Math.floor), out = [0, 0, 0]; for (let k = 0; k < 8; k++) { const b = [k & 1, (k >> 1) & 1, k >> 2], w = b.reduce((m, q, a) => m * (q ? g[a]! - i[a]! : 1 - g[a]! + i[a]!), 1), o = (((i[2]! + b[2]!) * n[1] + i[1]! + b[1]!) * n[0] + i[0]! + b[0]!) * 4; if (w) for (let a = 0; a < 3; a++) out[a]! += w * (arrows[o + a] ?? 0); } return out; };

it('throws on a floor under a lamp what the lamp itself would', () => {
  const field = fieldOf({ lamps: [LAMP] }), off: number[] = []; let most = 0;
  for (let x = -1.5; x < 8; x += .37) for (let z = -2; z < 8; z += .37) { const p: V3 = [x, 2.3, z], want = throws(LAMP, p)[1] * LAMP.power; off.push(Math.abs(read(field, p)[1]! - want)); most = Math.max(most, want); }
  expect(most).toBeGreaterThan(1); expect(Math.max(...off)).toBeLessThan(most * .12); expect(field.colour).toEqual([1, .6, .27].map((v) => expect.closeTo(v)));
});
it('throws nothing up, and nothing past its reach', () => { expect(throws(LAMP, [3.3, 5.7, 2.9])).toEqual([0, 0, 0].map((v) => expect.closeTo(v))); expect(throws(LAMP, [3.3, -1, 2.9])).toEqual([0, 0, 0]); });
it('is cut off by the box a place names, and has several lamps in one field', () => {
  const box = { min: { x: 0, y: 0, z: 0 }, max: { x: 6, y: 5, z: 6 } }; expect(fieldOf({ lamps: [LAMP], box }).n).toEqual([7, 6, 7]); expect(boxOf({ lamps: [LAMP, { ...LAMP, at: [10, 4.6, 2.9] }] }).max.x).toBeCloseTo(15.5);
  const p: V3 = [3, 2, 3], one = read(fieldOf({ lamps: [LAMP] }), p)[1]!, two = read(fieldOf({ lamps: [LAMP, LAMP] }), p)[1]!; expect(two).toBeCloseTo(one * 2, 4);
});
it('has two places at a time, and the last one gone when another takes its place, so that none pops', () => {
  expect(nearest([5])).toEqual([{ place: 0, on: 1 }]); const at = [0, 40, 80, 120]; let was = new Map<number, number>(), jump = 0;
  for (let x = 0; x < 120; x += .1) { const now = new Map(nearest(at.map((a) => Math.abs(a - x))).map((q) => [q.place, q.on])); expect(now.size).toBe(2); if (x) for (const l of new Set([...was.keys(), ...now.keys()])) jump = Math.max(jump, Math.abs((now.get(l) ?? 0) - (was.get(l) ?? 0))); was = now; }
  expect(jump).toBeLessThan(.05);
});

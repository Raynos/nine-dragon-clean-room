// The supper basket of the stairs over Coffin Row: it waits for him at the hoist, sets off as he does, and is at the foot only after the race's time.
import { expect, it } from 'vitest';
import { Basket, HANGS, TAKES } from '../../src/districts/coffin-stair/basket';
import { HOIST, legs, LOW, on, people, TOP } from '../../src/districts/coffin-stair/homes';
import { zone } from '../../src/districts/coffin-stair/zone';

const DT = 1 / 30, vec = ([x, y, z]: readonly [number, number, number]) => ({ x, y, z }), by = vec(on(TOP, HOIST.a, 1.9)), foot = vec(on(LOW, HOIST.a, 1.3)), far = { x: 0, y: 0, z: 0 };
const runs = (b: Basket, him: { x: number; y: number; z: number }, secs: number): void => { for (let t = 0; t < secs; t += DT) b.tick(DT, him); };
it('stands at the top as long as he is at the hoist, and goes down when he goes', () => {
  const b = new Basket(); runs(b, by, 60); expect(b.y).toBe(HANGS.top); expect(b.goes).toBe(0);
  runs(b, foot, TAKES - 1); expect(b.y).toBeGreaterThan(HANGS.low); expect(b.goes).toBe(-1); runs(b, foot, 1.5); expect(b.y).toBe(HANGS.low);
});
it('comes up to him who waits for it, and goes up and down by itself when nobody is near', () => {
  const b = new Basket(); runs(b, by, 1); runs(b, foot, 20); runs(b, by, 25); expect(b.y).toBe(HANGS.top);
  const c = new Basket(), seen = new Set<number>(); for (let t = 0; t < 200; t += DT) { c.tick(DT, far); seen.add(c.goes); } expect([...seen].sort()).toEqual([-1, 0, 1]);
});
it('gives him about as long as the basket takes', () => {
  const run = zone.jobs[0]!.work!; if (run.kind !== 'run') throw new Error('it is a run'); expect(run.secs).toBeGreaterThan(TAKES); expect(run.secs).toBeLessThan(TAKES + 6);
});
it('has room at the crank and at the foot, and nobody stands in a leg of the hoist', () => {
  for (const p of people.stands) { for (const l of legs()) if (Math.abs(p.at.y - TOP) < 1) expect(Math.hypot(p.at.x - l.x, p.at.z - l.z), p.id).toBeGreaterThan(1.1); for (const q of [by, foot]) if (Math.abs(p.at.y - q.y) < 1) expect(Math.hypot(p.at.x - q.x, p.at.z - q.z), p.id).toBeGreaterThan(.85); }
});

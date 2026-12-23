// The red door in the city: where mission 3 thinks it hangs is where the terrace's plan hangs it, and Kang holds it there as he held it on the old stair.
import { expect, it } from 'vitest';
import { TERRACE_PLAN } from '../../src/districts/red-door/shapes';
import { turnOf } from '../../src/look/street/plan';
import { RULES } from '../../src/one/m3/kang';
import { Doorway } from '../../src/one/m3/where';
import { fights, RED, stands, WAYS } from './kang-stair';

it('there and back is the same point', () => {
  const d = new Doorway({ x: 5, y: 2, z: -3 }, 0.8), p = d.from(d.to(1, 2, 3)); expect([p.x, p.y, p.z].map((v) => +v.toFixed(6))).toEqual([1, 2, 3]);
  const o = d.dir(0, 1); expect(Math.atan2(o.x, o.z)).toBeCloseTo(0.8, 6);
});
it('it hangs where the plan of the terrace has it', () => {
  const f = TERRACE_PLAN.fronts.find((q) => q.doors.some((x) => x.id === 'red door'))!, d = f.doors.find((x) => x.id === 'red door')!, t = turnOf(f) * Math.PI / 180;
  expect(RED.at.x).toBeCloseTo(f.left[0] + Math.cos(t) * d.at, 2); expect(RED.at.y).toBeCloseTo(d.y, 2); expect(RED.at.z).toBeCloseTo(f.left[1] - Math.sin(t) * d.at, 2); expect(RED.out).toBeCloseTo(t, 3);
});
it('who stands still and blocks has him over the sill there too', async () => {
  const r = await fights(stands(0.35), { door: RED }); console.log('RED', r.is, r.t.toFixed(1), 'hurts', r.hurts, 'far', r.low.toFixed(1)); expect(r.is).toBe('done'); expect(r.heel).toBe(RULES.inches); expect(r.t).toBeGreaterThan(30); expect(r.t).toBeLessThan(95); expect(r.low, 'as far as the terrace is wide').toBeLessThan(9);
}, 60_000);
it.each(Object.keys(WAYS))('%s: he does not move there either', async (way) => {
  const r = await fights(WAYS[way], { cap: 62, door: RED }); console.log('RED WAY', way, r.is, r.t.toFixed(1), 'heel', r.heel, 'hurts', r.hurts, 'far', r.low.toFixed(1), 'least', r.least.toFixed(2));
  expect(r.is).not.toBe('done'); expect(r.least, 'he is past him').toBeGreaterThan(0.2); expect(r.hurts).toBeGreaterThan(2);
}, 60_000);

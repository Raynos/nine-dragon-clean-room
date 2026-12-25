import { expect, it } from 'vitest';
import { sortDrawn, kindAt } from '../../src/page/kinds';
import { car, Form, RUNS, rides, SHAFTS, shaftAt } from '../../src/zone/city/painters/lift-cars';

const hung = Object.values(SHAFTS), made = (no: number, fine: boolean): Form => { const f = new Form((x, y, z) => [x, y, z], (x, y, z) => [x, y, z]); car(f, hung.find((h) => h.no === no)!, fine); return f; };
it('a lift car is under 1,500 triangles near by and much plainer from afar', () => { expect(hung.length).toBe(7); for (const { no } of hung) { expect(made(no, true).many / 3).toBeLessThan(1500); expect(made(no, false).many).toBeLessThan(made(no, true).many / 2); } });
it('every face looks the way its light says', () => { const f = made(121801, true); for (let i = 0; i < f.many; i += 3) { const p = [0, 1, 2].map((k) => f.place.slice((i + k) * 3, (i + k) * 3 + 3)), u = [0, 1, 2].map((k) => p[1]![k]! - p[0]![k]!), v = [0, 1, 2].map((k) => p[2]![k]! - p[0]![k]!), n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]; expect(n.reduce((s, q, k) => s + q * f.out[i * 3 + k]!, 0)).toBeGreaterThan(0); } });
it('it keeps to the box one bumps into, but for its rails and its cable', () => { const f = made(121801, true); for (let i = 0; i < f.many; i++) { const [x, , z] = f.place.slice(i * 3, i * 3 + 3); expect(Math.abs(x!)).toBeLessThan(.96); expect(Math.abs(z!)).toBeLessThan(1.4); } });
it('the bare box of light is sorted as one, and no other light is', () => { const row = (l: number, h: number, w: number): number[] => [3, 136, -27, l, h, w, 84, 172, 13, 1], s = sortDrawn({ rows: [row(1.9, 3, 1.9), row(.5, .75, .5), row(2, .06, .1)], bars: [] } as unknown as Parameters<typeof sortDrawn>[0]); expect([0, 1, 2].map((i) => kindAt(s, i))).toEqual(['lift car', 'lantern', 'light strip']); });
it('is found by the place it hangs at, whatever number it has in the file', () => { expect(shaftAt(3.51, 136.4, -27.6)).toBe(SHAFTS['4,136,-28']); expect(shaftAt(3.51, 136.4, -27.6).no).toBe(121801); });
it('the one that runs goes from street to street without a jolt, and does not stand long', () => {
  let stood = 0, low = 99, high = -1; const long = RUNS.high - RUNS.low; for (let t = 0; t < 300; t += .05) { const a = rides(t), b = rides(t + .05), c = rides(t + .1); expect(Math.abs(b - a)).toBeLessThan(.0755); expect(Math.abs(c - 2 * b + a)).toBeLessThan(.004); low = Math.min(low, a); high = Math.max(high, a); stood = Math.abs(b - a) < 1e-6 ? stood + .05 : 0; expect(stood).toBeLessThan(3); }
  expect(low).toBeCloseTo(0, 2); expect(high).toBeCloseTo(long, 2);
});

// The spiral of Hum Street (src/districts/ring-foot): its stairs meet its floors, nothing stands in a way or in the air, and what it draws stays small.
import { describe, expect, test } from 'vitest';
import type { Solid } from '../../src/core/place';
import { shaftSolids } from '../../src/districts/ring-foot/shaft';
import { shapes, solids } from '../../src/districts/ring-foot/shapes';
import { BAYS, DECKS, FLIGHTS, on, type Deck } from '../../src/districts/ring-foot/where';

type P = readonly [number, number, number];
const ALL = solids(), FLOORS = shaftSolids().filter((s) => s.tone === 'floor'), WALLS = ALL.filter((s) => s.tone === 'wall');
/** a point in a solid's own metres */
const inner = (b: Solid, [x, y, z]: P): P => { const q = b.rot ?? { x: 0, y: 0, z: 0, w: 1 }, v = [x - b.x, y - b.y, z - b.z] as const, u = [-q.x, -q.y, -q.z] as const, t = [2 * (u[1] * v[2] - u[2] * v[1]), 2 * (u[2] * v[0] - u[0] * v[2]), 2 * (u[0] * v[1] - u[1] * v[0])] as const; return [v[0] + q.w * t[0] + u[1] * t[2] - u[2] * t[1], v[1] + q.w * t[1] + u[2] * t[0] - u[0] * t[2], v[2] + q.w * t[2] + u[0] * t[1] - u[1] * t[0]]; };
const within = (b: Solid, p: P, more = 0): boolean => { const [x, y, z] = inner(b, p); return Math.abs(x) <= b.hx + more && Math.abs(y) <= b.hy + more && Math.abs(z) <= b.hz + more; };
/** is there a floor under this point, a hand up or down? */
const borne = ([x, y, z]: P): boolean => FLOORS.some((b) => [-.02, -.1, -.2, .06].some((d) => within(b, [x, y + d, z]))) || (Math.hypot(x, z) > 16.3 && BAYS.some((bay) => Math.abs(on(bay, 0, 0, 0)[1] - y) < .12));
const mid = (d: Deck, x: number, z: number): P => on(d.bay, x, d.y, z);
describe('the stairs across the hollow', () => {
  test.each(FLIGHTS)('$id: borne from end to end, 1.6 m free, room for a head', ({ from: a, to: b }) => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / long, uz = (b[2] - a[2]) / long; for (let s = -.5; s <= long + .5; s += .25) { const t = Math.max(0, Math.min(1, s / long)), y = a[1] + (b[1] - a[1]) * t; for (const o of [-.8, 0, .8]) { const p: P = [a[0] + ux * s + uz * o, y, a[2] + uz * s - ux * o]; expect(borne(p), `no floor at ${s.toFixed(2)}, ${o}`).toBe(true); for (const up of [.6, 1.2, 1.9]) { const hit = ALL.find((w) => within(w, [p[0], p[1] + up, p[2]])); expect(hit, `in his way at ${s.toFixed(2)}, ${o}, ${up}: ${JSON.stringify(hit)}`).toBeUndefined(); } } }
  });
  test('every gate leads on: its floor meets the street and a stair or a floor', () => { for (const d of DECKS.filter((q) => q.id === `gate${q.bay}`)) for (let z = 3.6; z < 6.7; z += .2) { const p = mid(d, -2.17, z); expect(borne(p) || z < 4.4, `${d.id} ${z.toFixed(1)}`).toBe(true); expect(WALLS.find((w) => within(w, [p[0], p[1] + .8, p[2]], .25)), `${d.id} ${z.toFixed(1)}`).toBeUndefined(); } });
});
test('what it draws', () => { const { look, lamps } = shapes({ phone: false }); let n = 0; for (const s of Object.values(look.shapes)) n += s.triangles; const small = Object.values(shapes({ phone: true }).look.shapes).reduce((k, s) => k + s.triangles, 0); console.log(n, small, lamps.length); expect(n).toBeLessThan(700_000); expect(lamps.length).toBeLessThan(260); });

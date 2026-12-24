// Two stairs of old stone down the dam's face to the lake, one near each end, with a landing a hand over the water and an iron lantern: whoever fell in walks out of it (his swimming makes for them, src/page/city-file.ts).
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { painted, plain } from '../../look/things/make';
import { Y } from '../north-road/road';
import { LAKE, STAIRS, STEPS } from './where';

const STONE: Paint = { scan: 'paving-granite', tint: [.6, .62, .56], wet: .9, grime: .9 }, IRON = painted([.06, .07, .07], { wet: .7, grime: .8 }), LIT = plain([1, .66, .32], { glow: .11 });
const { gap, wide, stones, tread, foot, over } = STEPS, RISE = (Y - LAKE - over) / (stones + 1), WALL = .3;
/** its stones from above to below: m from the upper end, how far, how high its top is, and how near to the road it begins */
const parts = [{ u0: 0, u1: gap, top: Y, near: -.02 }, ...Array.from({ length: stones }, (_, i) => ({ u0: gap + i * tread, u1: gap + (i + 1) * tread, top: Y - RISE * (i + 1), near: WALL })), { u0: gap + stones * tread, u1: gap + stones * tread + foot, top: LAKE + over, near: WALL }];
export function lakeStairs(b: Block): void {
  const s = b.walls; for (const { x, z, turn, down, LENGTH } of STAIRS) s.at([x, 0, z], turn, () => {
    const at = (u: number): number => down * (u - LENGTH / 2);
    for (const q of parts) { const [a, c] = [at(q.u0), at(q.u1)].sort((m, n) => m - n) as [number, number]; s.box([a - .01, LAKE - .8, q.near], [c + .01, q.top, wide], STONE, { bevel: .02, skip: 'y' }); }
    // a pier on each side of the opening above; below, a ring to tie a boat to and a lantern
    for (const u of [-.2, gap + .2]) { const p = at(u); s.box([p - .24, Y - .6, -.12], [p + .24, Y + 1.24, .46], STONE, { bevel: .03, skip: 'y' }); }
    const p = at(LENGTH - .3), top = LAKE + over; s.tube([[p, top, .5], [p, top + 1.9, .5], [p, top + 2.1, .8]], .035, IRON, 7); s.box([p - .11, top + 1.72, .7], [p + .11, top + 2.02, .92], LIT, { bevel: .03 }); s.box([p - .14, top + 2.02, .67], [p + .14, top + 2.07, .95], IRON); s.lamp({ at: [p, top + 1.7, 1.05], colour: [1, .74, .44], power: 22, reach: 9, kind: 'lamp' });
    s.tube(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * Math.PI * 2; return [at(LENGTH - 1.3) + Math.cos(a) * .12, top - .2 + Math.sin(a) * .12, wide + .03] as const; }), .018, IRON, 6);
  });
}
export const lakeSolids = (): Solid[] => STAIRS.flatMap(({ turn, on }) => { const t = turn * Math.PI / 360, rot = { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) }; return [
  ...parts.map((q): Solid => { const [x, z] = on((q.u0 + q.u1) / 2, (q.near + wide) / 2), y0 = LAKE - .8; return { tone: 'floor', x, y: (y0 + q.top) / 2, z, hx: (q.u1 - q.u0) / 2 + .01, hy: (q.top - y0) / 2, hz: (wide - q.near) / 2, rot }; }),
  ...[-.2, gap + .2].map((u): Solid => { const [x, z] = on(u, .17); return { tone: 'wall', x, y: Y + .4, z, hx: .24, hy: .84, hz: .29, rot }; }),
]; });

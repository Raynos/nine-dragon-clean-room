// The houses that stand in the water: the city's walls get windows down to it, two storeys of them, balconies with somebody on them, washing from wall to wall, and a street's upper floors above.
import { hash2 } from '../../core/rng';
import { homeBalcony } from '../../look/doors/hanging';
import type { Block } from '../../look/kit/block';
import type { Paint, V3 } from '../../look/parts/shape';
import { facade } from '../../look/street/dress';
import { BALCONIES, HOUSES, WASHING, WATER } from './where';

type Two = readonly [number, number];
type RGB = readonly [number, number, number];
/** where the street's floors begin, over the two that are made here */ const UPPER = 69.9;
const COATS: readonly Paint[] = [{ scan: 'plaster-mossy', tint: [.72, .7, .56], grime: .9, wet: .3 }, { scan: 'plaster-teal', tint: [.6, .72, .66], grime: .9, wet: .3 }, { scan: 'plaster-pink', tint: [.72, .55, .46], grime: .9, wet: .3 }, { scan: 'concrete-stained', tint: [.62, .6, .55], grime: .9, wet: .4 }];
const SLIME: Paint = { scan: 'concrete-stained', tint: [.2, .28, .18], grime: 1, wet: .95 }, SILL: Paint = { scan: 'concrete-stained', tint: [.6, .57, .5], grime: .8, wet: .4 }, IRON: Paint = { scan: 'metal-flaking', tint: [.34, .33, .32], grime: .8, wet: .5 }, CANE: Paint = { scan: 'plain', tint: [.4, .27, .12], wet: .2 };
const FRAMES: readonly RGB[] = [[.5, .28, .16], [.2, .42, .38], [.55, .5, .4], [.42, .1, .07]], ROOMS: readonly RGB[] = [[1, .62, .26], [1, .5, .18], [1, .74, .42], [.5, .95, .8], [1, .42, .36]];
interface Side { left: Two; right: Two; turn: number; long: number; seed: number }
/** each wall that is seen from the water, from its left to its right end as one stands before it */
const SIDES: readonly Side[] = HOUSES.flatMap(([cx, cz, hx, hz, deg, , sides], k) => [...sides].map((side, i): Side => {
  const a = deg * Math.PI / 180, out = .06, on = (u: number, v: number): Two => [cx + u * Math.cos(a) + v * Math.sin(a), cz - u * Math.sin(a) + v * Math.cos(a)], X = hx + out, Z = hz + out;
  const [left, right] = side === 's' ? [on(-hx, Z), on(hx, Z)] : side === 'n' ? [on(hx, -Z), on(-hx, -Z)] : side === 'e' ? [on(X, hz), on(X, -hz)] : [on(-X, -hz), on(-X, hz)];
  return { left, right, turn: Math.atan2(-(right[1] - left[1]), right[0] - left[0]) * 180 / Math.PI, long: Math.hypot(right[0] - left[0], right[1] - left[1]), seed: k * 10 + i };
}));
interface Window { side: Side; x: number; y: number; w: number; h: number; lit: number; colour: RGB }
const WINDOWS: readonly Window[] = SIDES.flatMap((side) => { const n = Math.max(1, Math.round(side.long / 2.15)), w = side.long / n; return [0, 1].flatMap((row) => Array.from({ length: n }, (_, i): Window => {
  const q = hash2(side.seed * 7 + row, i), wide = .85 + hash2(side.seed, i + row * 20) * .4; return { side, x: (i + .5) * w - wide / 2 + (hash2(i, side.seed) - .5) * .3, y: row ? 67.5 : 65, w: wide, h: row ? 1.45 : 1.15, lit: q < (row ? .5 : .62) ? 1.25 : 0, colour: ROOMS[Math.floor(hash2(i + row * 9, side.seed + 3) * ROOMS.length)]! };
})); });
/** what the lit windows are for the water: lamps at the wall */
export const lampsOfWindows = (): { at: V3; colour: RGB; power: number }[] => WINDOWS.filter((q) => q.lit).map(({ side: { left, right, long }, x, y, w, h, colour }) => { const t = (x + w / 2) / long, nx = -(right[1] - left[1]) / long, nz = (right[0] - left[0]) / long; return { at: [left[0] + (right[0] - left[0]) * t + nx * .15, y + h * .5, left[1] + (right[1] - left[1]) * t + nz * .15], colour, power: y < 66 ? 9 : 6 }; });

export function walls(b: Block): void {
  const s = b.walls;
  for (const [k, { left, right, turn, long, seed }] of SIDES.entries()) {
    const coat = COATS[Math.floor(seed / 10) % COATS.length]!; s.at([left[0], 0, left[1]], turn, () => {
      s.box([0, WATER - .4, -.04], [long, WATER + .55, .03], SLIME, { skip: 'yz' }); s.box([0, WATER + .55, -.04], [long, UPPER, 0], coat, { skip: 'yYz' }); s.box([-.02, 66.9, 0], [long + .02, 67.05, .12], SILL, { bevel: .02, skip: 'z' });
      const x = seed % 2 ? .2 : long - .2; s.tube([[x, WATER - .1, .09], [x, UPPER, .09]], .055, IRON, 7); if (hash2(seed, 4) < .7) s.tube([[x + (seed % 2 ? .16 : -.16), 66, .07], [x + (seed % 2 ? .16 : -.16), UPPER, .07]], .03, IRON, 5);
    });
    facade(b, { left, right, from: UPPER, top: HOUSES[Math.floor(seed / 10)]![5] - .1, seed: 40 + k, reach: .9, bare: true });
  }
  for (const [k, { side, x, y, w, h, lit, colour }] of WINDOWS.entries()) s.at([side.left[0], 0, side.left[1]], side.turn, () => {
    const frame: Paint = { scan: 'wood-dark', tint: FRAMES[side.seed % FRAMES.length]!, grime: .6, wet: .4 }, bar = (x0: number, x1: number, y0: number, y1: number, d = .07): void => { s.box([x0, y0, 0], [x1, y1, d], frame, { skip: 'z' }); };
    s.pane({ at: [x, y, .015], wide: w, tall: h, room: k % 8, lit, colour }); bar(x - .07, x, y - .02, y + h + .07); bar(x + w, x + w + .07, y - .02, y + h + .07); bar(x - .07, x + w + .07, y + h, y + h + .08); bar(x + w / 2 - .02, x + w / 2 + .02, y, y + h, .04); bar(x, x + w, y + h * .66, y + h * .66 + .035, .04); s.box([x - .12, y - .1, 0], [x + w + .12, y, .2], SILL, { bevel: .015, skip: 'z' });
    // shutters stand open beside the lit ones; pots on some sills
    if (lit && hash2(k, 5) < .55) for (const e of [-1, 1]) { const at = e < 0 ? x - .09 - w * .45 : x + w + .09; s.box([at, y, .02], [at + w * .45, y + h, .055], frame, { skip: 'z' }); for (let i = 1; i < 6; i++) s.box([at + .04, y + h * i / 6 - .02, .055], [at + w * .45 - .04, y + h * i / 6 + .015, .07], frame, { skip: 'z' }); }
    if (hash2(k, 8) < .3) b.at([x + w * .3, y, .1], 0, () => { b.draw('pot', [0, 0, 0], 0, { seed: k * 4 + 1, high: .35 }); });
  });
  for (const [k, [x, y, z, face, wide]] of BALCONIES.entries()) b.at([x, y, z], face, () => { homeBalcony(s, { seed: 7 + k, wide, out: 1, low: true }); if (k === 0) { // a rod with its line down to the water
    s.tube([[.35, 1, .8], [.3, 1.75, 2.3]], .014, CANE, 5); s.tube([[.3, 1.75, 2.3], [.3, WATER - y, 2.32]], .003, IRON, 3); } });
  for (const [k, [ax, ay, az, bx, by, bz]] of WASHING.entries()) b.draw('line', [ax, ay, az], 0, { seed: 70 + k, to: [bx - ax, by - ay, bz - az] });
}

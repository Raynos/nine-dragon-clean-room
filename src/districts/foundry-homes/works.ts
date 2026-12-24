// The iron over the canteen's yard, as far as it stands still: the furnace on the canteen's roof with its three mouths and its three chimneys, the spout to the ladle, the crane's rail under the city's
// trusses, the casting pit; and what dries and lies about on the first house's roof.
import type { Solid } from '../../core/place';
import { line } from '../../look/green/washing';
import type { Block } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import { CHIMNEYS, CRANE, FURNACE, PIT, ROOF, Y } from './where';

export const IRON: Paint = { scan: 'metal-flaking', tint: [.42, .3, .24], wet: .5, grime: .9 }, EMBER: Paint = { scan: 'plain', tint: [1, .16, .02], glow: .28 }, GLOW: Paint = { scan: 'plain', tint: [1, .25, .03], glow: .5 }, HOT: Paint = { scan: 'plain', tint: [1, .4, .07], glow: .8 }, FIRE = [1, .42, .14] as const;
export const SOOT: Paint = { scan: 'paving-blocks', tint: [.62, .34, .26], wet: .3, grime: 1 }, STEEL: Paint = { scan: 'metal-sheet', tint: [.34, .26, .23], wet: .4, grime: 1 }, SAND: Paint = { scan: 'concrete-dark', tint: [1.4, 1, .8], wet: .1, grime: .5 }, WOOD: Paint = { scan: 'wood-planks', tint: [1.3, .95, .62], wet: .4, grime: .6 };
/** The furnace's light in the lanes, so that one always knows where it is: at the yard's corner, in the first lane, in the gap to the lane behind, and weaker towards the square */
const LANES = ([[-170, 3.4, 150.4, 85, 18], [-166.2, 3.4, 157.9, 70, 17], [-165.8, 3.2, 164.6, 55, 15], [-152.6, 3.6, 157.6, 34, 14]] as const).map(([x, up, z, power, reach]) => ({ at: [x, Y + up, z] as V3, power, reach, how: 'mouth' as const }));
/** Lamps that breathe with the fire, by where they hang, and how: `mouth` slowly, `pit` while it pours */
export const BREATHES: readonly { at: V3; power: number; reach?: number; how: 'mouth' | 'pit' }[] = [...FURNACE.mouths.map((z) => ({ at: [FURNACE.x + 1.5, FURNACE.y0 + 1.9, z] as V3, power: 95, how: 'mouth' as const })), { at: [PIT.x, Y + PIT.high + 1, PIT.z], power: 80, how: 'pit' }, ...LANES];
/** the lamp that rides in the ladle: where it begins */ export const RIDES: V3 = [CRANE.x, CRANE.rim + .9, CRANE.spout];

function furnace(s: Shape): void {
  const { x, back, z0, z1, y0, y1, mouths } = FURNACE; s.box([back, y0 - .2, z0], [x, y1, z1], SOOT, { bevel: .08 }); s.box([back - .15, y1, z0 - .2], [x + .35, y1 + .35, z1 + .2], STEEL, { bevel: .05 });
  for (const z of [z0 + .3, (mouths[0] + mouths[1]) / 2, (mouths[1] + mouths[2]) / 2, z1 - .3]) s.box([x, y0 - .1, z - .22], [x + .3, y1, z + .22], IRON, { bevel: .03 });
  for (const z of mouths) {
    // a mouth with a round top: the fire itself in three steps, an iron rim, and the door that hangs open over it
    for (const [r, out, paint] of [[1.15, .04, EMBER], [.86, .07, GLOW], [.52, .1, HOT]] as const) { const top = y0 + 2.05 - (1.15 - r) * .5; s.box([x - .1, y0 + .7, z - r], [x + out, top, z + r], paint, { skip: 'x' }); s.tube([[x - .1, top, z], [x + out, top, z]], r, paint, 20, true); }
    for (const e of [-1, 1]) s.box([x, y0 + .5, z + e * 1.3 - .14], [x + .2, y0 + 3.1, z + e * 1.3 + .14], IRON, { bevel: .02 }); s.box([x, y0 + .45, z - 1.5], [x + .5, y0 + .68, z + 1.5], IRON, { bevel: .03 }); s.box([x + .1, y0 + 3.35, z - 1.2], [x + .22, y0 + 4.9, z + 1.2], STEEL, { bevel: .02 });
  }
}
/** the spout from the middle mouth to where the ladle waits, on an iron post, its iron still red */
function spout(s: Shape): void {
  const a: V3 = [FURNACE.x + .2, CRANE.rim + 1.75, CRANE.spout], b: V3 = [CRANE.x - .75, CRANE.rim + .95, CRANE.spout], n = 6; for (let i = 0; i < n; i++) { const k = i / n, q = (i + 1) / n, x0 = a[0] + (b[0] - a[0]) * k, x1 = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * (k + .5 / n); s.box([x0, y - .3, a[2] - .42], [x1, y - .1, a[2] + .42], IRON); for (const e of [-1, 1]) s.box([x0, y - .1, a[2] + e * .36 - .07], [x1, y + .16, a[2] + e * .36 + .07], IRON); s.box([x0, y - .1, a[2] - .29], [x1, y - .02, a[2] + .29], i % 2 ? HOT : GLOW, { skip: 'y' }); }
  s.tube([[SPOUT_POST[0], Y, SPOUT_POST[1]], [SPOUT_POST[0], CRANE.rim + .75, SPOUT_POST[1]]], .1, IRON, 8); s.box([SPOUT_POST[0] - .3, Y, SPOUT_POST[1] - .3], [SPOUT_POST[0] + .3, Y + .1, SPOUT_POST[1] + .3], IRON);
}
const SPOUT_POST = [-170.65, CRANE.spout] as const;
function crane(s: Shape): void {
  const { x, rail, z0, z1, hangs } = CRANE; for (const [w, a, b] of [[.34, .62, .78], [.09, -.02, .62], [.34, -.18, -.02]] as const) s.box([x - w, rail + a, z0], [x + w, rail + b, z1], STEEL); for (let z = z0 + 1; z < z1; z += 2) for (const e of [-1, 1]) s.box([x + e * .2 - .12, rail - .02, z - .04], [x + e * .2 + .12, rail + .62, z + .04], IRON);
  for (const z of hangs) for (const e of [-1, 1]) s.tube([[x + e * .28, rail + .7, z], [x + e * 1.1, 86, z]], .06, IRON, 6);
}
function pit(s: Shape): void {
  const { x, z, wide: w, long: l, high: h } = PIT; for (const e of [-1, 1]) { s.box([x + e * w - .16, Y - .1, z - l - .16], [x + e * w + .16, Y + h, z + l + .16], SOOT, { bevel: .03 }); s.box([x - w, Y - .1, z + e * l - .16], [x + w, Y + h, z + e * l + .16], SOOT, { bevel: .03 }); s.box([x + e * w - .2, Y + h, z - l - .2], [x + e * w + .2, Y + h + .07, z + l + .2], IRON); s.box([x - w, Y + h, z + e * l - .2], [x + w, Y + h + .07, z + e * l + .2], IRON); }
  s.box([x - w, Y + .1, z - l], [x + w, Y + h - .22, z + l], SAND, { skip: 'y' }); s.box([x - .55, Y + h - .24, z - .55], [x + .55, Y + h - .16, z + .55], HOT, { skip: 'y' }); for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) s.box([x + i * .95 - .24, Y + h - .24, z + j * .92 - .2], [x + i * .95 + .24, Y + h - .17, z + j * .92 + .2], GLOW, { skip: 'y' });
}
/** the roof of the first house, which one sees the yard from: washing between two posts, a bench with tools, a stool */
function roof(b: Block): void {
  const s = b.walls, y = ROOF, [x0, x1, z] = [-180.2, -173.9, 149.9]; for (const x of [x0, x1]) { s.tube([[x, y, z], [x, y + 2.3, z]], .05, WOOD, 6, true); s.box([x - .25, y, z - .25], [x + .25, y + .12, z + .25], SAND); } for (const [k, q] of [0, .5].entries()) line(b.washing, s, [x0, y + 2.25, z + q - .25], [x1, y + 2.25, z + q - .25], { seed: 71 + k, near: 1, only: k ? 'faded' : 'whites', sag: .03 });
  s.box([-175.3, y + .74, 151.6], [-173.7, y + .82, 152.3], WOOD, { bevel: .012 }); for (const x of [-175.2, -173.8]) for (const q of [151.68, 152.22]) s.box([x - .04, y, q - .04], [x + .04, y + .74, q + .04], WOOD); s.box([-175.1, y + .82, 151.8], [-174.7, y + 1.02, 152.1], IRON, { bevel: .02 }); s.tube([[-174.5, y + .85, 151.75], [-173.9, y + .85, 152.15]], .025, IRON, 6); s.tube([[-174.3, y, 151], [-174.3, y + .45, 151]], .19, WOOD, 10, true);
  b.draw('crates', [-179.8, y, 148.3], 10, { seed: 65 }); b.draw('pot', [-175.6, y, 148.2], 0, { seed: 47, high: .7 }); b.draw('pot', [-174.6, y, 148.4], 0, { seed: 43, high: .5 }); b.draw('basket', [-178.6, y, 148.4], 0, { seed: 6 });
}
export function works(b: Block): void {
  const s = b.walls; furnace(s); spout(s); crane(s); pit(s); roof(b);
  for (const { at, power, reach = 26 } of BREATHES) s.lamp({ at, colour: FIRE, power, reach, kind: 'lamp' }); s.lamp({ at: RIDES, colour: FIRE, power: 70, reach: 22, kind: 'lamp' });
}
const box = (x: number, z: number, hx: number, hz: number, y0: number, y1: number): Solid => ({ tone: 'wall', x, y: (y0 + y1) / 2, z, hx, hy: (y1 - y0) / 2, hz });
export const solids = (): Solid[] => [
  box((FURNACE.back + FURNACE.x) / 2, (FURNACE.z0 + FURNACE.z1) / 2, (FURNACE.x - FURNACE.back) / 2, (FURNACE.z1 - FURNACE.z0) / 2, FURNACE.y0, FURNACE.y1), ...CHIMNEYS.map(([x, z, r, top]) => box(x, z, r * .74, r * .74, FURNACE.y1, top + .8)),
  box((FURNACE.x + CRANE.x) / 2, CRANE.spout, (CRANE.x - FURNACE.x) / 2 - .4, .42, CRANE.rim + .7, CRANE.rim + 1.7), box(SPOUT_POST[0], SPOUT_POST[1], .14, .14, Y, CRANE.rim + .7), box(CRANE.x, (CRANE.z0 + CRANE.z1) / 2, .34, (CRANE.z1 - CRANE.z0) / 2, CRANE.rail - .18, CRANE.rail + .78), box(PIT.x, PIT.z, PIT.wide + .2, PIT.long + .2, Y, Y + PIT.high + .07),
  box(-174.5, 151.95, .8, .35, ROOF, ROOF + .82),
];

// What makes it the slag road: its ground is cinders, and along its edge, under iron bars, the last of the furnace's slag creeps by and lights the way. The furnace's warm pipe runs along the houses too, with
// everybody's washing on it, and the pattern makers hang their biggest wheels on the one wall without windows. (Pipe, patterns and what stands by the pillars: ../foundry-homes/grown.ts.)
import type { Solid } from '../../core/place';
import type { Block } from '../../look/kit/block';
import type { Paint } from '../../look/parts/shape';
import { DRAWN, hung, pipe, SIZE, type Kind } from '../foundry-homes/grown';
import { coke, cokeSolids } from './coke';
import { Y } from './where';

const CINDER: Paint = { scan: 'concrete-dark', tint: [.92, .8, .74], wet: .5, grime: .7 }, IRON: Paint = { scan: 'metal-flaking', tint: [.4, .29, .23], wet: .5, grime: .9 }, EMBER: Paint = { scan: 'plain', tint: [1, .16, .02], glow: .3 }, GLOW: Paint = { scan: 'plain', tint: [1, .25, .03], glow: .5 }, HOT: Paint = { scan: 'plain', tint: [1, .4, .07], glow: .75 }, FIRE = [1, .42, .14] as const;
/** what lies under his feet: from x to x, from z to z. Along the houses, round the corner, and to the lift */
const ROAD = [[-109.6, -98.6, 49.6, 72.5], [-150.4, -98.9, 72.5, 77.5], [-150.4, -145.2, 77.5, 93.2], [-172, -145.2, 93.2, 97.6]] as const;
/** the gutter: from x to x, its middle, half as wide. It runs south of where the hall opens (z 72) and north of the pillars */ const GUTTER = { x0: -146.6, x1: -99.6, z: 72.82, half: .2 } as const, LAMPS = [-143, -133.6, -124.2, -114.8, -105.2] as const;
/** the houses' wall, which looks north: its pipes, from x to x (the left end first, as one sees it), and the piece without a window */
const WALL = 77.5, PIPES = [[-97.6, -115.8], [-121.4, -131.4], [-132.6, -146.2]] as const, BLANK = -116.5;
/** by the pillars, whose middles stand at z 74: what, the pillar, and on which side of it */ const THINGS: readonly (readonly [kind: Kind, x: number, side: 1 | -1])[] = [['coal', -138.5, -1], ['stove', -132, -1], ['barrow', -125.5, 1], ['pigs', -119, 1], ['stove', -112.5, -1]];
/** a number from 0 to 1 that stays the same */ const luck = (i: number): number => { const v = Math.sin(i * 57.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

export function slag(b: Block): void {
  const s = b.walls, up = Y + .025;
  for (const [x0, x1, z0, z1] of ROAD) { const n = Math.ceil((x1 - x0) / 4), m = Math.ceil((z1 - z0) / 4); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, e = z0 + (z1 - z0) * j / m, f = z0 + (z1 - z0) * (j + 1) / m, k = .88 + luck(i * 7 + j * 31 + x0) * .24; s.quad([a, up, f], [c, up, f], [c, up, e], [a, up, e], { ...CINDER, tint: [.92 * k, .8 * k, .74 * k] }, { normal: [0, 1, 0], uv: [[a, f], [c, f], [c, e], [a, e]] }); } }
  coke(s);
  // the gutter: two rails, the slag between them in pieces, hotter and cooler ones, and bars over it, flat enough to walk on
  const { x0, x1, z, half } = GUTTER; for (const e of [-1, 1]) s.box([x0, up - .05, z + e * (half + .05) - .05], [x1, up + .035, z + e * (half + .05) + .05], IRON);
  const n = Math.round((x1 - x0) / .8); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, c = x0 + (x1 - x0) * (i + 1) / n, k = luck(i * 3), paint = k < .4 ? EMBER : k < .82 ? GLOW : HOT; s.quad([a, up + .008, z + half], [c, up + .008, z + half], [c, up + .008, z - half], [a, up + .008, z - half], paint, { normal: [0, 1, 0] }); }
  for (let x = x0 + .1; x < x1; x += .24) s.box([x - .022, up + .012, z - half], [x + .022, up + .034, z + half], IRON);
  for (const x of LAMPS) s.lamp({ at: [x, Y + .75, z + .1], colour: FIRE, power: 30, reach: 10, kind: 'lamp' });
  // (0.3 m higher than in the lanes: the way goes close under it, and nothing hangs lower than 2.3 m)
  for (const [i, [a, c]] of PIPES.entries()) s.at([a, Y + .35, WALL], 180, () => pipe(s, a - c, 50 + i));
  s.at([BLANK, Y + .05, WALL], 180, () => hung(s, [[0, 4.4, 3.3]], [['gear', .95, 2.2, .82], ['wheel', 2.75, 2.35, .74], ['bell', 3.95, 2.8, .28], ['valve', 1.95, 1.25, .3], ['gear', 3.62, 1.3, .42]], 9));
  for (const [i, [kind, x, side]] of THINGS.entries()) s.at([x + side * .82, up, 74], side * 90, () => { DRAWN[kind](s, 300 + i * 9); if (kind === 'stove') s.lamp({ at: [0, .5, .55], colour: [1, .36, .1], power: 14, reach: 6, kind: 'lamp' }); });
}
/** what is solid of it: what stands by the pillars, and the coke */
export const solids = (): Solid[] => [...cokeSolids(), ...THINGS.map(([kind, x, side]) => { const [hx, high, hz] = SIZE[kind]; return { tone: 'wall', x: x + side * .82, y: Y + high / 2, z: 74, hx: hz, hy: high / 2, hz: hx } satisfies Solid; })];

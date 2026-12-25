// The lamp bridge as it stands, for a worker (src/zone/city/shapes.ts): paving, rails, the roofed middle, posts with paper lanterns, a stall and a winch.
import type { Solid } from '../../core/place';
import { coveredBridge, lantern, neonSign } from '../../look/parts/parts';
import { Shape, type V3 } from '../../look/parts/shape';
import { ball, hung, plain, turned } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { BRASS, COATS, DARK, DYES, IRON, OLD, TUBES, WOOD } from '../ring-foot/paint';
import { block, rail } from '../ring-foot/shaft';
import { AT, on, turnOf } from '../ring-foot/where';
import { BAY, FAR, HALF, POSTS, ROOFED, STALL, TOP, TRUSS, WINCH } from './where';

const PAPER = [[1, .3, .1], [1, .55, .16], [.95, .8, .5]] as const, OPEN = [[TRUSS, ROOFED[1]], [ROOFED[0], FAR]] as const;
function draw(s: Shape): void {
  s.box([-HALF - .04, .03, FAR], [HALF + .04, TOP, TRUSS], COATS.cloth.deck, { skip: 'y' }); s.box([-1.95, .02, TRUSS], [1.95, TOP - .01, -6.2], COATS.glass.floor, { skip: 'y' }); for (let z = TRUSS - 1.4; z > FAR; z -= 2.8) s.box([-HALF, TOP, z - .05], [HALF, TOP + .008, z + .05], OLD, { skip: 'y' });
  for (const [a, b] of OPEN) for (const x of [-HALF, HALF]) { rail(s, [x, TOP, a], [x, TOP, b], 'cloth'); s.box([x - .06, -.35, b], [x + .06, TOP, a], COATS.cloth.low, { bevel: .01 }); }
  s.at([0, TOP - .04, (ROOFED[0] + ROOFED[1]) / 2], 90, () => coveredBridge(s, { long: ROOFED[1] - ROOFED[0], wide: HALF * 2, high: 3.1, roof: 'tiles', seed: 7 }));
  for (const [i, z] of [ROOFED[1] + .5, ROOFED[0] - .5].entries()) s.at([0, 3.55, z], i ? 180 : 0, () => { s.box([-1.1, -.12, -.2], [1.1, 0, .1], IRON); neonSign(s, i ? '旅館' : '酒家', { size: .8, colour: TUBES[i ? 1 : 2]!, edge: TUBES[0]!, power: 18 }); });
  for (const [i, [x, z]] of POSTS.entries()) { const e = Math.sign(x), tip: V3 = [x - e * .75, 2.85, z]; s.tube([[x, TOP, z], [x, 2.75, z], [x - e * .2, 2.98, z], [x - e * .75, 3, z]], .04, IRON, 6); s.tube([[x - e * .75, 3, z], tip], .008, DARK, 3); s.at([tip[0], 2.42, z], 0, () => lantern(s, { size: .25, colour: [...PAPER[i % 3]!] })); s.tube([[tip[0], 2.1, z], [tip[0], 1.86, z]], .02, plain([.5, .06, .05]), 5, true); s.lamp({ at: [tip[0], 2.2, z], colour: [1, .56, .26], power: 24, reach: 8, kind: 'lamp' }); }
  // strings of small lamps from post to post over the way
  for (let i = 0; i + 1 < POSTS.length; i++) { const [ax, az] = POSTS[i]!, [bx, bz] = POSTS[i + 1]!; if (az - bz > 9) continue; const at = (t: number): V3 => [ax + (bx - ax) * t, 3 - Math.sin(t * Math.PI) * .4, az + (bz - az) * t]; s.tube(Array.from({ length: 9 }, (_, k) => at(k / 8)), .01, DARK, 4); for (let k = 1; k < 8; k++) { const [x, y, z] = at(k / 8); ball(s, [x, y - .06, z], .05, plain(PAPER[k % 3]!, { glow: .9 }), 6); } }
  // her stall: a counter, two posts, a cloth roof, and lamps of paper and glass on it and over it
  { const { x0, x1, z0, z1, high } = STALL; s.box([x0, TOP, z0], [x1, high, z1], COATS.cloth.low, { bevel: .02 }); s.box([x0 - .08, high, z0 - .06], [x1 + .04, high + .05, z1 + .06], WOOD, { bevel: .012 }); for (const z of [z0, z1]) for (const x of [x0 - .02, x1 + .3]) s.box([x - .035, TOP, z - .035], [x + .035, 2.6, z + .035], OLD); s.quad([x0 - .45, 2.45, z1 + .3], [x0 - .45, 2.45, z0 - .3], [x1 + .45, 2.8, z0 - .3], [x1 + .45, 2.8, z1 + .3], plain(DYES[0]!)); s.quad([x1 + .45, 2.78, z1 + .3], [x1 + .45, 2.78, z0 - .3], [x0 - .45, 2.43, z0 - .3], [x0 - .45, 2.43, z1 + .3], plain(DYES[0]!, { glow: .02 }));
    s.at([x0 - .45, 0, (z0 + z1) / 2], -90, () => hung(s, [z0 / 2 - z1 / 2 - .3, z1 / 2 - z0 / 2 + .3], 2.45, 2.2, 0, plain(DYES[1]!), { folds: 9, deep: .03, seed: 3, fine: .5 }));
    for (let i = 0; i < 8; i++) { const z = z0 + .3 + i * (z1 - z0 - .6) / 7; if (i % 2) { turned(s, [x0 + .32, high + .05, z], [[.1, 0], [.12, .03], [.06, .07], [.05, .12]], BRASS, 10); turned(s, [x0 + .32, high + .15, z], [[.05, 0], [.085, .1], [.06, .2], [.035, .27]], plain(PAPER[i % 3]!, { glow: .7 }), 10); } else ball(s, [x0 + .3, high + .2, z], .14, plain(PAPER[(i / 2) % 3]!, { glow: .55 }), 10, .85); if (i % 2 === 0) { s.tube([[x0 - .1, 2.5, z], [x0 - .1, 2.2, z]], .006, DARK, 3); ball(s, [x0 - .1, 2.08, z], .13, plain(PAPER[(i + 1) % 3]!, { glow: .6 }), 9, .85); } } s.lamp({ at: [x0 - .3, 1.8, (z0 + z1) / 2], colour: [1, .6, .3], power: 24, reach: 7, kind: 'lamp' }); }
  // his winch, and the rope that goes over the rail and down
  { const { x0, x1, z0, z1 } = WINCH, z = (z0 + z1) / 2; for (const q of [z0 + .1, z1 - .1]) { s.tube([[x0, TOP, q], [x0 + .4, 1, q], [x1, TOP, q]], .045, WOOD, 6); } s.tube([[x0 + .4, .95, z0], [x0 + .4, .95, z1]], .13, plain([.5, .4, .24]), 12, true); s.tube([[x0 + .4, .95, z1], [x0 + .4, .95, z1 + .2], [x0 + .4, 1.2, z1 + .2]], .02, IRON, 5); s.tube([[x0 + .5, 1.07, z], [2.55, 1.3, z], [2.75, 1.2, z], [2.75, -9, z]], .014, plain([.5, .4, .24]), 5); s.tube([[2.2, TOP, z], [2.2, 1.32, z], [2.75, 1.32, z]], .035, WOOD, 6); turned(s, [2.75, -9.6, z], [[.02, .6], [.3, .5], [.34, .2], [.26, 0]], plain([.42, .3, .14]), 10); for (const [k, r] of [.24, .2].entries()) turned(s, [.95 - k * .1, TOP, -50 - k * .6], [[r * .8, 0], [r, .1], [r * 1.1, .3], [r * .9, .3], [r * .7, .1]], plain([.42, .3, .14]), 10); }
}
export const solids = (): Solid[] => [
  block(BAY, -HALF - .1, HALF + .1, -.1, TOP, FAR, TRUSS, 'floor'), ...OPEN.flatMap(([a, b]) => [-HALF, HALF].map((x) => block(BAY, x - .05, x + .05, -.1, TOP + 1.13, b, a))), ...[-HALF, HALF].map((x) => block(BAY, x - .08, x + .08, -.1, 3.1, ROOFED[0], ROOFED[1])),
  block(BAY, -HALF - .5, HALF + .5, 3.35, 3.5, ROOFED[0], ROOFED[1]), block(BAY, STALL.x0 - .08, STALL.x1 + .04, 0, STALL.high + .05, STALL.z0 - .06, STALL.z1 + .06), block(BAY, WINCH.x0, WINCH.x1, 0, WINCH.high, WINCH.z0, WINCH.z1),
];
export const shapes: Shapes = () => { const s = new Shape(); s.at(on(BAY, 0, 0, 0), turnOf(BAY), () => draw(s)); return { look: { shapes: { 'lamp-bridge': s } }, lamps: s.lamps, solids: [], at: AT, ground: { solids: solids() }, prints: [] }; };

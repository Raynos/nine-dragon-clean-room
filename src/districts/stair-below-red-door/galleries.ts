// The six galleries of the stairs under Red Door, over the gorge: who lives there, and what they have put out before their doors. On each of them, and at the foot, a bronze bell hangs in a red frame at
// the railing, and over the drop a lantern taller than a child (bells.ts). They are rung from the top down when the soup is ready: then the porters at the foot know it, 128 m lower.
import type { Solid } from '../../core/place';
import { turned } from '../../look/things/make';
import type { Block, PartName } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { Stands } from '../../zone/people';
import { GOLD, RED } from '../quarter';
import { by } from './foot';

/** The two railings the galleries hang on: their northern end, along them, and inwards to the houses (x, z) */
const EDGE = { upper: { o: [130.95, 22.15], u: [.541, .841], n: [.841, -.541] }, lower: { o: [116.2, 35.3], u: [.66, .751], n: [.751, -.66] } } as const;
type Side = keyof typeof EDGE;
/** a m along the railing, q m in from it, over the floor at `y` */
export const on = (side: Side, y: number, a: number, q: number, up = 0): V3 => { const { o, u, n } = EDGE[side]; return [o[0] + u[0] * a + n[0] * q, y + up, o[1] + u[1] * a + n[1] * q]; };
/** degrees: he looks inwards to the houses; +180 out over the gorge */
const IN = { upper: Math.atan2(EDGE.upper.n[0], EDGE.upper.n[1]) * 180 / Math.PI, lower: Math.atan2(EDGE.lower.n[0], EDGE.lower.n[1]) * 180 / Math.PI } as const;

export interface Bell { at: V3; turn: number; /** the lantern hangs so far out, and so high */ out: number; high: number }
const gallery = (side: Side, y: number): Bell => ({ at: on(side, y, 9.4, .42), turn: IN[side], out: -1.5, high: 3.25 });
/** from the top down; the last one stands by the porters' tea */
export const BELLS: readonly Bell[] = [gallery('upper', 175), gallery('upper', 158), gallery('upper', 141), gallery('lower', 124), gallery('lower', 104), gallery('lower', 84), /* (beside the stair's first step: before it, its post stood in the way) */ { at: by(-.9, 2.35), turn: -48.85 + 180, out: 0, high: 3.05 }];
/** m over the foot: the bell's own crown */ export const CROWN = 2.06;

const WOOD: Paint = { scan: 'wood-dark', tint: [1.1, .72, .46], wet: .3, grime: .4 };
/** two red posts, a bar with turned-up ends, and an arm that holds the lantern out over the drop */
function frame(s: Shape, { at, turn, out, high }: Bell): void {
  s.at(at, turn, () => {
    for (const x of [-.6, .6]) { s.box([x - .06, 0, -.06], [x + .06, high + .12, .06], RED, { bevel: .015, skip: 'y' }); s.box([x - .11, 0, -.11], [x + .11, .2, .11], WOOD, { bevel: .02, skip: 'y' }); s.box([x - .08, high + .1, -.08], [x + .08, high + .17, .08], GOLD, { bevel: .015 }); }
    s.box([-.78, 2.2, -.05], [.78, 2.32, .05], RED, { bevel: .015 }); s.box([-.9, high - .1, -.06], [.9, high + .02, .06], RED, { bevel: .015 });
    for (const e of [-1, 1]) s.tube([[e * .88, high - .04, 0], [e * 1.02, high, 0], [e * 1.12, high + .12, 0]], .045, GOLD, 6);
    if (out) { s.tube([[0, high - .04, .1], [0, high + .1, out * .5], [0, high + .06, out]], .045, WOOD, 7); s.tube([[0, 2.36, 0], [0, high - .2, out * .28], [0, high + .06, out * .55]], .03, WOOD, 6); }
    // (the cord one pulls, and the knot at its end)
    s.tube([[.34, 2.2, 0], [.36, 1.7, .03], [.34, 1.16, .02]], .011, GOLD, 5); turned(s, [.34, 1.05, .02], [[0, 0], [.035, .02], [.04, .07], [.015, .12], [0, .125]], RED, 8);
  });
}
/** out of the kit: which gallery, along, in from the railing, the way its front looks (degrees over `IN`), its seed */
const GOODS: readonly (readonly [PartName, Side, number, number, number, number, number])[] = [
  ['pot', 'upper', 175, 12.3, .45, 0, 3], ['pot', 'upper', 175, 11.6, .42, 0, 9], ['basket', 'upper', 175, 1.5, .5, 0, 5], ['crate', 'upper', 175, 2.2, .5, 20, 6],
  ['crates', 'upper', 158, 12.4, .5, 180, 14], ['basket', 'upper', 158, 11.6, .5, 0, 15], ['pot', 'upper', 158, 1.3, .42, 0, 17],
  ['pot', 'upper', 141, 12.5, .42, 0, 21], ['pot', 'upper', 141, 11.8, .4, 0, 22], ['pot', 'upper', 141, 1.4, .42, 0, 24], ['carton', 'upper', 141, 2.1, .45, 30, 25],
  ['crate', 'lower', 124, 12.7, .5, 10, 31], ['basket', 'lower', 124, 12, .5, 0, 32], ['pot', 'lower', 124, 1.5, .42, 0, 34],
  ['gas', 'lower', 104, 13, .45, 0, 41], ['crates', 'lower', 104, 12.3, .5, 180, 42], ['pot', 'lower', 104, 1.4, .42, 0, 44], ['pot', 'lower', 104, 2.1, .4, 0, 45],
  ['basket', 'lower', 84, 12.8, .5, 0, 51], ['basket', 'lower', 84, 12.1, .5, 0, 52], ['carton', 'lower', 84, 1.6, .45, -20, 54]];
export function galleries(b: Block): void {
  for (const q of BELLS) frame(b.walls, q);
  for (const [part, side, y, a, q, turn, seed] of GOODS) b.draw(part, on(side, y, a, q), IN[side] + turn, { seed, ...(part === 'pot' ? { high: .8 } : {}) });
}
const post = ({ at, turn }: Bell, x: number): Solid => { const t = turn * Math.PI / 180; return { tone: 'wall', x: at[0] + Math.cos(t) * x, y: at[1] + 1.5, z: at[2] - Math.sin(t) * x, hx: .08, hy: 1.5, hz: .08, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
/** the posts are solid; between them, before the railing, there is room for whoever leans there */
export const bellPosts = (): Solid[] => BELLS.flatMap((q) => [post(q, -.6), post(q, .6)]);

const lives = (id: string, side: Side, y: number, a: number, q: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, , z] = on(side, y, a, q); return { id, at: { x, y: y + .03, z }, facing: (IN[side] + turn) * Math.PI / 180, does, role: 'watcher', dry: true, ...more }; };
/** From the top down: two on every gallery, and most of them at the railing, for the whole gorge lies before it. The first keeps the soup, and wants the bells rung */
export const HOMES: readonly Stands[] = [
  lives('soup', 'upper', 175, 7.7, 1.15, 30, 'pot', { voice: 'granny' }), lives('cage', 'upper', 175, 11.9, 1.3, 170, 'cage', { voice: 'tiles' }),
  lives('leans', 'upper', 158, 7.4, .55, 180, 'rail', { voice: 'porter' }), lives('beans', 'upper', 158, 11.2, 1.7, 200, 'fold', { voice: 'granny' }),
  lives('talks-1', 'upper', 141, 10.9, 1.5, 100, 'tells', { voice: 'shop' }), lives('talks-2', 'upper', 141, 11.9, 1.4, -90, 'cup', { voice: 'tiles' }),
  lives('halfway', 'lower', 124, 7.6, .55, 180, 'rail', { voice: 'porter' }), lives('sack', 'lower', 124, 11.4, 1.8, 215, 'sack', { voice: 'porter' }),
  lives('supper-1', 'lower', 104, 10.9, 1.4, 90, 'bowl', { voice: 'tiles' }), lives('supper-2', 'lower', 104, 11.8, 1.5, -80, 'laughs', { voice: 'shop' }),
  lives('washes', 'lower', 84, 11.5, 1.3, 180, 'fold', { voice: 'granny' }), lives('fans', 'lower', 84, 7.5, .6, 175, 'fan', { voice: 'tiles' }),
];

// The five galleries of the public stairs over Coffin Row: who lives there, what stands at their railings, and the hoist at the top. Its supper basket goes down past every railing, 70 m to the night crews at
// the foot (basket.ts): whoever cooks up here has somebody down there.
import type { Solid } from '../../core/place';
import type { Block, PartName } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { People, Stands } from '../../zone/people';
import { STREETS } from './plan';

/** the northern end of the railings, along them, and inwards to the houses (x, z) */
const O = [-120.05, -37.2] as const, U = [-.709, .705] as const, N = [-.705, -.709] as const;
/** a m along the railing, q m in from it (less than 0: over the gorge), `up` over the street at `y` */
export const on = (y: number, a: number, q: number, up = 0): V3 => [O[0] + U[0] * a + N[0] * q, y + up, O[1] + U[1] * a + N[1] * q];
/** degrees: he looks inwards; +180 out over the gorge */ export const IN = -135.1;

/** the hoist: where its basket hangs over the gorge, and how high its wheel is over the topmost street */
export const HOIST = { a: 6.7, out: -1.1, wheel: 3.35 } as const, TOP = STREETS[4], LOW = STREETS[0];
const IRON: Paint = { scan: 'metal-green', tint: [.5, .62, .6], wet: .35, grime: .5 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.1, .78, .52], wet: .3, grime: .4 };
/** two legs at the railing, a beam from the back out over the gorge, stays, and the drum with its crank */
function hoist(s: Shape): void {
  s.at(on(TOP, HOIST.a, 0), IN, () => {
    const high = HOIST.wheel + .32; for (const x of [-.62, .62]) { s.box([x - .06, 0, .3], [x + .06, high, .42], IRON, { bevel: .012, skip: 'y' }); s.box([x - .13, 0, .2], [x + .13, .05, .52], IRON); s.tube([[x, .1, 1.5], [x, 1.6, .9], [x, high - .1, .38]], .035, IRON, 6); s.box([x - .1, 0, 1.4], [x + .1, .06, 1.6], IRON); }
    s.box([-.7, high - .1, .28], [.7, high + .04, .44], IRON, { bevel: .012 }); for (const x of [-.13, .13]) s.box([x - .03, high + .02, HOIST.out - .3], [x + .03, high + .16, 1.1], WOOD, { bevel: .01 });
    s.tube([[-.62, .95, .62], [.62, .95, .62]], .1, WOOD, 10); s.tube([[.62, .95, .62], [.8, .95, .62], [.82, 1.25, .62], [.98, 1.25, .62]], .022, IRON, 6);
    // (the rope from the drum up to the beam, and along it)
    s.tube([[0, 1.02, .55], [0, high - .06, .2], [0, high - .02, HOIST.out + .16]], .014, WOOD, 5);
  });
}
/** out of the kit: which street, along, in from the railing, the way its front looks (over `IN`), its seed */
const GOODS: readonly (readonly [PartName, number, number, number, number, number])[] = [
  ['basket', 4, 8.3, .55, 0, 3], ['basket', 4, 8.95, .5, 0, 4], ['gas', 4, 3.7, .5, 0, 5], ['pot', 4, 1.6, .45, 0, 6],
  ['pot', 3, 8.6, .42, 0, 11], ['pot', 3, 9.2, .42, 0, 12], ['pot', 3, 9.8, .42, 0, 13], ['crate', 3, 1.6, .5, 15, 14],
  ['crates', 2, 1.6, .55, 180, 21], ['basket', 2, 2.5, .5, 0, 22],
  ['pot', 1, 1.5, .42, 0, 31], ['crate', 1, 9.3, .5, -10, 32], ['carton', 1, 10, .5, 20, 33]];
export function homes(b: Block): void { hoist(b.walls); for (const [part, i, a, q, turn, seed] of GOODS) b.draw(part, on(STREETS[i]!, a, q), IN + turn, { seed, ...(part === 'pot' ? { high: .8 } : {}) }); }

const leg = (a: number, q: number, half: number): Solid => { const [x, y, z] = on(TOP, a, q, 1.6), t = IN * Math.PI / 360; return { tone: 'wall', x, y, z, hx: .08, hy: 1.6, hz: half, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; };
/** the hoist's legs with their stays; between them one gets to its crank */
export const legs = (): Solid[] => [leg(HOIST.a - .62, .9, .7), leg(HOIST.a + .62, .9, .7)];

const lives = (id: string, i: number, a: number, q: number, turn: number, does: Stands['does'], more: Partial<Stands> = {}): Stands => { const [x, , z] = on(STREETS[i]!, a, q), y = STREETS[i]!; return { id, at: { x, y: y + .03, z }, facing: (IN + turn) * Math.PI / 180, does, role: 'watcher', dry: true, ...more }; };
export const people: People = { rounds: [], stands: [
  lives('cook', 4, 4.4, 1.3, 25, 'pot', { voice: 'granny' }), lives('lid', 4, 9.6, .6, 180, 'rail', { voice: 'tiles' }),
  lives('airs', 3, 9.2, 1.4, 180, 'cage', { voice: 'tiles' }), lives('beans', 3, 2.6, 1.3, 30, 'fold', { voice: 'granny' }),
  lives('talks-1', 2, 4.2, 1.2, 90, 'tells', { voice: 'shop' }), lives('talks-2', 2, 5.2, 1.3, -90, 'cup', { voice: 'porter' }),
  lives('waits', 1, 8, .6, 180, 'rail', { voice: 'porter' }), lives('reads', 1, 2.7, 1.4, 20, 'cup', { voice: 'tiles' }),
  lives('crew-1', 0, 7.6, 1.5, 170, 'rail', { voice: 'porter' }), lives('crew-2', 0, 8.9, 1.9, -110, 'bowl', { voice: 'porter' }),
] };

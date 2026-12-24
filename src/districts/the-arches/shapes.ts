// The shapes of the Arches, for a worker (src/zone/city/shapes.ts): the stair with a lamp over every landing, and on the roof the heaps of scrap and the drums in which it is melted.
import { lanterns } from '../../look/doors/fronts';
import type { Block } from '../../look/kit/block';
import { Shape, type Paint } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { quarter } from '../quarter';
import { yardLamp } from '../station-road/along';
import { lampOver } from '../station-road/road';
import { stair } from '../station-road/stair';
import { DRUMS, FLIGHTS, HEAPS, LAMPS, LEGS, POSTS, QUARTER, solids, THICK } from './plan';
import { EDGE, END, LEVELS, on, Y } from './where';

const RUST: Paint = { scan: 'metal-flaking', tint: [.82, .42, .24], metal: .2, wet: .6, grime: .8 }, TEAL: Paint = { scan: 'plaster-teal', tint: [.5, 1.05, .95], wet: .6, grime: .7 }, UNDER: Paint = { scan: 'concrete-stained', tint: [.6, .58, .54], wet: .7, grime: 1 }, FIRE: Paint = { scan: 'plain', tint: [1, .36, .07], glow: 1.1 };
const COPPER: readonly Paint[] = [{ scan: 'metal-sheet', tint: [1.25, .5, .24], metal: .8, wet: .7 }, { scan: 'metal-sheet', tint: [1.05, .62, .3], metal: .8, wet: .6 }, { scan: 'metal-green', tint: [.5, .95, .75], metal: .3, wet: .5, grime: .6 }], IRON: readonly Paint[] = [RUST, { scan: 'metal-flaking', tint: [.5, .5, .52], metal: .5, wet: .7, grime: .7 }, { scan: 'metal-sheet', tint: [.42, .3, .24], metal: .4, wet: .6, grime: 1 }], TIN: readonly Paint[] = [{ scan: 'roof-tin', tint: [.95, .98, 1.02], metal: .6, wet: .8 }, { scan: 'metal-sheet', tint: [.8, .82, .86], metal: .7, wet: .7 }, { scan: 'plain', tint: [.62, .1, .06], wet: .8 }];
/** a heap of scrap: a cone of pipes, plates, coils and drums, the large ones below */
function heap(s: Shape, { x, z, r, high, of, seed }: (typeof HEAPS)[number]): void {
  const d = dice(seed * 71 + 5), paints = of === 'copper' ? COPPER : of === 'iron' ? IRON : TIN, some = (): Paint => paints[Math.floor(d() * paints.length)]!;
  s.at([x, Y, z], 0, () => {
    turned(s, [0, 0, 0], [[r * .96, 0], [r * .8, high * .22], [r * .5, high * .55], [r * .2, high * .82], [0, high * .86]], { ...paints[0]!, grime: 1, wet: .4 }, 11);
    for (let i = 0; i < 85; i++) {
      const t = d() ** 1.3, a = d() * Math.PI * 2, q = r * (1 - t) * (.82 + d() * .22), y = high * t * .92 + .04, big = (1 - t * .5) * r * .42, kind = d(), px = Math.cos(a) * q, pz = Math.sin(a) * q, turn = d() * 360;
      if (kind < .4) { const b = a + (d() - .5) * 2.4, l = big * (.7 + d()); s.tube([[px, y, pz], [px + Math.cos(b) * l, Math.max(.03, y + (d() - .6) * l * .8), pz + Math.sin(b) * l]], .02 + d() * .045, some(), 6, true); }
      else if (kind < .76) s.at([px, y, pz], turn, () => { const w = big * (.3 + d() * .5), h = .02 + d() * .1; s.box([-w, -h, -w * .6], [w, h, w * .6], some(), { bevel: .008 }); });
      else { const c = .1 + d() * .13; for (let k = 0; k < 3; k++) s.tube(Array.from({ length: 9 }, (_, j) => [px + Math.cos(j / 8 * 6.283) * c, y + .03 + k * .045, pz + Math.sin(j / 8 * 6.283) * c] as const), .02, some(), 4); }
    }
  });
}
/** a drum with holes in its side and fire in it, a grate and a ladle on top */
function drum(s: Shape, [x, z]: readonly [number, number], seed: number): void {
  const d = dice(seed + 40); s.at([x, Y, z], d() * 360, () => {
    turned(s, [0, 0, 0], [[.3, 0], [.31, .04], [.29, .3], [.315, .32], [.29, .34], [.29, .62], [.315, .64], [.29, .66], [.3, .94], [.27, .95], [.26, .84], [0, .82]], RUST, 18); turned(s, [0, .83, 0], [[.255, 0], [.16, .035], [0, .05]], FIRE, 12);
    for (let i = 0; i < 9; i++) { const a = i * 40 * Math.PI / 180; s.at([Math.sin(a) * .296, .14 + (i % 3) * .085, Math.cos(a) * .296], i * 40, () => s.box([-.035, -.025, -.01], [.035, .025, .012], FIRE)); }
    for (const k of [-.15, 0, .15]) s.tube([[-.3, .965, k], [.3, .965, k]], .012, RUST, 4); turned(s, [.02, .97, 0], [[0, 0], [.13, 0], [.17, .13], [.18, .14], [.15, .135], [0, .1]], IRON[1]!, 12); turned(s, [.02, 1.06, 0], [[0, 0], [.145, 0], [0, .012]], FIRE, 12); s.tube([[.17, 1.1, 0], [.62, 1.2, .05]], .014, IRON[1]!, 5);
    s.lamp({ at: [0, 1.5, 0], colour: [1, .4, .12], power: 62, reach: 8, kind: 'lamp' });
  });
}
function legs(b: Block): void {
  const h = THICK / 2; for (const { x, z } of LEGS) { b.walls.box([x - h - .07, Y - .1, z - h - .07], [x + h + .07, Y + .55, z + h + .07], RUST, { bevel: .03 }); b.walls.box([x - h - .03, Y + 2.6, z - h - .03], [x + h + .03, Y + 2.95, z + h + .03], TEAL, { bevel: .02 }); }
  const [a, c] = LEGS; b.draw('sign', [a.x - h - .04, Y + 4.6, a.z], -90, { seed: 51, sign: 'store' }); b.draw('board', [a.x, Y + 3.15, a.z - h - .05], 180, { seed: 52, wide: 2.2, high: .7, sign: 'store', open: true }); b.draw('board', [c.x, Y + 3.15, c.z - h - .05], 180, { seed: 58, wide: 2.2, high: .7, sign: 'pawn', open: true });
}
/** the slab that carries the square beyond the old roof's edge */
const slab = (s: Shape): void => { s.box([-192, Y - .5, 194.4], [EDGE[0]![0] + .5, Y - .04, END], UNDER, { skip: 'Y' }); for (const z of [199, 205.5, 212, 218.5]) s.box([-192, Y - 1.1, z - .25], [EDGE[0]![0] + .4, Y - .5, z + .25], RUST, { bevel: .03 }); };
const more = (b: Block): void => { legs(b); slab(b.walls); for (const q of HEAPS) heap(b.walls, q); DRUMS.forEach((q, i) => { drum(b.walls, q, i); }); };
const made = quarter({ ...QUARTER, more });
export const { edge, stood } = made, ground = () => [...made.ground(), ...solids()];
export const shapes: Shapes = (asked) => {
  const q = made.shapes(asked), climb = new Shape(); stair(climb, FLIGHTS); for (const [x, y, z, top] of LAMPS) lampOver(climb, [x, y, z], top); for (const [l, a, b, turn] of POSTS) { const [x, z] = on(a, b); climb.at([x, LEVELS[l], z], turn, () => yardLamp(climb)); }
  for (const l of [0, 1, 2] as const) { const y = LEVELS[l], [ax, az] = on(9.65, -6), [bx, bz] = on(9.65, 4.6), [mx, mz] = on(7.4, -.8); lanterns(climb, [ax, y + 4.2, az], [bx, y + 4.4, bz], { seed: 90 + l, count: 7 }); climb.lamp({ at: [mx, y + 3.4, mz], colour: [1, .56, .26], power: 90, reach: 10, kind: 'lamp' }); }
  q.look.shapes['the stair to the arches'] = climb; return { ...q, lamps: [...q.lamps, ...climb.lamps], ground: { solids: [...q.ground.solids, ...solids()] } };
};

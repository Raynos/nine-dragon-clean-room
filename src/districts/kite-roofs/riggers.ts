// The riggers' climb: boards that window cleaners have hung before the east wall of the tower at the street's north end, one over the other to left and to
// right, with a rope up to each. Whoever slips lies on the board below; whoever falls past them all is set back by the city's edge (the climb's box in
// `walk` of the card). On top the boards run round the corner to the north side, where no window looks. Boards, canes and ropes are the district's and
// always there; what hangs and lies on them belongs to the side story Four Ropes (src/one/stories/kite-roofs).
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { HoldFace } from '../../move/catches';
import { luck, slack } from '../hanging-village/houses';
import { bar } from '../../zone/city/railing';
import { STREET } from './where';

/** the wall stands at x 162.2 there; the boards reach from in here to out there */
const IN = 162.25, OUT = 164.4;
export interface Board { x0: number; x1: number; z0: number; z1: number; y: number }
/** from the rope store up; the two highest meet the tower's own balconies */
export const BOARDS: readonly [store: Board, one: Board, two: Board, three: Board, four: Board] = [
  { x0: IN, x1: 166.75, z0: -181, z1: -176.2, y: STREET }, { x0: IN, x1: OUT, z0: -186.3, z1: -179.6, y: 402.9 }, { x0: IN, x1: OUT, z0: -184.4, z1: -178.3, y: 410.7 },
  { x0: IN, x1: OUT, z0: -190.95, z1: -180.2, y: 418.6 }, { x0: IN, x1: OUT, z0: -191.05, z1: -182.6, y: 426.2 },
];
/** the tower's own balcony two floors lower, beside the third board */
export const DOWNSTAIRS: Board = { x0: 162.55, x1: 164.45, z0: -196.05, z1: -190.95, y: 418.6 };
/** the tower's own balcony beside the highest board, and boards from there round the corner to the dark side */
export const BALCONY: Board = { x0: 162.55, x1: 164.45, z0: -196.05, z1: -191.05, y: 426.2 };
export const ROUND: readonly [corner: Board, dark: Board] = [{ x0: 162.95, x1: 164.4, z0: -199.4, z1: -196, y: 426.2 }, { x0: 158.8, x1: 162.95, z0: -199.4, z1: -197.75, y: 426.2 }];
/** Boards over the chimney between the rock and the pillar below the street's south end, on the eaves beside it: whoever leapt over the railing there fell 26 m into it and did not get out again */
export const LID: Board = { x0: 188, x1: 189.9, z0: -97.5, z1: -95.7, y: 390.1 };
/** where a rope hangs: before which end of the board it leads to, and which way that end looks (1: south) */
const HANGS = [[1, 1], [2, -1], [3, 1], [4, 1]] as const, MID = (IN + OUT) / 2;
/** wet: each gives a hand's width under him before it holds */
export const ROPES: readonly HoldFace[] = HANGS.map(([n, way]) => { const b = BOARDS[n]; return { id: `riggers-rope-${n}`, x: MID, z: way > 0 ? b.z1 : b.z0, nx: 0, nz: way, half: .8, y0: BOARDS[n - 1]!.y + .3, y1: b.y + .12, slides: .12 }; });
/** the iron ring over each of the first three, on the wall: where the ropes of those before hung */
export const RINGS: readonly Vec[] = HANGS.slice(0, 3).map(([n, way]) => { const b = BOARDS[n]; return { x: IN + .22, y: b.y + 1.5, z: (way > 0 ? b.z1 : b.z0) - way * .9 }; });

const slab = (b: Board): Solid => ({ tone: 'floor', x: (b.x0 + b.x1) / 2, y: b.y - .1, z: (b.z0 + b.z1) / 2, hx: (b.x1 - b.x0) / 2, hy: .1, hz: (b.z1 - b.z0) / 2 });
export const riggersSolids = (): Solid[] => [...BOARDS, ...ROUND, LID].map(slab);
type Rail = readonly [x: number, z: number, long: number, y: number, out: number];
const NORTH = 180, SOUTH = 0, EAST = 90, WEST = 270;
/** the drawn rail along a drop has a body as high as its posts, and nothing unseen stands over it; `out`: which way the drop is, in degrees as a facing. Where a rope comes up it is open */
const rim = ([x, z, long, y, out]: Rail): Solid => { const a = out * Math.PI / 180, dx = Math.cos(a) * long / 2, dz = -Math.sin(a) * long / 2; return bar([x - dx, y, z - dz], [x + dx, y, z + dz]); };
const RAILS: readonly Rail[] = (() => {
  const [store, one, two, three, four] = BOARDS, [corner, dark] = ROUND, IT = .06, east = (b: Board): Rail => [b.x1 - IT, (b.z0 + b.z1) / 2, b.z1 - b.z0, b.y, EAST], end = (b: Board, out: number): Rail => [(b.x0 + b.x1) / 2, out === NORTH ? b.z0 + IT : b.z1 - IT, b.x1 - b.x0, b.y, out];
  // (the store is open to the street, where that ends before it)
  return [[store.x1 - IT, -179.8, 2.4, store.y, EAST], end(store, NORTH), end(store, SOUTH), east(one), end(one, NORTH), east(two), end(two, SOUTH), east(three), east(DOWNSTAIRS), end(DOWNSTAIRS, NORTH), east(four), east(BALCONY), east(corner), end({ ...corner, x0: dark.x0 }, NORTH), [dark.x0 + IT, (dark.z0 + dark.z1) / 2, dark.z1 - dark.z0, dark.y, WEST]];
})();
export const riggersRims = (): Solid[] => RAILS.map(rim);

const PLANK: Paint = { scan: 'wood-planks', tint: [1.35, 1.08, .78], wet: .35, grime: .45 }, CANE: Paint = { scan: 'wood-planks', tint: [1.7, 1.3, .72], wet: .2, grime: .35 }, DARK: Paint = { scan: 'wood-dark', tint: [1.1, .86, .68], wet: .3, grime: .4 }, RED: Paint = { scan: 'wood-planks', tint: [1.5, .42, .28], wet: .2, grime: .35 }, ROPE: Paint = { scan: 'plain', tint: [.5, .4, .24], wet: .6, grime: .4 }, IRON: Paint = { scan: 'metal-flaking', tint: [1.2, .55, .42], wet: .4, grime: .5 };
/** planks across, each a finger higher or lower than the next, on two canes; slanting ones carry them from the wall */
function board(s: Shape, b: Board, n: number): void {
  for (let z = b.z0, i = 0; z < b.z1 - .02; z += .3, i++) { const d = luck('rig', n * 50 + i) * .025; s.box([b.x0 + luck('rig', n * 50 + i + 25) * .06, b.y - .06 - d, z + .008], [b.x1 - luck('rig', n * 50 + i + 13) * .09, b.y - d * .3, Math.min(b.z1, z + .292)], PLANK); }
  for (const x of [b.x0 + .3, b.x1 - .25]) s.tube([[x, b.y - .13, b.z0 - .3], [x, b.y - .13, b.z1 + .3]], .05, CANE, 6);
  const props = Math.max(2, Math.round((b.z1 - b.z0) / 2.4)); for (let i = 0; i < props; i++) { const z = b.z0 + .5 + (b.z1 - b.z0 - 1) * i / (props - 1); s.tube([[b.x0 - .1, b.y - 1.5, z], [b.x1 - .15, b.y - .15, z]], .045, CANE, 6); s.tube([[b.x0 - .1, b.y - .16, z], [b.x1 + .05, b.y - .16, z]], .04, CANE, 5); s.tube([[b.x1 - .25, b.y - .14, z - .06], [b.x1 - .25, b.y - .14, z + .06]], .07, ROPE, 6); }
}
/** a post every two metres, and two ropes to hold on to */
function rail(s: Shape, [cx, y, cz]: V3, long: number, out: number): void {
  const a = out * Math.PI / 180, posts = Math.max(1, Math.round(long / 2)), at = (i: number): V3 => { const t = (i / posts - .5) * long; return [cx + Math.cos(a) * t, y, cz - Math.sin(a) * t]; };
  for (let i = 0; i <= posts; i++) { const [x, , z] = at(i); s.tube([[x, y - .1, z], [x, y + 1.05, z]], .04, RED, 6, true); if (i < posts) for (const up of [.55, .98]) { const [p, , q] = at(i + 1); slack(s, [x, y + up, z], [p, y + up, q], .06, .018, ROPE, 5); } }
}
export function riggers(s: Shape): void {
  [...BOARDS, ...ROUND, LID].forEach((b, i) => board(s, b, i)); for (const [x, z, long, y, out] of RAILS) rail(s, [x, y, z], long, out);
  // the ropes: a pair to hold and to stand in, tied together every half metre, over a beam that stands out of the wall
  for (const [i, h] of ROPES.entries()) {
    const top = h.y1 + 2.5, z = h.z + h.nz * .06, low = h.y0 - .15; s.tube([[IN - .1, top, z], [OUT + .1, top + .06, z]], .055, CANE, 7, true); s.tube([[IN - .1, top - .9, z], [MID + .3, top - .02, z]], .04, CANE, 6);
    for (const e of [-1, 1]) { const x = MID + e * .19; s.tube([[x, top, z], [x + .02, (top + low) / 2, z + h.nz * .03], [x - .01, low, z]], .021, ROPE, 6); }
    for (let y = h.y0 + .1; y < h.y1; y += .5) { s.tube([[MID - .22, y, z], [MID + .22, y + .02, z]], .016, ROPE, 5); for (const e of [-1, 1]) s.tube([[MID + e * .19, y - .03, z], [MID + e * .19, y + .05, z]], .036, ROPE, 6, true); }
  }
  for (const { x, y, z } of RINGS) { const p = (q: number): V3 => [x + .06, y - .09 + Math.sin(q) * .09, z + Math.cos(q) * .09]; for (let k = 0; k < 10; k++) s.tube([p(k / 10 * 6.283), p((k + 1) / 10 * 6.283)], .016, IRON, 5); s.box([x - .22, y - .06, z - .07], [x + .03, y + .08, z + .07], IRON, { bevel: .01 }); }
  // a lamp on every second board
  for (const [n, z] of [[0, -177.4], [2, -180.4], [4, -188.6]] as const) { const y = BOARDS[n].y + 2.35, x = IN + .5; s.tube([[IN - .1, y + .3, z], [x, y + .22, z]], .03, CANE, 5); s.box([x - .11, y - .2, z - .11], [x + .11, y + .16, z + .11], { scan: 'plain', tint: [1, .66, .36], glow: .5 }, { bevel: .05 }); s.lamp({ at: [x + .2, y - .3, z], colour: [1, .68, .4], power: 26, reach: 8, kind: 'lamp' }); }
  // and what they work with: buckets and brooms, and cloths over the rail
  for (const [n, x, z, t] of [[1, 162.95, -185.7, 12], [3, 162.9, -183.6, 62], [4, 163.0, -190.4, 28]] as const) { const { y } = BOARDS[n]; s.at([x, y, z], t, () => { s.box([-.16, 0, -.16], [.16, .3, .16], { scan: 'metal-sheet', tint: [.7, .78, .8], wet: .5, grime: .3 }, { bevel: .03 }); s.tube([[-.16, .28, 0], [0, .46, 0], [.16, .28, 0]], .01, IRON, 5); }); s.tube([[x + .3, y, z + .3], [IN + .05, y + 1.5, z + .34]], .02, DARK, 5); }
  for (const [n, z, tint] of [[2, -181.2, [.62, .5, .36]], [3, -186.4, [.3, .42, .46]], [4, -185.2, [.66, .32, .22]]] as const) { const { y } = BOARDS[n], x = OUT - .03, p: Paint = { scan: 'plain', tint: [...tint], wet: .4, grime: .35 }; for (const [a, b] of [[z, z + .55], [z + .55, z]] as const) s.quad([x, y + .97, a], [x, y + .97, b], [x + .02, y + .35, b], [x + .02, y + .4, a], p); }
}

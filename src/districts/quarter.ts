// A piece of the city that stands already, dressed as streets: the houses and their walls stay the city's, and out of a list come paving, a rail at the drop, end walls, lamps, lanterns, stalls,
// benches and all that is solid of them. So a new part of a district is a plan (its data), a card, its people and what there is to do; lantern-terrace is the first of them.
//
//   plan.ts     export const QUARTER: Quarter = { … }
//   shapes.ts   export const { edge, stood, ground, shapes } = quarter(QUARTER);        for the worker (src/zone/city/shapes.ts): no pictures, no `document`
//   look.ts     export const load = lookOf(card.id, QUARTER, edge, zone);               (quarter-look.ts)
//   floors.ts   export const floors = () => ground().filter((q) => !q.edge);
//
// City metres; turns in degrees, 0 looks along +z.
import type { Solid } from '../core/place';
import { WEST_MARKET, type WestMarketName } from '../look/catalogue/west-market';
import { lanterns } from '../look/doors/fronts';
import { PARTS, type Block, type PartName } from '../look/kit/block';
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { facade } from '../look/street/dress';
import { handcart } from '../look/things/market';
import { streetShapes } from '../look/street/look';
import { turnOf, type StreetPlan } from '../look/street/plan';
import type { Shapes } from '../zone/city/shapes';
import { yardLamp } from './station-road/along';
import { drop, type Drop } from './station-road/drop';

type XZ = readonly [x: number, z: number];
/** x at a z */ export type Side = (z: number) => number;
/** one piece of ground from z to z, between two lines */ export type Piece = readonly [west: Side, east: Side, z0: number, z1: number];
export const at = (x: number): Side => () => x;
/** a line through corners, from the largest z to the smallest: its x at a z, and before and after them the x of the last */
export const lineOf = (rim: readonly XZ[]): Side => (z) => { for (let i = 0; i + 1 < rim.length; i++) { const [ax, az] = rim[i]!, [bx, bz] = rim[i + 1]!; if (z <= az && z >= bz) return az === bz ? ax : ax + (bx - ax) * (az - z) / (az - bz); } return rim[z > rim[0]![1] ? 0 : rim.length - 1]![0]; };
/** the ground beside such a line, a piece from corner to corner of it */
export function beside(rim: readonly XZ[], other: Side, z0: number, z1: number, rimIs: 'west' | 'east' = 'west'): Piece[] {
  const line = lineOf(rim), cuts = [z0, ...rim.map(([, z]) => z).filter((z) => z > z0 + .01 && z < z1 - .01).sort((a, b) => a - b), z1]; return cuts.slice(1).map((z, i) => (rimIs === 'west' ? [line, other, cuts[i]!, z] : [other, line, cuts[i]!, z]));
}
/** the end of a row of houses: from its left to its right as one sees it, its roof, and the board on it */
export interface End { left: XZ; right: XZ; top: number; sign: string }
export interface Quarter {
  plan: StreetPlan; /** the paving's height */ y: number; ground: readonly Piece[]; /** more floor of that height which `more` draws itself: decks of wood */ bare?: readonly Piece[];
  /** the rail at the drop, each run from its left to its right end as one sees it from the paving */ rails: readonly (readonly [ax: number, az: number, bx: number, bz: number])[];
  ends: readonly End[]; /** posts: x, z, and where the arm points */ lamps: readonly (readonly [x: number, z: number, turn: number])[];
  /** paper lanterns from wall to wall, and how high over the paving */ lines: readonly (readonly [ax: number, az: number, bx: number, bz: number, up: number])[];
  /** what stands about, out of the kit, with its seed. Its front is +z; a stall stands with its back at the place */ goods: readonly (readonly [part: PartName, x: number, z: number, turn: number, seed: number])[];
  /** he who sits looks along +z of it */ benches: readonly (readonly [x: number, z: number, turn: number])[]; /** out of the porters' catalogue */ things: readonly (readonly [name: WestMarketName, x: number, z: number, turn: number])[];
  /** what only this part has: drawn, and what is solid of it */ more?(b: Block): void; also?(): Solid[];
  /** no house of the city stands behind its fronts: what one sees of them is solid by itself, a shop's floor, sides and far wall, a home's wall, a shut door (or he walks in and falls down behind them) */ alone?: true;
}
export const RED: Paint = { scan: 'plaster-pink', tint: [1.05, .18, .11], wet: .7, grime: .6 }, GOLD: Paint = { scan: 'plaster-pink', tint: [1.5, .95, .3], wet: .7, grime: .4 }, KERB: Paint = { scan: 'paving-granite', tint: [.86, .8, .72], wet: .7, grime: .6 }, STONE: Paint = { scan: 'concrete-stained', tint: [.95, .86, .74], wet: .5, grime: .8 };
export const WARM = [1, .62, .3] as const; const SLAB: Paint = { scan: 'paving-slabs', tint: [.84, .8, .74], wet: .4, grime: .55 };

function slabs(wet: Shape, ground: readonly Piece[], Y: number): void {
  for (const [west, east, z0, z1] of ground) { const N = Math.max(1, Math.ceil((z1 - z0) / 4)); for (let i = 0; i < N; i++) {
    // (a hair inside its ends, where a line may jump)
    const a = z0 + (z1 - z0) * i / N, b = z0 + (z1 - z0) * (i + 1) / N, e = (b - a) * 1e-3, wide = Math.max(1, Math.round((east(a + e) - west(a + e)) / 5)), x = (z: number, k: number): number => west(z) + (east(z) - west(z)) * k / wide;
    for (let k = 0; k < wide; k++) { const q = [[x(b - e, k), Y, b], [x(b - e, k + 1), Y, b], [x(a + e, k + 1), Y, a], [x(a + e, k), Y, a]] as const; wet.quad(q[0], q[1], q[2], q[3], SLAB, { normal: [0, 1, 0], uv: [[q[0][0], q[0][2]], [q[1][0], q[1][2]], [q[2][0], q[2][2]], [q[3][0], q[3][2]]] }); }
  } }
}
/** its floors: slices of 1.5 m where an edge slants */
const floorsOf = (ground: readonly Piece[], Y: number): Solid[] => ground.flatMap(([west, east, z0, z1]) => {
  const straight = [west, east].every((f) => Math.abs(f(z0 + .01) - f(z1 - .01)) < .01), N = straight ? 1 : Math.max(1, Math.ceil((z1 - z0) / 1.5));
  return Array.from({ length: N }, (_, i): Solid => { const a = z0 + (z1 - z0) * i / N, b = z0 + (z1 - z0) * (i + 1) / N, x0 = west((a + b) / 2), x1 = east((a + b) / 2); return { tone: 'floor', x: (x0 + x1) / 2, y: Y - .2, z: (a + b) / 2, hx: (x1 - x0) / 2, hy: .2, hz: (b - a) / 2 + .01 }; });
});
/** a row's end: a tiled foot, a red beam, a board under two lamps, and windows with rooms above */
function end(b: Block, { left, right, top, sign }: End, Y: number, seed: number): void {
  const s = b.walls, foot = 3.3, wide = Math.hypot(right[0] - left[0], right[1] - left[1]), turn = Math.atan2(-(right[1] - left[1]), right[0] - left[0]) * 180 / Math.PI;
  b.at([left[0], Y, left[1]], turn, () => {
    s.box([0, -.1, -.1], [wide, foot, .02], { scan: 'tile-worn', tint: seed % 2 ? [.8, .84, .74] : [.95, .82, .66], wet: .6, grime: .7 }, { skip: 'yz' }); s.box([-.04, foot, -.1], [wide + .04, foot + .2, .26], RED, { bevel: .03 }); s.box([0, -.1, .02], [wide, .32, .09], KERB, { bevel: .02 });
    for (const x of [wide * .21, wide * .79]) { s.tube([[x, 3.1, .02], [x, 3.16, .6]], .02, { scan: 'metal-green', tint: [.35, .5, .45], wet: .8, grime: .6 }, 5); s.lamp({ at: [x, 2.9, .75], colour: WARM, power: 16, reach: 7, kind: 'lamp' }); }
    b.draw('board', [wide / 2, 1.9, .05], 0, { seed: seed + 200, wide: Math.min(3, wide - 1), high: 1, sign, open: true }); for (const x of wide > 8 ? [1.3, wide - 1.4] : []) b.draw('shutter', [x, .02, .04], 0, { seed: seed + 210, wide: 1.7, high: 2.3 });
  });
  facade(b, { left, right, from: Y + foot + .2, top, seed: 1500 + seed * 7, reach: .8 });
}
// A quarter's parking place is one metre across and two deep. The kit
// draws the load along x, with the origin midway between the wheels.
// Turn the shafts into the long axis and allow for the grip beyond them.
export function parked(s: Shape, at: V3, turn: number, seed: number, far = false): void {
  const load = (['baskets', 'cartons', 'crates', 'sacks'] as const)[seed % 4];
  s.at(at, turn, () => s.at([0, 0, -.154], -90, () => handcart(s, { seed, load, parked: true, far })));
}

export function quarter(q: Quarter): { edge: Drop; stood(): Solid[]; ground(): Solid[]; shapes: Shapes } {
  const Y = q.y, edge = drop(q.rails, [], [], Y);
  /** what is solid of a thing `back` metres before its place */
  const stands = ([w, d, h]: readonly number[], x: number, z: number, turn: number, back = 0): Solid => { const t = turn * Math.PI / 180; return { tone: 'wall', x: x + Math.sin(t) * back, y: Y + h! / 2, z: z + Math.cos(t) * back, hx: w! * .46, hy: h! / 2, hz: d! * .46, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; };
  const stood = (): Solid[] => [
    ...q.goods.map(([part, x, z, turn]) => stands(PARTS[part].size, x, z, turn, part.startsWith('stall') ? PARTS.stall.size[1] / 2 : 0)), ...q.benches.map(([x, z, turn]) => stands(WEST_MARKET['market-bench'].size, x, z, turn)), ...q.things.map(([name, x, z, turn]) => stands(WEST_MARKET[name].size, x, z, turn)),
    ...q.lamps.map(([x, z]): Solid => ({ tone: 'wall', x, y: Y + 1.6, z, hx: .12, hy: 1.6, hz: .12 })), ...q.also?.() ?? [],
  ];
  const fronts = (): Solid[] => q.plan.fronts.flatMap((f) => {
    const [ax, az] = f.left, [bx, bz] = f.right, long = Math.hypot(bx - ax, bz - az), t = turnOf(f) * Math.PI / 180, c = Math.cos(t), n = Math.sin(t), rot = { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) };
    /** along the front from its left end, up, and out of it (below 0: behind it) */
    const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tone: Solid['tone'] = 'wall'): Solid => { const x = (x0 + x1) / 2, z = (z0 + z1) / 2; return { tone, x: ax + c * x + n * z, y: Y + (y0 + y1) / 2, z: az - n * x + c * z, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, hz: (z1 - z0) / 2, rot }; };
    if (f.ground !== 'shops') return [box(0, long, -.4, 3, -.3, 0)]; const D = 1.4;
    return [box(0, long, -.4, .02, -D, .05, 'floor'), box(0, long, -.4, 3, -D - .3, -D), box(-.15, .15, -.4, 3, -D, -.05), box(long - .15, long + .15, -.4, 3, -D, -.05), ...f.doors.filter((d) => !d.open).map((d) => { const a = d.at - d.wide / 2, b = d.at + d.wide / 2;
      // (behind a shut door, and between it and the side wall next to it, all is solid: a niche of 70 cm was left there, in which a fight held him for five minutes)
      return box(a < 1.2 ? 0 : a, long - b < 1.2 ? long : b, 0, d.high, -D, -.02); })];
  });
  const ground = (): Solid[] => [...floorsOf(q.ground, Y), ...floorsOf(q.bare ?? [], Y), ...(q.alone ? fronts() : []), ...edge.solids(), ...stood()];
  const shapes: Shapes = () => {
    const { look, solids, lamps, prints } = streetShapes(q.plan, (b) => {
      const s = b.walls; edge.kerb(s); q.more?.(b); q.ends.forEach((e, i) => { end(b, e, Y, i); }); for (const [x, z, turn] of q.lamps) s.at([x, Y, z], turn, () => yardLamp(s));
      for (const [part, x, z, turn, seed] of q.goods) {
        if (part === 'cart') { parked(s, [x, Y, z], turn, seed); continue; }
        b.draw(part, [x, Y, z], turn, { seed, ...(part === 'stall' ? { wide: 2.6, out: 1.05 } : part === 'pot' ? { high: .8 } : {}) });
      }
      for (const [i, [ax, az, bx, bz, up]] of q.lines.entries()) lanterns(s, [ax, Y + up, az], [bx, Y + up + .2, bz], { seed: 120 + i, count: Math.max(3, Math.round(Math.hypot(bx - ax, bz - az) / 1.35)) });
    });
    // (every second lit sign lights the street as well: the lanterns and the posts do the rest. And tiled walls glared under their lamps)
    let n = 0; const few = lamps.filter((l) => l.kind === 'lamp' || l.kind === 'room' || n++ % 2 === 0); for (const l of few) if (l.kind === 'lamp' && l.power < 24) l.power *= .7; slabs(look.wet, q.ground, Y);
    return { look, prints, solids, lamps: few, ground: { solids: [...ground(), ...solids.map((w): Solid => ({ ...w, tone: 'wall' }))] } };
  };
  return { edge, stood, ground, shapes };
}
export const post = (x: number, z: number, Y: number, half: number, high: number): Solid => ({ tone: 'wall', x, y: Y + high / 2, z, hx: half, hy: high / 2, hz: half });

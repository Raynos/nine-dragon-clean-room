// The street kit's parts (rows L12, L23, L24, L10): everything that hangs on a house or stands before it, each by one line.
//
//   const b = new Block();
//   b.walls.box(...);                                                       // walls are drawn as ever, into a plain Shape
//   b.hang('balcony', [4, 6.2, 0], 0, { seed: 12, wide: 2.4 });             // where, turned how far (degrees), and what is special about it
//   b.hang('stall', [9, 0, 0], 0, { seed: 5, out: .7 });                    // false if it would stand out farther than that; roomOf() says how far
//   const baked = bake(b);  const blocks = await Blocks.open(...); blocks.add('a', baked, [0, 0, 0]);      (blocks.ts)
//
// The origin of a part is on the wall, its middle, and +z is the street; PARTS[name] says where exactly, how big it is and between what
// widths it may be asked for. No part takes a distance: a block is made once, as for somebody who stands before it, and gets thinner by
// itself the farther off it is (src/look/far/hand-over.ts). All of a block that has one surface is one mesh.
// What each part costs: COSTS.md, made by `node tools/look/kit-costs.mjs`.
import { SELLS, TRADES, banner, front, lanterns, shopBoard, signShape, signStack, type Trade } from '../doors/fronts';
import { doorway, type Swing } from '../doors/doors';
import { aerial, airBox, cage, homeBalcony, leanTo, tank } from '../doors/hanging';
import { awning, awningFrame, type AwningCloth } from '../green/awning';
import { Rock, cliff } from '../green/cliff';
import { bananas, type Heaped } from '../green/goods';
import { Green } from '../green/green';
import { bougainvillea, climber, leafPot } from '../green/plants';
import { line, poles } from '../green/washing';
import { pier, pipes, window } from '../parts/parts';
import { Shape, type V3 } from '../parts/shape';
import { dice } from '../stand/street';
import { LEAST, Rough, between, pick } from '../things/make';
import { awningDown, awningOf, fishTank, grille, grilleFrame, hose, ice, lampPost, marketSign, shards, shutter, stallDown } from './wreck';
import { basket, carton, cliffRail, gasBottle, handcart, plasticCrate, stack, stall } from '../things/market';

export interface Ask {
  /** Real depth behind the front before the counter back or closed leaf. */ recess?: number;
  seed: number; /** metres along the wall, held between what the part allows */ wide?: number; /** metres up or down, for what has a height of its own: a door's hole, a pipe's length, how far a climber hangs */ high?: number;
  /** lit, and open where one can go in. Shut and dark if left out */ open?: boolean; /** what a shop sells */ trade?: Trade; /** an awning's cloth, and how far it stands out from the wall: 2.3 to 2.8 m by its seed if left out */ cloth?: AwningCloth; reach?: number; /** the other end of a line or of lanterns, from the part's own place */ to?: V3; /** which board: an id out of src/look/signs.ts */ sign?: string;
  /** a whole stall: its table alone, .74 m high, for goods that somebody else lays on it */ bare?: boolean; /** round fruit in a single tray (true), along the front row, or covering the whole counter */ pieces?: boolean | 'front' | 'whole'; /** Handwritten price cards on bamboo sticks */ priced?: boolean; /** a broken stall: what lies in it; its seed says if left out */ sells?: Heaped;
  /** it may stand out no farther than this from the wall under HEAD (m). What cannot is not drawn, and `hang` says false */ out?: number;
}
/** a stall keeps its table's edge .1 m inside what it may stand out */
const deepOf = (o: Ask): number => Math.min(.95, Math.max(.45, (o.out ?? 1.05) - .1));
/** the way must be free up to here (m over the ground), and what is lower than SILL one walks over */
export const HEAD = 2.3, SILL = .08;
export interface Part {
  /** where its origin is, in words */ from: string; /** wide, deep, high (m) if nothing is asked */ size: V3; /** the least and most `wide` */ wide?: readonly [number, number]; draw(b: Block, o: Ask & { wide: number }, high: number): void | Swing[];
}
const SIGNS = ['pharmacy', 'herbal', 'wanhinglung', 'store', 'electric', 'restaurant', 'tea'] as const;

export const PARTS = {
  // in a hole of the wall
  door: { from: 'lower middle of the hole', size: [1.2, .3, 2.5], wide: [1.1, 2.4], draw: (b, o) => doorway(b.walls, { seed: o.seed, open: !!o.open, wide: o.wide, high: o.high, hall: true, clear: !!o.open, recess:o.recess }) },
  shop: { from: 'lower middle of the hole', size: [3.6, 1.4, 2.6], wide: [2, 6], draw: (b, o) => front(b.walls, { seed: o.seed, open: !!o.open, wide: o.wide, high: o.high, trade: o.trade, deep:o.recess }) },
  window: { from: 'lower middle of the hole, which is .16 m deep', size: [1.4, .3, 1.3], wide: [.6, 3], draw: (b, o) => { const r = dice(o.seed * 31 + 7), tall = o.high ?? 1.3; window(b.walls, { at: [-o.wide / 2, 0], wide: o.wide, tall, lit: o.open ? between(r, .5, 1.6) : 0, room: Math.floor(r() * 4), tint: pick(r, [[1.2, 1.25, 1.15], [.9, 1.3, 1.1], [1.6, 1.5, 1.35], [.7, .9, 1.1]] as const) }); } },
  // on the wall
  cage: { from: 'lower middle of the window it is before', size: [1.6, .55, 1.5], wide: [.8, 3], draw: (b, o) => cage(b.walls, { seed: o.seed, wide: o.wide, tall: o.high ?? 1.5, leaves: b.leaves }) },
  roof: { from: 'middle of its upper edge', size: [2.4, 1, .5], wide: [1, 5], draw: (b, o) => leanTo(b.walls, { seed: o.seed, wide: o.wide, leaves: b.leaves }) },
  balcony: { from: 'middle of its floor at the wall', size: [2.6, 1.1, 2.2], wide: [1.4, 5], draw: (b, o) => homeBalcony(b.walls, { seed: o.seed, wide: o.wide, leaves: b.leaves }) },
  cooler: { from: 'lower middle', size: [.85, .45, .6], draw: (b, o) => airBox(b.walls, { seed: o.seed }) },
  pipes: { from: 'its lower end', size: [.4, .15, 3], draw: (b, o) => { const r = dice(o.seed * 17 + 3); pipes(b.walls, { from: 0, to: o.high ?? 3, count: 1 + Math.floor(r() * 3), radius: between(r, .035, .07) }); } },
  board: { from: 'lower middle', size: [3.6, .15, .66], wide: [1.5, 6], draw: (b, o) => shopBoard(b.walls, o.sign ?? SELLS[o.trade ?? TRADES[(o.seed * 3) % TRADES.length]!].word, { wide: o.wide, seed: o.seed, tall: o.high ?? .66, lit: !!o.open }) },
  sign: { from: 'middle of the arm at the wall; the board hangs out over the street', size: [.2, 1.2, 1.6], draw: (b, o) => { const id = o.sign ?? SIGNS[o.seed % SIGNS.length]!, tall = o.high ?? 1.6; signStack(b.walls, [{ id, tall, wide: tall * signShape(id) }], { seed: o.seed }); } },
  banner: { from: 'middle of the arm at the wall', size: [.1, .9, 2.2], draw: (b, o) => [banner(b.walls, o.sign ?? 'wanhinglung', { seed: o.seed, long: o.high ?? 2.2 })] },
  awning: { from: 'middle of its upper edge; its poles reach down to the ground of the block', size: [3.9, 2.6, 1.4], wide: [2, 5], draw: (b, o, high) => { const q = awningOf(o); awning(b.awnings, q); awningFrame(b.walls, { ...q, high }); } },
  awningDown: { from: 'as the awning: middle of its upper edge', size: [3.9, 2.9, 3.1], wide: [2, 5], draw: (b, o, high) => awningDown(b.walls, b.awnings, { ...o, high }) },
  washing: { from: 'where the poles leave the wall', size: [2.6, 1, 1.4], wide: [1.6, 4], draw: (b, o, high) => poles(b.washing, b.walls, { seed: o.seed, wide: o.wide, out: .9, near: b.distant || high > 6 ? 0 : 1, rows: 1 + o.seed % 2 }) },
  line: { from: 'one end; `to` is the other', size: [6, .4, 1.2], draw: (b, o) => line(b.washing, b.walls, [0, 0, 0], o.to ?? [6, .3, 0], { seed: o.seed, near: b.distant ? 0 : 1 }) },
  lanterns: { from: 'one end; `to` is the other', size: [6, .4, .8], draw: (b, o) => lanterns(b.walls, [0, 0, 0], o.to ?? [6, .3, 0], { seed: o.seed, lit: !!o.open }) },
  climber: { from: 'middle of the edge it hangs over', size: [3, .7, 2.2], wide: [1, 6], draw: (b, o, high) => climber(b.leaves, { seed: o.seed, wide: o.wide, drop: o.high ?? 2.2, near: b.distant || high > 5 ? 0 : 1, flowers: o.seed % 3 ? 0 : .4 }) },
  // on a roof or a ledge
  cistern: { from: 'middle of its foot', size: [1.4, 1.4, 1.8], draw: (b, o) => tank(b.walls, { seed: o.seed }) },
  aerial: { from: 'its foot', size: [1.2, 1.2, 2.4], draw: (b, o) => aerial(b.walls, { seed: o.seed }) },
  pot: { from: 'middle of its foot', size: [.5, .5, .6], draw: (b, o, high) => (o.seed % 4 ? leafPot : bougainvillea)(b.leaves, b.walls, { seed: o.seed, size: o.high ?? .55, near: b.distant || high > 5 ? 0 : 1 }) },
  rail: { from: 'middle of its foot', size: [4, .15, 1.1], wide: [1, 12], draw: (b, o) => cliffRail(b.walls, { seed: o.seed, long: o.wide }) },
  // on the ground
  stall: { from: 'middle of its back, on the ground', size: [2.7, 1, 1.1], wide: [1.6, 4], draw: (b, o) => { const deep = deepOf(o); b.at([0, 0, deep / 2], 0, () => stall(b.walls, { seed: o.seed, wide: o.wide, deep, near: 1, bare: o.bare, pieces: o.pieces, priced: o.priced }, b.goods)); } },
  stallDown: { from: 'as the stall: middle of its back, on the ground', size: [2.7, 1, .7], wide: [1.6, 4], draw: (b, o) => stallDown(b.walls, b.goods, { seed: o.seed, wide: o.wide, deep: deepOf(o), sells: o.sells }) },
  stallIce: { from: 'the same; the one he falls into: ice, fish and red glass', size: [2.7, 1, .7], wide: [1.6, 4], draw: (b, o) => stallDown(b.walls, b.goods, { seed: o.seed, wide: o.wide, deep: deepOf(o), ice: true }) },
  basket: { from: 'its middle, on the ground', size: [.56, .56, .4], draw: (b, o) => basket(b.walls, { seed: o.seed, full: (['garlic', 'oranges', 'mangoes', 'greens', 'lid'] as const)[o.seed % 5], near: 1 }, b.goods) },
  bananas: { from: 'the cord they hang on', size: [.4, .4, .7], draw: (b, o) => bananas(b.goods, { seed: o.seed, near: 1 }) },
  crates: { from: 'its middle, on the ground', size: [.6, .5, 1.2], draw: (b, o) => stack(b.walls, (['crates', 'bottles', 'mixed'] as const)[o.seed % 3]!, { seed: o.seed, count: 3 + o.seed % 3 }) },
  crate: { from: 'its middle, on the ground', size: [.55, .4, .32], draw: (b, o) => plasticCrate(b.walls, { seed: o.seed }) },
  carton: { from: 'its middle, on the ground', size: [.5, .4, .4], draw: (b, o) => carton(b.walls, { seed: o.seed }) },
  gas: { from: 'its middle, on the ground', size: [.32, .32, 1.1], draw: (b, o) => gasBottle(b.walls, { seed: o.seed }) },
  cart: { from: 'its middle, on the ground', size: [1, 2, 1.3], draw: (b, o) => handcart(b.walls, { seed: o.seed, load: (['baskets', 'cartons', 'crates', 'sacks'] as const)[o.seed % 4] }) },
  // the night market of mission 1 (wreck.ts)
  lampPost: { from: 'its foot; the lamp hangs over +z', size: [.55, .9, 3.5], draw: (b, o) => lampPost(b.walls, { seed: o.seed, lit: !!o.open }) },
  grille: { from: 'lower middle, shut; it comes down as one piece', size: [4, .1, 2.8], wide: [1, 8], draw: (b, o) => grille(b.walls, { seed: o.seed, wide: o.wide, high: o.high ?? 2.8 }) },
  grilleFrame: { from: 'as the grille', size: [4, .35, 3.3], wide: [1, 8], draw: (b, o) => grilleFrame(b.walls, { seed: o.seed, wide: o.wide, high: o.high ?? 2.8 }) },
  shutter: { from: 'lower middle of the hole', size: [2.4, .2, 2.6], wide: [1.2, 6], draw: (b, o) => shutter(b.walls, { seed: o.seed, wide: o.wide, high: o.high ?? 2.6 }) },
  pillar: { from: 'middle of its foot', size: [.8, .8, 4], wide: [.4, 2], draw: (b, o) => pier(b.walls, { high: o.high ?? 4, wide: o.wide, deep: o.wide }) },
  marketSign: { from: 'its lower middle; its faces go to signFaces()', size: [3.4, .3, 1.7], draw: (b, o) => marketSign(b.walls, { seed: o.seed }) },
  marketSignDown: { from: 'the same, on the ground', size: [3.4, 2.4, 1], draw: (b, o) => marketSign(b.walls, { seed: o.seed, down: true }) },
  tank: { from: 'middle of its back, on the ground', size: [1.8, .75, 1.5], draw: (b, o) => fishTank(b.walls, { seed: o.seed, lit: !!o.open }) },
  tankDown: { from: 'as the tank', size: [1.8, 1.4, 1.5], draw: (b, o) => fishTank(b.walls, { seed: o.seed, lit: false, down: true }) },
  iceHeap: { from: 'middle of its back, on the ground', size: [1.6, 1, .35], wide: [.6, 3], draw: (b, o) => ice(b.walls, { seed: o.seed, wide: o.wide, deep: 1, high: o.high ?? .35 }) },
  iceLoose: { from: 'middle of its back, on the ground; a low heap with red glass, to lie in', size: [2, 1.6, .15], wide: [.6, 4], draw: (b, o) => ice(b.walls, { seed: o.seed, wide: o.wide, deep: Math.min(1.8, o.wide * .8), high: o.high ?? .1, red: true }) },
  shards: { from: 'their middle, on the ground', size: [1.6, 1.6, .02], wide: [.4, 4], draw: (b, o) => shards(b.walls, { seed: o.seed, wide: o.wide, red: true }) },
  hose: { from: 'the middle of its coil, on the ground; its end lies to +x', size: [3, .8, .1], wide: [1, 6], draw: (b, o) => hose(b.walls, { seed: o.seed, long: o.wide }) },
  // where no house stands
  rock: { from: 'middle of its foot, at the face of the wall', size: [12, 2, 20], wide: [4, 60], draw: (b, o) => cliff(b.rock, b.leaves, { seed: o.seed, wide: o.wide, high: o.high ?? 20, near: 1 }) },
} as const satisfies Record<string, Part>;
export type PartName = keyof typeof PARTS;
export const NAMES = Object.keys(PARTS) as PartName[];

/** 30 to 40 m of a street, or whatever loads and goes together */
export class Block {
  /** walls, floors, wood, tin and stone; the panes of glass, boards, bills and lamps of all parts lie in it too */
  readonly walls: Shape; readonly leaves = new Green(); readonly washing = new Green(); readonly awnings = new Green(); readonly goods = new Green(); readonly rock = new Rock();
  /** what may swing: `at` is in the block. It hangs still in the block's own mesh already */
  readonly swings: Swing[] = [];
  /** `plain`: for a street nobody walks in, seen from 12 m and more: what is thinner than 4 cm is not made at all */
  constructor(o: { plain?: boolean; /** how high its ground lies */ ground?: number } = {}) { this.walls = o.plain ? new Rough(LEAST.street) : new Shape(); this.ground = o.ground ?? 0; }
  private readonly ground: number;
  /** true: what is drawn from now on is never seen from nearer than 12 m (a roof, the far side of an opening): leaves and washing are made as for there */
  distant = false;
  /** Moves and turns all that is drawn inside */
  at(where: V3, turn: number, draw: () => void): void { [this.leaves, this.washing, this.awnings, this.goods, this.rock].reduce<() => void>((f, a) => () => a.at(where, turn, f), () => this.walls.at(where, turn, draw))(); }
  /** Draws a part. False, and nothing is drawn, if it would stand out farther than `o.out` */
  hang(name: PartName, where: V3, turn: number, o: Ask): boolean {
    if (o.out !== undefined && roomOf(name, o, where[1] - this.ground).out > o.out) return false; this.draw(name, where, turn, o); return true;
  }
  /** the same without asking whether it has room */
  draw(name: PartName, where: V3, turn: number, o: Ask): void {
    const part: Part = PARTS[name], [least, most] = part.wide ?? [part.size[0], part.size[0]], wide = Math.min(most, Math.max(least, o.wide ?? part.size[0]));
    this.at(where, turn, () => { for (const s of part.draw(this, { ...o, wide }, where[1] - this.ground) ?? []) { this.walls.at(s.at, 0, () => s.draw(this.walls)); const a = turn * Math.PI / 180, [x, y, z] = s.at; this.swings.push({ ...s, at: [where[0] + x * Math.cos(a) + z * Math.sin(a), where[1] + y, where[2] + z * Math.cos(a) - x * Math.sin(a)] }); } });
  }
  get triangles(): number { return this.walls.triangles + this.leaves.triangles + this.washing.triangles + this.awnings.triangles + this.goods.triangles + this.rock.triangles; }
}

export interface Room { /** how far it stands out from the wall (m) */ out: number; /** and how far to either side of its origin */ left: number; right: number }
/** The room a part takes of the way: what of it lies between SILL and HEAD over the ground when its origin hangs `high` over it. Measured on the part itself, before
 *  it is drawn in its place; all zero for what hangs higher. */
export function roomOf(name: PartName, o: Ask, high = 0): Room {
  const b = new Block(), room: Room = { out: 0, left: 0, right: 0 }; b.draw(name, [0, high, 0], 0, o);
  const see = (x: number, z: number): void => { room.out = Math.max(room.out, z); room.left = Math.max(room.left, -x); room.right = Math.max(room.right, x); };
  for (const s of [b.walls, b.leaves, b.washing, b.awnings, b.goods, b.rock]) { if (!s.triangles) continue; const g = s.build(), at = g.attributes.position!, idx = g.index!;
    for (let t = 0; t < idx.count; t++) { const i = idx.getX(t), j = idx.getX(t % 3 === 2 ? t - 2 : t + 1), y = at.getY(i), Y = at.getY(j); if (y > SILL && y < HEAD) see(at.getX(i), at.getZ(i));
      for (const cut of [SILL, HEAD]) if ((y - cut) * (Y - cut) < 0) { const k = (cut - y) / (Y - y); see(at.getX(i) + (at.getX(j) - at.getX(i)) * k, at.getZ(i) + (at.getZ(j) - at.getZ(i)) * k); } } }
  return room;
}

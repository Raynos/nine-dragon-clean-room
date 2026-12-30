// Makes the city's fronts into meshes, a piece at a time: in a worker (worker.ts), and by hand in a test. Three forms of the same bays:
//
//   flat(cell)    a cell of 64 m: every wall that somebody may see, with what stands out of it as plain boxes (middle.ts). From 45 m on, and until the others are there
//   far(tile)     a tile of 32 m: walls with holes in them, glass, and all parts in their cheap form (level 1)
//   near(tile)    a tile of 8 m: the same, as for somebody who stands before it (level 0)
//
// Each says which of its triangles belong to which smaller tile (`parts`), so that whoever shows the smaller one can leave those out of the larger.
import type { CellId } from '../core/space';
import { Block } from '../look/kit/block';
import { plain, whole, type Plain } from '../look/far/cells';
import { paneMesh } from '../look/parts/panes';
import { wallWith } from '../look/parts/parts';
import type { Board, Lamp, Paint } from '../look/parts/shape';
import { SCANS } from '../look/scans/scans';
import { p } from '../look/things/make';
import './kit';
import { fillerOf, hangerOf, inCity, jointOf, THICK, type Bay, type Front, type Gives, type Here, type Stand } from './form';
import { Middle, type Stuck } from './middle';
import { eavesOf } from './eaves';
import type { Passages } from './passages';
import { CityFronts, hash, keyOf, ofTower, washOf } from './plain';
import { doorOf, rockFront, seatOf, unpackRock } from './rock';

/** m: the edges of a tile seen from some way off, and of one right before him */
export const COARSE = 16, FINE = 8;
export type Tile = string; const tileOf = (size: number, [x, y, z]: readonly number[]): Tile => `${Math.floor(x! / size)} ${Math.floor(y! / size)} ${Math.floor(z! / size)}`;
/** the box of a tile: its low corner and its high one */
export const boxOf = (t: Tile, size: number): [number[], number[]] => { const at = t.split(' ').map((v) => Number(v) * size); return [at, at.map((v) => v + size)]; };
/** which of a mesh's numbers belong to a smaller tile: from where, and how many */
export type Parts = Record<Tile, readonly [number, number]>;
/** `parts`: each tile's stretch of the index. `fine`: the stretch of its small parts; those of a room built on to a wall go by its tile's name with a + before it, for they stay when the tile's nearer form comes in */
export interface Flat { attrs: Plain; parts: Parts; fine: Parts; /** the bars, by the same tiles, if there are any */ bars?: Omit<Flat, 'bars'> }
/** what of the boxes is no wall with bays (src/page/cells.ts, joinMesh), and the colour of each corner, 0xrrggbb */
export interface Rest { /** rooms built on to the walls (middle.ts) */ stuck?: readonly Stuck[]; pos: Float32Array; nrm: Int8Array; tone: Uint8Array; index: Uint32Array; rgb: Uint32Array }
/** a house that stands: its key (plain.ts, keyOf), its colour's number and that colour, 0xrrggbb */
export type Standing = readonly [key: string, tint: number, rgb: number];
const SKINS = ['walls', 'leaves', 'washing', 'awnings', 'goods'] as const;
export type SkinName = typeof SKINS[number];
export interface Made { /** the cells whose houses are in it */ cells: CellId[]; skins: Partial<Record<SkinName, Plain>>; panes?: Plain; boards: Board[]; lamps: Lamp[]; stands: Stand[]; /** the smaller tiles, only in a far one */ parts: { walls: Parts; panes: Parts; boards: Parts }; triangles: number }

const WALLS = ['plaster-mossy', 'concrete-stained', 'concrete-cast', 'plaster-pink', 'concrete-stained', 'plaster-teal'] as const;
/** that colour (as light) on that scan */
function coat(scan: string, colour: readonly number[]): Paint { const { mean, lift = 1 } = SCANS.find((s) => s.id === scan)! as { mean: number[]; lift?: number }; return p(scan, colour.map((v, i) => Math.min(2, v / (mean[i]! * lift))) as unknown as [number, number, number], { grime: .8, wet: .3 }); }
const BOARDS = p('wood-dark', [1.1, 1, .9], { grime: .7, wet: .3 });
/** the frames that stand before a wall without holes */ const FRAME = p('metal-sheet', [.55, .55, .55], { wet: .5, grime: 1 });
/** what the windows in the rock sit in */ const SEAT = { stone: p('concrete-stained', [1.15, 1.12, 1.05], { wet: .25, grime: .35 }), wood: p('wood-planks', [1.5, 1.5, 1.6], { wet: .2, grime: .45 }), moss: p('plaster-mossy', [.3, .42, .1], { grime: .3 }), cut: p('rock-dark', [1, 1, 1.05], { wet: .2, grime: .3 }), rock: p('rock-dark', [1.9, 2, 2], { wet: .1, grime: .2 }), iron: p('metal-flaking', [.9, .8, .7], { grime: .5 }), leaf: (dye: readonly [number, number, number]): Paint => p('plaster-teal', [dye[0] / .25, dye[1] / .38, dye[2] / .36], { grime: .4 }) };
interface Placed { f: Front; b: Bay; cell: CellId; rgb: number }

export class Maker {
  private readonly there = new Map<CellId, Map<string, Standing>>(); private readonly kept = new Map<CellId, Placed[]>();
  constructor(private readonly city: Pick<CityFronts, 'in'>, private readonly phone = false, private readonly doors?: Passages) {}
  /** these houses of a cell stand now; the others have gone, or a district has its own there */
  stands(cell: CellId, houses: readonly Standing[]): void { this.there.set(cell, new Map(houses.map((h) => [h[0], h]))); this.kept.delete(cell); }
  /** (some forty cells at most are kept: the bays of all of them take 100 MB) */
  private in(cell: CellId): Placed[] {
    let l = this.kept.get(cell); if (l) return l; const there = this.there.get(cell); l = there ? this.city.in(cell).flatMap((f) => { const h = there.get(keyOf(f)); return h ? (this.doors?.bays(f) ?? f.bays).map((b) => ({ f, b, cell, rgb: h[2] })) : []; }) : [];
    if (this.kept.size > 40) this.kept.delete(this.kept.keys().next().value!); this.kept.set(cell, l); return l;
  }
  private static at({ f, b }: Placed): readonly [number, number, number] { return inCity(f, [b.x + b.wide / 2, b.y + b.high / 2, 0]); }
  eaves(cell: CellId): Float32Array<ArrayBuffer> { return eavesOf(this.in(cell), this.phone); }
  /** the bays in a tile, out of the cell it lies in and those beside it: a long house reaches over */
  private tile(t: Tile, size: number): Placed[] {
    const [x, y, z] = boxOf(t, size)[0].map((v) => Math.floor(v / 64)) as [number, number, number], out: Placed[] = [], n = [-1, 0, 1];
    for (const i of n) for (const j of n) for (const k of n) for (const q of this.in(`${x + 4 + i},${y + j},${z + 4 + k}`)) if (tileOf(size, Maker.at(q)) === t) out.push(q);
    return out;
  }

  /** The fronts of a cell's houses from some way off, and what else there is of their boxes (`rest`: tops and undersides, with a colour for each corner), which belongs to no tile */
  flat(cell: CellId, at: readonly [number, number, number], rest?: Rest): Flat {
    const by = new Map<Tile, Placed[]>(); for (const q of this.in(cell)) { const t = tileOf(COARSE, Maker.at(q)), l = by.get(t); if (l) l.push(q); else by.set(t, [q]); }
    const m = new Middle(at), both = [m, m.bars!].map((q) => ({ q, parts: {} as Parts, small: {} as Record<Tile, [number, number]> })), { small } = both[0]!;
    for (const [t, l] of by) { const was = both.map(({ q }) => [q.length, q.smalls] as const); for (const { f, b, rgb } of l) m.bay(f, b, rgb, this.phone); both.forEach(({ q, parts, small: s }, i) => { const [from, little] = was[i]!; if (i && q.length === from && q.smalls === little) return; parts[t] = [from, q.length - from]; s[t] = [little, q.smalls - little]; }); }
    const built = new Map<Tile, Stuck[]>(); for (const q of rest?.stuck ?? []) { const t = `+${tileOf(COARSE, [q[0], q[1], q[2]])}`, l = built.get(t); if (l) l.push(q); else built.set(t, [q]); }
    for (const [t, l] of built) { const s = m.smalls; for (const q of l) m.block(q); small[t] = [s, m.smalls - s]; }
    if (rest) m.rest(rest.pos, rest.nrm, rest.tone, rest.index, (v) => rest.rgb[v]!); const [solid, bars] = both.map(({ q, parts, small: l }) => ({ attrs: q.done(), parts, fine: Object.fromEntries(Object.entries(l).map(([t, [s, n]]) => [t, [q.length + s, n] as const])) })) as [Flat, Flat];
    return { ...solid, ...(bars.attrs.index.length && { bars }) };
  }

  far(t: Tile): Made {
    const by = new Map<Tile, Placed[]>(); for (const q of this.tile(t, COARSE)) { const s = tileOf(FINE, Maker.at(q)), l = by.get(s); if (l) l.push(q); else by.set(s, [q]); } return this.made([...by], 1);
  }
  /** the windows in the rock, by the small tiles they lie in; the file's tiles, for whoever has to ask for them */
  private readonly rocks = new Map<Tile, Placed[]>();
  digs(file: Uint8Array): Tile[] { for (const h of unpackRock(file)) { const f = rockFront(h), q: Placed = { f, b: f.bays[0]!, cell: 'rock' as CellId, rgb: 0 }, t = tileOf(FINE, h.at), l = this.rocks.get(t); if (l) l.push(q); else this.rocks.set(t, [q]); } return [...this.rocks.keys()]; }
  dug(t: Tile): Made { return this.made([[t, this.rocks.get(t) ?? []]], 0); }
  near(t: Tile): Made { return this.made([[t, this.tile(t, FINE)]], 0); }

  private made(tiles: readonly (readonly [Tile, Placed[]])[], level: 0 | 1): Made {
    const block = new Block(), parts: Made['parts'] = { walls: {}, panes: {}, boards: {} }, cells = new Set<CellId>(), stands: Stand[] = [], s = block.walls;
    for (const [t, l] of tiles) {
      const w = s.triangles * 3, g = s.panes.length * 6, d = s.boards.length * 6;
      for (const q of l) { cells.add(q.cell); block.at(q.f.at, q.f.turn, () => { stands.push(...this.bay(block, q, level)); }); }
      parts.walls[t] = [w, s.triangles * 3 - w]; parts.panes[t] = [g, s.panes.length * 6 - g]; parts.boards[t] = [d, s.boards.length * 6 - d];
    }
    const skins: Made['skins'] = {}; for (const k of SKINS) if (block[k].triangles) skins[k] = plain(whole(block[k].build()));
    return { cells: [...cells], skins, ...(s.panes.length && { panes: plain(paneMesh(s.panes)) }), boards: [...s.boards], lamps: [...s.lamps], stands, parts, triangles: block.triangles + s.panes.length * 2 + s.boards.length * 2 };
  }

  /** one bay with its wall, its hole, what fills it and what hangs on it */
  private bay(block: Block, { f, b, rgb }: Placed, level: 0 | 1): Stand[] {
    const wall = f.wall ?? (b.dice ? coat(WALLS[Math.floor(hash(Math.round(b.dice.house * 1e6)) * WALLS.length)]!, washOf(b.dice.house, f.at[1] + b.y, rgb, ofTower(f.at[0], f.at[1] + b.y, f.at[2]))) : BOARDS), h = b.hole, hole = h && ([b.x + h.x, b.y + h.y, b.x + h.x + h.wide, b.y + h.y + h.high] as const), stands: Stand[] = [];
    const o = f.before ?? 0; if (!o) wallWith(block.walls, [b.x, b.y, b.x + b.wide, b.y + b.high], hole ? [hole] : [], wall, Math.min(b.reveal ?? THICK, level ? .14 : THICK));
    // (floors are laid by eye: a wall that ends exactly at one lets the sky through under it)
    if (!o && (b.walk || b.y < .01)) block.walls.quad([b.x, b.y - .12, 0], [b.x + b.wide, b.y - .12, 0], [b.x + b.wide, b.y, 0], [b.x, b.y, 0], wall);
    if (f.rock && hole) { seatOf(hole, b.seed, block.walls, SEAT, f.rock); if (f.rock.door) doorOf(block.walls, hole, f.rock, SEAT); } else if (o && hole) { const [l, y, r, t] = hole; for (const e of [l - .1, r]) block.walls.box([e, y, -.02], [e + .1, t + .08, o], FRAME, { skip: 'z' }); block.walls.box([l, t, -.02], [r, t + .08, o], FRAME, { skip: 'zxX' }); }
    const here: Here = { level, deep: b.deep ?? f.deep, out: f.reach, up: b.y, street: !!b.walk, phone: this.phone, wall, ...(f.rock && { seat: true as const }) }, takes = (g: Gives | void): void => { if (g?.stands) stands.push(...g.stands); };
    // (a part that breaks leaves its bay empty, and says so once: the others still stand)
    const tries = (what: string, draw: () => void): void => { try { draw(); } catch (e) { if (!TOLD.has(what)) { TOLD.add(what); console.error(`a front's ${what} could not be drawn (${f.id}):`, e); } } };
    if (b.fill.is !== 'wall') tries(b.fill.is, () => { const [x, y] = jointOf(b); block.at([x, y, o + (b.reveal === undefined ? 0 : Math.max(0, .173 - b.reveal))], 0, () => { takes(fillerOf(b.fill.is)?.(block, b.fill, b, here)); }); });
    for (const it of b.hung) tries(it.is, () => { block.at([b.x + b.wide / 2 + it.x, b.y + it.y, 0], 0, () => { takes(hangerOf(it.is)?.(block, it, b, here)); }); });
    return stands;
  }
}
const TOLD = new Set<string>();

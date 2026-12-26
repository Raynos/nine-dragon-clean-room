// Who draws which kind of the city's parts (src/page/kinds.ts) in place of its plain boxes. What nobody has signed for is drawn as ever; what he bumps into is always the plain boxes.
//
// A file in src/zone/city/painters/, one for each lane or more, and nothing else has to be changed:
//
//   import { paints } from '../painted';
//   export default paints({ kinds: ['awning', 'tent'], opens: (site) => new Awnings(site) });
//
// What `opens` gives back is told of every cell (64 m) that holds any of its kinds:
//   stands(id, parts)   these stand in it now: said for every cell at the start, and again whenever a district or a mission has taken some away or given them back. It replaces what was said before
//   near(id, yes)       yes: the plain city is drawn from near by there and has left these kinds out. No: that cell is far off. Painted parts (rows and bars) are then not drawn by anybody, and
//                       never were; measured pieces are in the far picture, unless `far` says that the painter draws them there as well
//   draw(eye, dt)       once a picture; end() when he leaves the city
// So: near forms where near(id) is yes, middle and far ones wherever the painter likes. A painter that throws is taken out, and its kinds are plain boxes again.
// `?painted=no` shows the city without any of it, for a picture before and after.
import type * as THREE from 'three/webgpu';
import type { Wear } from '../../../pages/one/stage';
import type { Quat } from '../../core/physics';
import type { Solid } from '../../core/place';
import { cellOf, type CellId } from '../../core/space';
import type { DrawnFile } from '../../page/drawn';
import { kindAt, KINDS, numberOf, sortCity, type Kind } from '../../page/kinds';
import { INDOORS } from '../../page/pieces';
import { TURNED } from '../../things/turned';

/** One thing. Its place, size and turn are those of its largest box: the counter of a stall, the top of a table. A bar lies along its own x */
export interface Part {
  /** the same on every visit, and whatever else the districts hide: for the dice. (Of a measured piece only as long as no piece before it goes) */ no: number; kind: Kind; cell: CellId; x: number; y: number; z: number; /** m, along its own x, y and z */ l: number; h: number; w: number;
  /** how it is turned: about the upright (radians), and all of it if it leans */ yaw: number; rot?: Quat; /** its paint, 0xrrggbb as the city's file has it */ tint: number; /** what it is made of: 0 concrete, 3 tin, 14 cloth … (pages/city/look.ts) */ surface: number;
  /** all its boxes, the largest first, and the paint of each */ boxes: readonly Solid[]; dyes: readonly number[];
}
export interface Site {
  scene: THREE.Scene; renderer: THREE.WebGPURenderer; camera: THREE.PerspectiveCamera; phone: boolean; /** the scans, the dirt and the rooms, on the chip already */ wear: Wear;
  /** the districts' own material of scans, in their lamps and their sun; and the same light for a material of one's own. Without it a material has the plain city's light, if it is in the scene when `opens` ends */ skin: THREE.Material; /** what the plain city itself is drawn with (attributes as src/page/draw.ts toGeometry makes them): for a wall that is to look as today, between one's own forms and the edge of the cell */ plain: THREE.Material; /** the city's paints, 0xrrggbb: a box has their number (`Paint.tint`) */ palette?: readonly number[]; lit<M extends THREE.Material>(m: M): M;
}
export interface Painter { stands(id: CellId, parts: readonly Part[]): void; near(id: CellId, yes: boolean): void; draw?(eye: THREE.Vector3, dt: number): void; end?(): void }
export interface Signed { kinds: readonly Kind[]; /** it draws measured pieces from afar too: they go out of the far picture */ far?: true; /** it only lays something over them: the plain boxes stay, and others may lay something over them as well */ over?: true; opens(site: Site): Painter | Promise<Painter> }
export const paints = (s: Signed): Signed => s;

/** every painter there is, by its file. A kind that two have signed for is a mistake, said at once */
const FILES = import.meta.glob<Signed>('./painters/*.ts', { import: 'default' });
export function both(all: readonly Signed[]): Kind[] { const had = new Set<Kind>(), twice = new Set<Kind>(); for (const { kinds, over } of all) if (!over) for (const k of kinds) (had.has(k) ? twice : had).add(k); return [...twice]; }
export async function signed(): Promise<Signed[]> {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('painted') === 'no') return [];
  const all = await Promise.all(Object.values(FILES).map((f) => f())), twice = both(all); if (twice.length) throw new Error(`two painters draw the same: ${twice.join(', ')}`); return all;
}

const partOf = (kind: Kind, no: number, boxes: Solid[], palette: readonly number[]): Part => {
  const b = boxes.sort((p, q) => q.hx * q.hy * q.hz - p.hx * p.hy * p.hz)[0]!, q = b.rot, as = b.paint?.as ?? 16, dye = (s: Solid): number => palette[s.paint?.tint ?? 0] ?? 0x999999;
  return { no, kind, cell: cellOf(b.x, b.y, b.z), x: b.x, y: b.y, z: b.z, l: b.hx * 2, h: b.hy * 2, w: b.hz * 2, yaw: (q ? Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y)) : 0) + (TURNED.has(no) ? Math.PI : 0), ...(q && Math.abs(q.x) + Math.abs(q.z) > 1e-6 ? { rot: q } : {}), tint: dye(b), surface: as >= 64 ? 1 : Math.max(0, as - 16) % INDOORS, boxes, dyes: boxes.map(dye) };
};
type City = { drawn: Pick<DrawnFile, 'rows' | 'bars' | 'was'>; palette?: readonly number[] };
/** what the ground (stream.ts) lends: is this part there now, and make these cells anew */
interface Ground { there(id: CellId): (b: Solid) => boolean; again(cells: Iterable<CellId>, far: boolean): void }

export class Painted {
  /** by the number of a kind: 0 plain, 1 painted near by, 2 painted from afar as well */ private readonly how = new Uint8Array(KINDS.length); private readonly by: { is: Painter; of: Signed; cells: Map<CellId, Part[]> }[] = []; private readonly in = new Set<CellId>(); private ended = false;
  private readonly kind: Uint8Array;
  constructor(city: City, solids: readonly Solid[], private readonly ground: Ground, private readonly all: readonly Signed[]) {
    const sorted = sortCity(city.drawn, solids), wanted = new Set(all.flatMap((s) => s.kinds)), groups = new Map<number, Solid[]>(), { rows, bars, was } = city.drawn, now = rows.length + bars.length, steady = (i: number): number => (!was ? i : i < now ? was.no[i]! : was.all + i - now); this.kind = sorted.kind;
    for (const s of solids) if (s.nth !== undefined && wanted.has(kindAt(sorted, s.nth))) { const h = sorted.head[s.nth]!, g = groups.get(h); if (g) g.push(s); else groups.set(h, [s]); }
    for (const [no, boxes] of groups) { const p = partOf(kindAt(sorted, no), steady(no), boxes, city.palette ?? []), l = this.parts.get(p.kind); if (l) l.push(p); else this.parts.set(p.kind, [p]); }
  }
  private readonly parts = new Map<Kind, Part[]>();
  /** is this box drawn by a painter, so that the plain city leaves it out? `far`: in the far picture */
  takes(b: Solid, far = false): boolean { return b.nth !== undefined && this.how[this.kind[b.nth]!]! > (far ? 1 : 0); }
  /** Each comes in when it is ready, in no order; until then its kinds are the plain boxes */
  async opens(site: Site): Promise<void> {
    await Promise.all(this.all.map(async (of) => {
      let is: Painter; try { is = await of.opens(site); } catch (e) { console.warn(`${of.kinds.join(', ')}: not painted, the plain boxes stay:`, e); return; } if (this.ended) { is.end?.(); return; }
      const cells = new Map<CellId, Part[]>(), one = { is, of, cells }; for (const k of of.kinds) for (const p of this.parts.get(k) ?? []) { const l = cells.get(p.cell); if (l) l.push(p); else cells.set(p.cell, [p]); }
      this.by.push(one); if (!of.over) for (const k of of.kinds) this.how[numberOf(k)] = of.far ? 2 : 1;
      this.asks(one, () => { for (const id of cells.keys()) { is.stands(id, this.now(one, id)); if (this.in.has(id)) is.near(id, true); } }); if (!of.over && this.by.includes(one)) this.ground.again(this.touched(one), !!of.far);
    }));
  }
  /** the cells in which one of its boxes lies: a long one reaches out of its own */
  private touched({ cells }: { cells: Map<CellId, Part[]> }): Set<CellId> { const out = new Set<CellId>(cells.keys()); for (const l of cells.values()) for (const p of l) for (const b of p.boxes) { out.add(cellOf(b.x, b.y, b.z)); if (!b.rot) for (const s of [-1, 1]) { out.add(cellOf(b.x + s * b.hx, b.y, b.z)); out.add(cellOf(b.x, b.y + s * b.hy, b.z)); out.add(cellOf(b.x, b.y, b.z + s * b.hz)); } } return out; }
  private now({ cells }: { cells: Map<CellId, Part[]> }, id: CellId): Part[] { const there = this.ground.there(id); return (cells.get(id) ?? []).filter((p) => there(p.boxes[0]!)); }
  private asks(one: Painted['by'][number], what: () => void): void { try { what(); } catch (e) { console.warn(`${one.of.kinds.join(', ')}: its painter broke, the plain boxes are back:`, e); this.by.splice(this.by.indexOf(one), 1); if (!one.of.over) for (const k of one.of.kinds) this.how[numberOf(k)] = 0; try { one.is.end?.(); } catch { /* it is out anyway */ } if (!one.of.over) this.ground.again(this.touched(one), !!one.of.far); } }
  near(id: CellId, yes: boolean): void { if (yes) this.in.add(id); else this.in.delete(id); for (const one of [...this.by]) if (one.cells.has(id)) this.asks(one, () => { one.is.near(id, yes); }); }
  /** something in it has gone, or has come back */
  again(id: CellId): void { for (const one of [...this.by]) if (one.cells.has(id)) this.asks(one, () => { one.is.stands(id, this.now(one, id)); }); }
  draw(eye: THREE.Vector3, dt: number): void { for (const one of [...this.by]) if (one.is.draw) this.asks(one, () => { one.is.draw!(eye, dt); }); }
  end(): void { this.ended = true; for (const { is } of this.by.splice(0)) is.end?.(); }
}

// A built piece of the world as the hero meets it: solids in their cells, anchors, updrafts. What makes the
// pieces (the test course, later the generator) emits PlaceGeo; the renderer draws the same data.
import { AnchorIndex, type Anchor, type Vec } from './hook';
import { M } from '../metrics';
import type { BoxCol, Physics, TriCol, Veil } from './physics';
import type { RideSpec } from './rides';
import { boxesByCell, cellOf, cellsNear, type CellId } from './space';

export type Tone = 'floor' | 'wall' | 'pass' | 'fail';
export interface Solid extends BoxCol {
  tone: Tone;
  /** its number in the city's file (page/pieces.ts) */ piece?: number;
  /** it stands in a room that is cut out of a house, or is its wall: the cut leaves it alone (zone/city/cut.ts) */ inside?: true;
  /** seen and met only near by: left out of the far picture (page/drawn.ts) */ near?: true;
  /** its number among all of the city's parts, by which its kind is known (page/kinds.ts) */ nth?: number;
  /** what it is painted with, for a look that shows it (page/cells.ts, Mesh.paint) */ paint?: Paint;
}
/** `as`: how it is drawn, 8 to 127, whatever the look makes of it; `tint`: the number of its colour, 0 to 255; `pitch`: metres from window to window, on walls that have them; `board`: something is written on it, or it is a shop's front, so its corners say where on it a dot lies (src/page/cells.ts, `onBoard`) */
export interface Paint { as: number; tint: number; pitch?: number; board?: true }
/** an upright column of rising air. `keeps`: so thick that it holds an open umbrella near its middle until this far (m) under its top: nobody has to circle in it */
export interface Updraft {
  x: number; z: number; r: number; y0: number; y1: number; lift: number; keeps?: number;
  /** A column deep enough for a free dive and a full opening under load. */
  plunge?: boolean;
}
/** `turn`: about y; without it a label reads from +z */
export interface Label extends Vec { text: string; turn?: number }
export interface PlaceGeo { solids: Solid[]; /** drawn and not solid, and large enough to hide somebody (core/physics.ts, G_VEIL) */ veils?: Veil[]; anchors: Anchor[]; updrafts: Updraft[]; labels: Label[]; spawn: Vec; rides?: RideSpec[] }

/** one streaming cell of a place: what its source hands over */
export interface CellData { boxes: readonly BoxCol[]; veils?: readonly Veil[]; tris?: TriCol; anchors: readonly Anchor[]; /** every column that touches the cell */ updrafts: readonly Updraft[] }

/** a whole place cut into its cells */
export function cutPlace(geo: PlaceGeo): Map<CellId, CellData> {
  const cells = new Map<CellId, { boxes: BoxCol[]; veils?: Veil[]; anchors: Anchor[]; updrafts: Updraft[] }>();
  const at = (id: CellId) => { let c = cells.get(id); if (!c) cells.set(id, (c = { boxes: [], anchors: [], updrafts: [] })); return c; };
  for (const [id, boxes] of boxesByCell(geo.solids)) at(id).boxes = boxes;
  for (const [id, boxes] of boxesByCell(geo.veils ?? [])) at(id).veils = boxes;
  for (const a of geo.anchors) at(cellOf(a.x, a.y, a.z)).anchors.push(a);
  for (const u of geo.updrafts) {
    const s = M.cellSize, ids = new Set<CellId>();
    for (let y = u.y0; y < u.y1 + s; y += s) for (const id of cellsNear(u.x, Math.min(y, u.y1), u.z, u.r)) ids.add(id);
    for (const id of ids) at(id).updrafts.push(u);
  }
  return cells;
}

/** The cells the hero can meet now. Give it a geo and they are all there at once; else core/stream.ts fills it. */
export class Place {
  readonly anchors = new AnchorIndex();
  private updrafts = new Map<CellId, readonly Updraft[]>();
  private readonly localDrafts = new Map<string, Updraft>();

  constructor(readonly phys: Physics, geo?: PlaceGeo) {
    if (!geo) return;
    for (const [id, data] of cutPlace(geo)) this.addCell(id, data);
    phys.refreshQueries();
  }
  /** queries see it after the next step of the world */
  addCell(id: CellId, data: CellData): void {
    for (const _ of this.adding(id, data, Infinity));
  }
  /** The same, `step` solids at a time (Physics.addingCell); it is there when it has run to its end */
  *adding(id: CellId, data: CellData, step: number): Generator<void> {
    yield* this.phys.addingCell(id, data, step);
    if (!this.phys.hasCell(id)) return;
    this.anchors.add(data.anchors.filter((a) => !a.of || !this.phys.isGone(a.of)));
    if (data.updrafts.length) this.updrafts.set(id, data.updrafts);
  }
  /** `slowly`: see Physics.removeCell */
  removeCell(id: CellId, slowly = false): void {
    this.phys.removeCell(id, slowly);
    this.anchors.removeCell(id);
    this.updrafts.delete(id);
  }

  /** A building is gone, with all that is fixed to it: at once, and in every cell that comes in later */
  removeBuilding(of: string): void { this.phys.removeBuilding(of); this.anchors.removeBuilding(of); }
  /** and stands again. `cells`: those that are in, with what they hold */
  restoreBuilding(of: string, cells: Iterable<[CellId, CellData]>): void {
    if (!this.phys.isGone(of)) return; this.phys.restoreBuilding(of);
    for (const [id, c] of cells) if (this.phys.hasCell(id)) { this.phys.addBuilding(id, of, c.boxes); this.anchors.add(c.anchors.filter((a) => a.of === of)); }
  }

  /** how fast the air rises here (m/s), 0 in still air */
  updraft(p: Vec): number { return this.rising(p)?.lift ?? 0; }
  /** A small authored mechanism can start or stop its own column without changing streamed cells. */
  setDraft(id: string, air: Updraft | null): void {
    if (air) this.localDrafts.set(id, air);
    else this.localDrafts.delete(id);
  }
  rising(p: Vec): Updraft | null {
    for (const u of this.localDrafts.values()) if (p.y >= u.y0 && p.y <= u.y1 && Math.hypot(p.x - u.x, p.z - u.z) <= u.r) return u;
    for (const u of this.updrafts.get(cellOf(p.x, p.y, p.z)) ?? []) if (p.y >= u.y0 && p.y <= u.y1 && Math.hypot(p.x - u.x, p.z - u.z) <= u.r) return u;
    return null;
  }
}

// A built piece of the world as the hero meets it: solids in their cells, anchors, updrafts. What makes the
// pieces (the test course, later the generator) emits PlaceGeo; the renderer draws the same data.
import { AnchorIndex, type Anchor, type Vec } from './hook';
import type { BoxCol, Physics } from './physics';
import type { RideSpec } from './rides';
import { boxesByCell } from './space';

export type Tone = 'floor' | 'wall' | 'pass' | 'fail';
export interface Solid extends BoxCol { tone: Tone }
/** an upright column of rising air */
export interface Updraft { x: number; z: number; r: number; y0: number; y1: number; lift: number }
/** `turn`: about y; without it a label reads from +z */
export interface Label extends Vec { text: string; turn?: number }
export interface PlaceGeo { solids: Solid[]; anchors: Anchor[]; updrafts: Updraft[]; labels: Label[]; spawn: Vec; rides?: RideSpec[] }

export class Place {
  readonly anchors = new AnchorIndex();

  constructor(readonly phys: Physics, readonly geo: PlaceGeo) {
    for (const [id, boxes] of boxesByCell(geo.solids)) phys.addCell(id, { boxes });
    this.anchors.add(geo.anchors);
    phys.refreshQueries();
  }

  /** how fast the air rises here (m/s), 0 in still air */
  updraft(p: Vec): number {
    for (const u of this.geo.updrafts) if (p.y >= u.y0 && p.y <= u.y1 && Math.hypot(p.x - u.x, p.z - u.z) <= u.r) return u.lift;
    return 0;
  }
}

// A built thing as the rain's map reads it: boxes and drums.
import type { CanvasRoof } from '../core/canvas-roof';

export interface PlacePart {
  canopy?: CanvasRoof;
  shade: string;
  x: number; y: number; z: number; hx: number; hy: number; hz: number;
  rot?: { x: number; y: number; z: number; w: number };
  drum?: boolean; soft?: boolean; ghost?: boolean;
  /** set on what homes() made itself: the kit draws that wall, so the part is left out */
  home?: number;
  /** set on what stands in for a set piece: the look's own model is drawn instead */
  mark?: number;
  /** which paint, where the builder cares: an index into PAINTS, or a colour */
  paint?: number | readonly [number, number, number];
}
export interface PlaceInput { id?: string; parts: readonly PlacePart[] }

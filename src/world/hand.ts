/**
 * The hand pass: edits laid over what the generator makes. A rerun never touches this file. Boxes are by their
 * corners in metres; a carve opens whole 2 m columns and storeys, a fill closes them.
 */
import type { Vec3 } from '../city/types';

export interface HandBox { readonly id: string; readonly from: Vec3; readonly to: Vec3 }
export interface HandAnchor { readonly id: string; readonly at: Vec3; readonly land: Vec3; readonly from: Vec3 }
export interface Hand {
  readonly carve: readonly HandBox[];
  readonly fill: readonly HandBox[];
  /** solid pieces of their own, at their exact size */
  readonly solid: readonly HandBox[];
  readonly anchors: readonly HandAnchor[];
  /** ids of generated pieces (crossings, ledge steps, anchors) to leave out */
  readonly drop: readonly string[];
}

export const HAND: Hand = {
  carve: [
    // The spiral's eye: look up or down all six turns.
    { id: 'spiral-eye', from: [-205, 254, 17], to: [-175, 305, 47] },
  ],
  fill: [],
  solid: [],
  anchors: [],
  drop: [],
};

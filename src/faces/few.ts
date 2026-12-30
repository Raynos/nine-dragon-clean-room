// One move of a face as a table for three: most points of a head stay where they are, and only the others are kept. three reads it corner by corner when it
// packs a face's moves into a picture for the graphics chip, and once more if the shape was given back and is drawn again.
import * as THREE from 'three/webgpu';
import { deltas, type Deltas } from './deltas';

export class Few extends THREE.BufferAttribute {
  /** Point indices in the same order as the triples in the sparse array. */
  readonly at: Uint16Array; private last = 0;
  /** `all`: x, y, z of every point. Hair can read the move straight from the skin at each root. */
  constructor(all: Float32Array | Deltas, least = 0, roots?: Uint16Array) {
    const { count, at, by } = 'by' in all ? all : deltas(all, least, roots);
    super(by, 3); this.at = at; (this as { count: number }).count = count;
  }
  private of(i: number, axis: number): number {
    const { at } = this; let k = this.last;
    if (at[k] !== i) { /* (whoever goes through them in order finds the next one at once) */ if (k && at[k - 1]! >= i) k = 0; while (k < at.length && at[k]! < i) k++; this.last = k; }
    return at[k] === i ? this.array[k * 3 + axis]! : 0;
  }
  override getX(i: number): number { return this.of(i, 0); }
  override getY(i: number): number { return this.of(i, 1); }
  override getZ(i: number): number { return this.of(i, 2); }
  /** the points that move, one after the other */ each(f: (i: number, x: number, y: number, z: number) => void): void { const { at, array: a } = this; for (let k = 0; k < at.length; k++) f(at[k]!, a[k * 3]!, a[k * 3 + 1]!, a[k * 3 + 2]!); }
  /** nobody changes it, so a copy is the same one */
  override clone(): this { return this; }
}
/** one move as a table for three, whichever way it was kept */
export const tableOf = (m: Float32Array | Few): THREE.BufferAttribute => (m instanceof Few ? m : new THREE.Float32BufferAttribute(m, 3));

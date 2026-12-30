// One move of a face as a table for three: most points of a head stay where they are, and only the others are kept. three reads it corner by corner when it
// packs a face's moves into a picture for the graphics chip, and once more if the shape was given back and is drawn again.
import * as THREE from 'three/webgpu';

export class Few extends THREE.BufferAttribute {
  private readonly at: Uint16Array; private last = 0;
  /** `all`: x, y, z of every point. Hair can read the move straight from the skin at each root. */
  constructor(all: Float32Array, least = 0, roots?: Uint16Array) {
    const count = roots?.length ?? all.length / 3, at: number[] = [];
    for (let i = 0; i < count; i++) {
      const p = (roots ? roots[i]! : i) * 3;
      if (Math.abs(all[p]!) > least || Math.abs(all[p + 1]!) > least || Math.abs(all[p + 2]!) > least) at.push(i);
    }
    const by = new Float32Array(at.length * 3);
    for (let k = 0; k < at.length; k++) {
      const i = at[k]!, p = (roots ? roots[i]! : i) * 3;
      by[k * 3] = all[p]!; by[k * 3 + 1] = all[p + 1]!; by[k * 3 + 2] = all[p + 2]!;
    }
    super(by, 3); this.at = Uint16Array.from(at); (this as { count: number }).count = count;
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

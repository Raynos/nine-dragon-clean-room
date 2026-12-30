// The same role can appear many times. Its cached head needs four bytes a
// number, which is what the graphics card gets. Send these arrays straight
// out of the tailor instead of cloning thousands of boxed numbers first.
import type { Made } from './tailor';
import type { Uniform } from './uniform';
import type { Wardrobe } from '../hero/garments';
import { deltas, LEAST, TURNS } from '../faces/deltas';

type Values = Float32Array<ArrayBuffer> | Int32Array<ArrayBuffer>;
type Columns<T, V> = { [K in keyof T]: V };

export const small = <T extends Record<string, number[]>>(g: T): Columns<T, Values> =>
  Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.every(n => Number.isInteger(n) && Math.abs(n) < 2 ** 31)
    ? Int32Array.from(v) : Float32Array.from(v)])) as Columns<T, Values>;

/** Each wearer has his own lists. We know their full sizes already.
 * Expanding these through the typed array iterator cost a whole picture
 * over a handful of guards. */
export const large = <T extends Record<string, ArrayLike<number>>>(g: T): Columns<T, number[]> => Object.fromEntries(Object.entries(g).map(([k, part]) => {
  const values = new Array<number>(part.length);
  for (let i = 0; i < part.length; i++) values[i] = part[i]!;
  return [k, values];
})) as Columns<T, number[]>;

export function packed(m: Made, uniform?: Uniform) {
  const { head } = m;
  const morphs = head.morphs.map(a => deltas(a, LEAST));
  const normals = head.normals ? head.normals.map(a => deltas(a, TURNS)) : null;
  return { ...m, uniform, head: { ...head, geo: small(head.geo), shade: head.shade && small(head.shade), morphs, normals } };
}
export type Packed = ReturnType<typeof packed>;

/** A new set of lists per wearer. The numbers sent from the worker
 * may also be in use by the relief crew or a guard in the car. */
export function wearUniform(w: Wardrobe, m: Packed, ordered: Wardrobe['out']): (() => void) | undefined {
  const u = m.uniform;
  if (!u || !w.out.guard || JSON.stringify({ ...w.out, held: null }) !== JSON.stringify(ordered)) return;
  const g = large(u.cut), rig = w.B.rig;
  // Ho's fingers articulate around the pail. Their extra joints shift
  // the numbers on his other side, while names stay the same.
  let plates = u.plates;
  if (u.names.length !== rig.names.length) {
    const ids = u.names.map(name => rig.id[name]);
    plates = { ...plates, si: plates.si.slice() };
    for (const si of [g.si, plates.si]) for (let i = 0; i < si.length; i++) si[i] = ids[si[i]];
  }
  Object.assign(w.gear, g);
  w.coat = u.coat;
  w.placket = u.placket;
  return () => {
    const base = w.gear.verts;
    for (const k of ['pos', 'nrm', 'col', 'mat', 'si', 'sw', 'uv', 'uv1'] as const) {
      const source = plates[k], target = w.gear[k], start = target.length;
      target.length += source.length;
      for (let i = 0; i < source.length; i++) target[start + i] = source[i];
    }
    const { idx } = w.gear, start = idx.length;
    idx.length += plates.idx.length;
    for (let i = 0; i < plates.idx.length; i++) idx[start + i] = base + plates.idx[i];
  };
}

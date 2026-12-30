// The same role can appear many times. Its cached head needs four bytes a
// number, which is what the graphics card gets. Send these arrays straight
// out of the tailor instead of cloning thousands of boxed numbers first.
import type { Made } from './tailor';
import { deltas, LEAST, TURNS } from '../faces/deltas';

type Values = Float32Array<ArrayBuffer> | Int32Array<ArrayBuffer>;
type Columns<T, V> = { [K in keyof T]: V };

export const small = <T extends Record<string, number[]>>(g: T): Columns<T, Values> =>
  Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v.every(n => Number.isInteger(n) && Math.abs(n) < 2 ** 31)
    ? Int32Array.from(v) : Float32Array.from(v)])) as Columns<T, Values>;

/** Each wearer has his own lists. We know their full sizes already.
 * Expanding these through the typed array iterator cost a whole picture
 * over a handful of guards. */
export const large = <T extends Record<string, Values>>(g: T): Columns<T, number[]> => Object.fromEntries(Object.entries(g).map(([k, part]) => {
  const values = new Array<number>(part.length);
  for (let i = 0; i < part.length; i++) values[i] = part[i]!;
  return [k, values];
})) as Columns<T, number[]>;

export function packed(m: Made) {
  const { head } = m;
  const morphs = head.morphs.map(a => deltas(a, LEAST));
  const normals = head.normals ? head.normals.map(a => deltas(a, TURNS)) : null;
  return { ...m, head: { ...head, geo: small(head.geo), shade: head.shade && small(head.shade), morphs, normals } };
}
export type Packed = ReturnType<typeof packed>;

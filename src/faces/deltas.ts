// Only moving points cross from the tailor. Hair can follow a subset
// of those points by giving the skin vertex at each root.
/** A hundredth of a millimetre, and a twentieth of a degree of a normal's turn. */
export const LEAST = 1e-5, TURNS = 1e-3;

export function deltas(all: Float32Array, least: number, roots?: Uint16Array) {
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
  return { count, at: Uint16Array.from(at), by };
}
export type Deltas = ReturnType<typeof deltas>;

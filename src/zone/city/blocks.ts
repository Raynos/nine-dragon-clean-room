import type { BoxCol } from '../../core/physics';
import type { Turned } from '../../look/light/boxes';
import { away, inside, spread, type Box } from './district';

const SIDE = 40;
/** Both the painted walls and the light test the same complete house. */
export function coveredBy(b: Turned & { paint?: { as: number } }, boxes: readonly Box[]): boolean {
  let s: ReturnType<typeof spread> | undefined;
  for (const box of boxes) {
    const { min, max, exterior } = box;
    if (b.x < min.x || b.x > max.x || b.y < min.y || b.y > max.y || b.z < min.z || b.z > max.z) continue;
    if (exterior && b.paint) {
      if (b.paint.as === exterior.surface &&
          Math.abs(2*b.hx - exterior.span) < .02 && Math.abs(2*b.hz - exterior.depth) < .02) continue;
      // Surface 30 is cloth, including the sheets hung outside the ring.
      if (b.paint.as === 30 &&
          Math.hypot(b.x - (min.x + max.x)/2, b.z - (min.z + max.z)/2) > exterior.lineRadius) continue;
    }
    if (inside(s ??= spread(b), box)) return true;
  }
  return false;
}

const touches = (a: Box, b: Box, m = 0) =>
  a.min.x <= b.max.x + m && a.max.x >= b.min.x - m &&
  a.min.y <= b.max.y + m && a.max.y >= b.min.y - m &&
  a.min.z <= b.max.z + m && a.max.z >= b.min.z - m;

/** The city's solids by the block of 40 m they stand in. To ask all 95,000 of them which stand near a district took a picture 7 to 20 ms, each time one came in for the first time */
export class Blocks {
  private readonly all = new Map<string, { box: Box; its: { b: Turned; no: number }[] }>();
  constructor(stands: readonly Turned[]) {
    stands.forEach((b, no) => {
      const [i, j, k] = [b.x, b.y, b.z].map((v) => Math.floor(v / SIDE)) as [number, number, number], id = `${i} ${j} ${k}`; let q = this.all.get(id);
      if (!q) this.all.set(id, (q = { box: { min: { x: i * SIDE, y: j * SIDE, z: k * SIDE }, max: { x: (i + 1) * SIDE, y: (j + 1) * SIDE, z: (k + 1) * SIDE } }, its: [] })); q.its.push({ b, no });
    });
  }
  /** Those whose middle is nearer than `m` to the district, in file order.
   * Cull by the district's covers before sorting the light occluders. */
  near(district: Box, m: number, covers?: readonly Box[]): Turned[] {
    return this.entries(district, m, covers).map(q => q.b);
  }
  indices(district: Box, m: number, covers: readonly Box[]): number[] {
    return this.entries(district, m, covers).map(q => q.no);
  }
  private entries(district: Box, m: number, covers?: readonly Box[]): { b: Turned; no: number }[] {
    if (covers && !covers.length) return [];
    const out: { b: Turned; no: number }[] = [];
    for (const { box, its } of this.all.values()) if (touches(box, district, m)) {
      const local = covers?.filter(c => touches(box, c));
      for (const q of its) {
        const original = (q.b as BoxCol).was;
        // A cut piece may belong to a house centred in another block.
        if (local && covers && !coveredBy(original ?? q.b, original ? covers : local)) continue;
        if (away(q.b, district) < m) out.push(q);
      }
    }
    return out.sort((a, b) => a.no - b.no);
  }
}

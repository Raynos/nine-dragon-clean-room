import type { Vec } from '../../core/hook';
import type { Turned } from '../../look/light/boxes';
import { away } from './district';

const SIDE = 40;
/** The city's solids by the block of 40 m they stand in. To ask all 95,000 of them which stand near a district took a picture 7 to 20 ms, each time one came in for the first time */
export class Blocks {
  private readonly all = new Map<string, { box: { min: Vec; max: Vec }; its: { b: Turned; no: number }[] }>();
  constructor(stands: readonly Turned[]) {
    stands.forEach((b, no) => {
      const [i, j, k] = [b.x, b.y, b.z].map((v) => Math.floor(v / SIDE)) as [number, number, number], id = `${i} ${j} ${k}`; let q = this.all.get(id);
      if (!q) this.all.set(id, (q = { box: { min: { x: i * SIDE, y: j * SIDE, z: k * SIDE }, max: { x: (i + 1) * SIDE, y: (j + 1) * SIDE, z: (k + 1) * SIDE } }, its: [] })); q.its.push({ b, no });
    });
  }
  /** those whose middle is nearer than `m` to `box`, in the order of the list */
  near({ min, max }: { min: Vec; max: Vec }, m: number): Turned[] {
    const out: { b: Turned; no: number }[] = [];
    for (const { box, its } of this.all.values()) if (box.min.x < max.x + m && box.max.x > min.x - m && box.min.y < max.y + m && box.max.y > min.y - m && box.min.z < max.z + m && box.max.z > min.z - m) for (const q of its) if (away(q.b, { min, max }) < m) out.push(q);
    return out.sort((a, b) => a.no - b.no).map((q) => q.b);
  }
}

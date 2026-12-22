// The buildings of a place that can come down: a hit goes in, and the sum (asker.ts) and the bodies (collapse.ts) do the rest together.
// Until its first hit a building is the page's, drawn and solid as ever. From then on it stands block by block, and `onOpen` says so.
import type { Physics } from '../core/physics';
import type { Asker, Building } from './asker';
import { pack, unpack } from './keep';
import { Collapse, fromGraph, fromMeasured, LIMITS, type Limits, type Stood } from './collapse';

export class Falls {
  readonly collapse: Collapse;
  /** this building is ours from now on, solids and picture */ onOpen: (of: string, what: Stood) => void = () => {};
  /** these will give way next: creaking, dust and cracks until they do */ onWarn: (of: string, ids: readonly number[]) => void = () => {};
  /** how long the last round's sum took (ms, in its own thread) */ took = 0;
  private readonly all = new Map<string, { what: Building; stood: Stood | null; hit: boolean }>(); private blown = new Set<number>();
  constructor(phys: Physics, private readonly asker: Asker, limits: Limits = LIMITS.laptop) {
    this.collapse = new Collapse(phys, limits);
    asker.onRound = (of, ids, ms) => { const by = ids.filter((i) => this.blown.has(i)), then = ids.filter((i) => !this.blown.has(i)); if (ms) this.took = ms; if (by.length) this.collapse.fall(of, by, true); if (then.length) { this.collapse.fall(of, then); this.onWarn(of, then); } };
  }
  /** a building that may be hit: the thread works out how it stands, beforehand. `kept`: what a save says of it (keep) */
  add(of: string, what: Building, kept?: unknown): void {
    this.all.set(of, { what, stood: null, hit: false }); const stood = this.stood(of), gone = unpack(kept, stood.blocks.length)?.filter((i) => stood.solid[i]) ?? []; this.asker.open(of, what, gone); this.collapse.ready(of, stood);
    if (gone.length) { this.all.get(of)!.hit = true; this.onOpen(of, stood); this.collapse.without(of, gone); }
  }
  /** for the save: one bit a block, '' while all of it stands */
  keep(of: string): string { return pack(this.collapse.gone(of)); }
  /** these blocks are gone */
  lose(of: string, ids: readonly number[]): void {
    const b = this.all.get(of); if (!b || !ids.length) return; if (!b.hit) { b.hit = true; this.onOpen(of, this.stood(of)); this.collapse.open(of, this.stood(of)); } this.blown = new Set(ids); this.asker.lose(of, ids); this.blown.clear();
  }
  /** everything that has a part within `radius` of a point goes. How many blocks that was */
  bang(at: { x: number; y: number; z: number }, radius: number): number {
    let n = 0; for (const of of this.all.keys()) { const { blocks, solid } = this.stood(of), ids: number[] = []; for (let i = 0; i < blocks.length; i++) { const b = blocks[i]; if (!solid[i] || Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z) > radius + Math.hypot(b.hx, b.hy, b.hz)) continue; const q = b.q, x = at.x - b.x, y = at.y - b.y, z = at.z - b.z;
      // the point in the block's own axes
      const s = 2 * (z * q.y - y * q.z), t = 2 * (x * q.z - z * q.x), u = 2 * (y * q.x - x * q.y), px = x + q.w * s + (u * q.y - t * q.z), py = y + q.w * t + (s * q.z - u * q.x), pz = z + q.w * u + (t * q.x - s * q.y); if (Math.hypot(Math.max(Math.abs(px) - b.hx, 0), Math.max(Math.abs(py) - b.hy, 0), Math.max(Math.abs(pz) - b.hz, 0)) <= radius) ids.push(i); } n += ids.length; this.lose(of, ids); } return n;
  }
  tick(dt: number): void { this.collapse.tick(dt); }
  *known(): Generator<[string, Stood]> { for (const of of this.all.keys()) yield [of, this.stood(of)]; }
  private stood(of: string): Stood { const b = this.all.get(of)!; return b.stood ??= 'graph' in b.what ? fromGraph(b.what.graph) : fromMeasured(b.what.measured); }
}

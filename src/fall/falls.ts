// The buildings of a place that can come down: a hit goes in, and the sum (asker.ts) and the bodies (collapse.ts) do the rest together.
// Until its first hit a building is the page's, drawn and solid as ever. From then on it stands block by block, and `onOpen` says so.
import type { Physics } from '../core/physics';
import type { Asker, Building } from './asker';
import { pack, unpack } from './keep';
import { BEAT, lacks } from './measured';
import { Collapse, fromGraph, fromMeasured, LIMITS, type Limits, type Stood } from './collapse';

type At = { x: number; y: number; z: number };
/** what a fall tells whoever makes it heard (src/audio/fall-sounds.ts) */
export interface Heard { blast(at: At, size?: number): void; /** a post buckles, a wall breaks, and nobody blew it up */ snap?(at: At, size?: number): void; warn(at: At, secs?: number): void; land(at: At, kg: number, speed: number): void; tick(dt: number): void }

/** how far a building's rubble may get, and the heap that is left of it for good (collapse.ts, Stood) */
export type Room = Pick<Stood, 'yard' | 'mound' | 'rooms'>;
/** set on a building, fired once */
export interface Charge { readonly of: string; readonly blocks: readonly number[]; fire(): void }

export class Falls {
  readonly collapse: Collapse;
  /** this building is ours from now on, solids and picture */ onOpen: (of: string, what: Stood) => void = () => {};
  /** these will give way next: creaking, dust and cracks until they do */ onWarn: (of: string, ids: readonly number[]) => void = () => {};
  /** what it sounds like, if anybody listens (src/audio/fall-sounds.ts) */ sounds: Heard | null = null;
  /** how long the last round's sum took (ms, in its own thread) */ took = 0;
  private readonly all = new Map<string, { what: Building; stood: Stood | null; hit: boolean; needs: string[]; room: Room }>(); private blown = new Set<number>();
  constructor(phys: Physics, private readonly asker: Asker, limits: Limits = LIMITS.laptop) {
    this.collapse = new Collapse(phys, limits);
    this.collapse.onLand = (at, kg, speed) => this.sounds?.land(at, kg, speed); asker.extra(limits.extra); asker.onRound = (of, ids, ms, next) => { if (ids.length) this.touch(of); const by = ids.filter((i) => this.blown.has(i)), then = ids.filter((i) => !this.blown.has(i)); if (ms) this.took = ms; if (by.length) this.collapse.fall(of, by, true); if (then.length) { this.collapse.fall(of, then, false, next); this.onWarn(of, then); if (this.sounds) this.sounds.warn(middle(this.stood(of), then), .5); } };
  }
  /** a building that may be hit: the thread works out how it stands, beforehand. `kept`: what a save says of it (keep) */
  add(of: string, what: Building, kept?: unknown, room: Room = {}): void {
    // (one that needs a rule the game has not got stands, whatever happens to it: what the sum would say of it is not to be trusted)
    const needs = 'measured' in what ? lacks(what.measured) : []; this.all.set(of, { what, stood: null, hit: false, needs, room }); if (needs.length) return; const stood = this.stood(of), gone = unpack(kept, stood.blocks.length)?.filter((i) => stood.solid[i]) ?? []; this.asker.open(of, what, gone); this.collapse.ready(of, stood);
    if (gone.length) { this.all.get(of)!.hit = true; this.onOpen(of, stood); this.collapse.without(of, gone); }
  }
  /** for the save: one bit a block, '' while all of it stands */
  keep(of: string): string { return pack(this.collapse.gone(of)); }
  /** it is hit, or the house next door has come down on it: from now on it stands block by block */
  private touch(of: string): void { const b = this.all.get(of); if (!b || b.hit) return; b.hit = true; this.onOpen(of, this.stood(of)); this.collapse.open(of, this.stood(of)); }
  /** Why this building can't be brought down: the rules it needs that the game has not got (measured.ts, lacks). Empty: it can */
  refuses(of: string): readonly string[] { return this.all.get(of)?.needs ?? ['unknown']; }
  /** A charge on these blocks. Null where none can be set, and then nobody may be offered one */
  charge(of: string, blocks: readonly number[]): Charge | null { if (this.refuses(of).length || !blocks.length) return null; let done = false; return { of, blocks: [...blocks], fire: () => { if (!done) { done = true; this.lose(of, blocks); } } }; }
  /** Several charges that go off one after another, `every` beats apart (measured.ts, BEAT): the sum counts in them, so that a slow device loses the same blocks as a fast one. Null where none can be set; false from fire() while another row is going off */
  charges(of: string, steps: readonly (readonly number[])[], every: number): { fire(): boolean } | null { if (this.refuses(of).length || !steps.length || steps.some((s) => !s.length)) return null; return { fire: () => { if (this.row) return false; this.row = { of, steps: [...steps], every, t: 0, k: 1, told: 0 }; this.off(steps[0], () => this.asker.row(of, steps, every)); if (steps.length < 2) this.row = null; return true; } }; }
  private row: { of: string; steps: (readonly number[])[]; every: number; t: number; k: number; /** the last one there was a sign of */ told: number } | null = null; /** so long before each charge it creaks, and dust runs where it sits (s) */ static readonly SIGN = .5;
  private off(ids: readonly number[], go: () => void): void { const { of } = this.row!; this.touch(of); this.sounds?.blast(middle(this.stood(of), ids), Math.min(1.5, .4 + ids.length / 20)); this.collapse.hurry(of); this.blown = new Set(ids); go(); this.blown.clear(); }
  /** these blocks are gone, blown to dust */
  lose(of: string, ids: readonly number[]): void { this.out(of, ids, true); }
  /** These give way by themselves, as a rusty post buckles: a crack and no blast, and they come down like what they carried. What is gone already is left out;
   *  how many went */
  gives(of: string, ids: readonly number[]): number { const gone = this.collapse.gone(of), now = ids.filter((i) => !gone[i]); this.out(of, now, false); return now.length; }
  private out(of: string, ids: readonly number[], blast: boolean): void {
    const b = this.all.get(of); if (!b || b.needs.length || !ids.length) return; this.touch(of); const at = middle(this.stood(of), ids), size = Math.min(1.5, .4 + ids.length / 20); if (blast) this.sounds?.blast(at, size); else this.sounds?.snap?.(at, size);
    this.collapse.hurry(of); if (blast) this.blown = new Set(ids); this.asker.lose(of, ids); this.blown.clear();
  }
  /** everything that has a part within `radius` of a point goes. How many blocks that was */
  bang(at: { x: number; y: number; z: number }, radius: number): number {
    let n = 0; for (const [of, { needs }] of this.all) { if (needs.length) continue; const { blocks, solid } = this.stood(of), ids: number[] = []; for (let i = 0; i < blocks.length; i++) { const b = blocks[i]; if (!solid[i] || Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z) > radius + Math.hypot(b.hx, b.hy, b.hz)) continue; const q = b.q, x = at.x - b.x, y = at.y - b.y, z = at.z - b.z;
      // the point in the block's own axes
      const s = 2 * (z * q.y - y * q.z), t = 2 * (x * q.z - z * q.x), u = 2 * (y * q.x - x * q.y), px = x + q.w * s + (u * q.y - t * q.z), py = y + q.w * t + (s * q.z - u * q.x), pz = z + q.w * u + (t * q.x - s * q.y); if (Math.hypot(Math.max(Math.abs(px) - b.hx, 0), Math.max(Math.abs(py) - b.hy, 0), Math.max(Math.abs(pz) - b.hz, 0)) <= radius) ids.push(i); } n += ids.length; this.lose(of, ids); } return n;
  }
  tick(dt: number): void { const r = this.row; if (r) r.t += dt; if (r && r.told < r.k && r.t >= r.k * r.every * BEAT - Falls.SIGN) { r.told = r.k; const ids = r.steps[r.k].filter((i) => !this.collapse.lost(r.of, i)); if (ids.length) { this.onWarn(r.of, ids); this.sounds?.warn(middle(this.stood(r.of), ids), Falls.SIGN); } } if (r && r.t >= r.k * r.every * BEAT - 1e-6) { this.off(r.steps[r.k++], () => this.asker.next()); if (r.k >= r.steps.length) this.row = null; } this.collapse.tick(dt); this.sounds?.tick(dt); }
  /** every building that can come down */
  *known(): Generator<[string, Stood]> { for (const [of, { needs }] of this.all) if (!needs.length) yield [of, this.stood(of)]; }
  private stood(of: string): Stood { const b = this.all.get(of)!; return b.stood ??= { ...('graph' in b.what ? fromGraph(b.what.graph) : fromMeasured(b.what.measured)), ...b.room }; }
}
/** the middle of these blocks, by weight */
function middle(s: Stood, ids: readonly number[]): At { let x = 0, y = 0, z = 0, m = 0; for (const i of ids) { const b = s.blocks[i], w = b.mass + 1e-6; x += b.x * w; y += b.y * w; z += b.z * w; m += w; } return { x: x / m, y: y / m, z: z / m }; }

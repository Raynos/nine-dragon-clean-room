// Things that look one way before and another way after: a stall whole or broken. Both are built at the start. What wears the city's own
// surfaces is a mover of its own and is taken out of sight; fruit, fish and awning cloth lie in one mesh for all, and there the
// triangles of the look that isn't shown are folded to nothing. So nothing is loaded in the middle of a fight, and no look costs a draw more.
import * as THREE from 'three/webgpu';
import { Green } from '../green/green';
import type { Stretch } from './strips';
import { Shape } from '../parts/shape';

/** see Kept.parted. Of each part: its name, the first and last place in the index, the first and last corner */
export interface Parted { rows?: Stretch[]; g: THREE.BufferGeometry; parts: [name: string, from: number, to: number, first: number, last: number][] }
/** A Green in which named parts can be shown and hidden after it was built. */
export class Kept extends Green {
  private readonly parts = new Map<string, readonly [from: number, to: number, first: number, last: number]>(); private still: ArrayLike<number> = []; private built: THREE.BufferGeometry | null = null; private fixed: THREE.BufferGeometry | null = null; private all: ArrayLike<number> = []; private readonly gone = new Set<string>();
  part(name: string, draw: () => void): void { const from = this.triangles * 3, first = this.points; draw(); if (this.triangles * 3 > from) this.parts.set(name, [from, this.triangles * 3, first, this.points]); }
  override build(): THREE.BufferGeometry { if (this.fixed) return this.fixed; const g = super.build(); this.holds(g); for (const n of this.gone) this.write(n, false); return g; }
  /** all of it with nothing folded away, and where each part lies in it: for somebody who isn't where it was drawn (`Kept.of`) */
  parted(): Parted { return { g: super.build(), parts: [...this.parts].map(([name, at]) => [name, ...at]) }; }
  /** the same again out of that: nothing can be drawn into it, but its parts come and go. It writes into the arrays it is given */
  static of({ g, parts }: Parted): Kept { const k = new Kept(); for (const [name, ...at] of parts) k.parts.set(name, at); k.fixed = g; k.holds(g); return k; }
  private holds(g: THREE.BufferGeometry): void { this.built = g; this.all = g.index!.array.slice(); this.still = g.attributes.position!.array.slice(); }
  show(name: string, on: boolean): void { if (!this.parts.has(name) || on !== this.gone.has(name)) return; if (on) this.gone.delete(name); else this.gone.add(name); if (this.built) this.write(name, on); }
  /** puts every point of a part to another height, as long as something falls. `null`: back to where it was built */
  lower(name: string, to: ((x: number, y: number, z: number) => number) | null): void { const p = this.parts.get(name), q = this.built?.attributes.position as THREE.BufferAttribute | undefined; if (!p || !q) return; const a = this.still; for (let i = p[2]; i < p[3]; i++) q.setY(i, to ? to(a[i * 3]!, a[i * 3 + 1]!, a[i * 3 + 2]!) : a[i * 3 + 1]!); q.addUpdateRange(p[2] * 3, (p[3] - p[2]) * 3); q.needsUpdate = true; }
  private write(name: string, on: boolean): void { const [from, to] = this.parts.get(name)!, q = this.built!.index!, a = q.array; for (let i = from; i < to; i++) a[i] = on ? this.all[i]! : this.all[from]!; q.addUpdateRange(from, to - from); q.needsUpdate = true; }
}

export interface Moving { shape: Shape; at(seconds: number, into: THREE.Matrix4): void }
/** How something comes down: from which look to which, in how many seconds. `edge` says how near a point is to the edge that lets go first, 0 to 1; the other one follows */
export interface Fall { from: string; to: string; secs: number; /** how far its frame sinks (m) */ sinks: number; edge(x: number, z: number): number }
const AWAY = -4000;
export class States {
  readonly movers: Moving[] = []; /** which look each of them is: `stall 5: whole` */ readonly drawn: string[] = []; private readonly now = new Map<string, string>(); private readonly known = new Map<string, Set<string>>(); private readonly falls = new Map<string, Fall>(); private readonly falling = new Map<string, number>();
  private readonly kept: Kept[];
  constructor(kept: readonly Kept[]) { this.kept = [...kept]; }
  /** takes in goods somebody else has drawn, built or not. Their parts are named like the looks here, `stall 5: whole`, and come and go with them */
  takes(more: Kept): void { this.kept.push(more); for (const name of this.known.keys()) this.fold(name); }
  /** One look of one thing; the first one added is shown. `draw` puts its shape into `s`, and its fruit or cloth into the shared meshes */
  add(name: string, look: string, draw: (s: Shape) => void): void {
    const s = new Shape(), key = `${name}: ${look}`; let run = (): void => draw(s); for (const k of this.kept) { const inner = run; run = () => k.part(key, inner); } run(); this.takesIn(name, look, s);
  }
  /** a look that is drawn already, its goods and cloth too (`Kept.of`) */
  takesIn(name: string, look: string, s: Shape): void {
    this.drawn.push(`${name}: ${look}`); this.movers.push({ shape: s, at: (_, m) => { m.makeTranslation(0, this.now.get(name) !== look ? AWAY : this.falling.has(name) ? -this.falls.get(name)!.sinks * this.falling.get(name)! ** 2 : 0, 0); } });
    const looks = this.known.get(name) ?? new Set<string>(); looks.add(look); this.known.set(name, looks); if (!this.now.has(name)) this.now.set(name, look); this.fold(name);
  }
  private fold(name: string): void { for (const look of this.known.get(name)!) for (const k of this.kept) k.show(`${name}: ${look}`, look === this.now.get(name)); }
  /** from now on `show` lets it fall instead of changing it at once */
  comesDown(name: string, how: Fall): void { this.falls.set(name, how); }
  tick(dt: number): void {
    for (const [name, was] of this.falling) { const f = this.falls.get(name)!, t = was + dt / f.secs, key = `${name}: ${f.from}`; if (t >= 1) { this.show(name, f.to, true); continue; } this.falling.set(name, t);
      const first = t * t, late = Math.max(0, (t - .45) / .55) ** 2; for (const k of this.kept) k.lower(key, (x, y, z) => { const e = f.edge(x, z); return y * (1 - late - (first - late) * e) + .05; }); }
  }
  /** Refuses a name or a look that isn't there, so that a wrong word is found at once */
  show(name: string, look: string, atOnce = false): void {
    if (!this.known.get(name)?.has(look)) throw new Error(`the market has no "${name}" that is "${look}"`); const f = this.falls.get(name); if (f && !atOnce && look === f.to && this.now.get(name) === f.from) { if (!this.falling.has(name)) this.falling.set(name, 0); return; }
    if (this.falling.delete(name)) for (const k of this.kept) k.lower(`${name}: ${f!.from}`, null); this.now.set(name, look); this.fold(name); }
  of(name: string): string | undefined { return this.now.get(name); }
  /** how everything stands just now */ get standing(): [name: string, look: string][] { return [...this.now]; }
  get names(): string[] { return [...this.known.keys()]; }
}

// The way to a thing he can't see from where he stands: its corners, one after the other, each in sight of the last. The mark stands at the next one he
// has still to pass, so that it never leads through a wall. It looks only at where he is: whoever strays, falls or comes back finds his place on it again.
import type { Vec } from '../../core/hook';

const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** a corner; `hook`: here he looks up and hooks on to what the next one is, and the screen says so with that word */
export type Corner = Vec & { readonly hook?: string };
export class Way {
  /** how far along each corner lies (m) */ readonly at: readonly number[];
  constructor(readonly corners: readonly Corner[]) { this.at = corners.reduce<number[]>((all, c, i) => [...all, i ? all[i - 1] + gap(corners[i - 1], c) : 0], []); }
  get long(): number { return this.at[this.at.length - 1]; }
  /** how far along he is: on the leg that is nearest to him, the later one where two are as near */
  along(p: Vec): number { return this.place(p)[0]; }
  /** that, and how far off it he is */
  private place(p: Vec): [along: number, off: number] {
    let best = 0, off = Infinity; const { corners: c, at } = this;
    for (let i = 1; i < c.length; i++) {
      const a = c[i - 1], b = c[i], l = gap(a, b) || 1, k = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y) + (p.z - a.z) * (b.z - a.z)) / (l * l)));
      /* (a leg over his head or a floor down is far from him, however near it lies) */ const d = Math.hypot(p.x - a.x - (b.x - a.x) * k, 3 * (p.y - a.y - (b.y - a.y) * k), p.z - a.z - (b.z - a.z) * k); if (d <= off + 0.01) { off = d; best = at[i - 1] + l * k; }
    }
    return [best, off];
  }
  /** the corner he has to go to now; one he is so near to (m) is passed. Off the way altogether nothing is passed: he goes to where he is nearest to it */
  next(p: Vec, near = 1.6): Corner { const [at, off] = this.place(p), s = off > 4 ? at - 0.01 : at + near, i = this.at.findIndex((a) => a > s); return this.corners[i < 0 ? this.corners.length - 1 : i]; }
  /** he is at its end, or past it: the thing itself is in sight */ over(p: Vec, near = 1.6): boolean { return this.along(p) + near >= this.long; }
  /** he stands where the hook is meant */ hooks(p: Vec, near = 3): Corner | null { const s = this.along(p); return this.corners.find((c, i) => !!c.hook && Math.abs(this.at[i] - s) < near && gap(c, p) < near) ?? null; }
}

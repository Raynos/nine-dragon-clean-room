// The ground guards look for him on: ways that only climb stairs, what one can see, where guards come from, who else stands there, and
// whose door is whose. Made once for a page or a district.
import type { Vec } from '../core/hook';
import type { Physics } from '../core/physics';
import type { Nav, Way } from '../foes/nav';
import { R } from './rules';

/** the routes: TileNav (src/ways) or any smaller one */
export interface Routes extends Nav { ask?(a: Vec, b: Vec, done: (way: Way[] | null) => void): void; trip?(a: Vec, b: Vec): readonly unknown[] | null; /** goes up whenever the ground is another */ readonly changes?: number }
export interface StreetOptions {
  /** where guards come from and go to: round a corner, up a stair, behind a door */ posts: readonly Vec[];
  /** the people who stand or walk there */ crowd?: () => readonly Vec[];
  /** the home he is in, and whether its people would hide him (null: nobody is there) */ home?: (p: Vec) => { id: string; likes: boolean | null; door: Vec } | null;
  /** false: over the district's edge, where these guards do not follow */ within?: (p: Vec) => boolean;
}
const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** a way with a jump down in it that a guard would not take */
const tooFar = (from: Vec, way: readonly Way[]): boolean => way.some((p, i) => p.drop && (i ? way[i - 1] : from).y - p.y > R.drop);
/** so many floors a search may look at when it has to be done at once */
const AT_ONCE = 12_000;

export class Street {
  constructor(readonly phys: Pick<Physics, 'cast' | 'below'>, readonly nav: Routes, readonly o: StreetOptions) {}
  clear(a: Vec, b: Vec): boolean {
    const d = far(a, b); if (d < 0.05) return true;
    return !this.phys.cast(a.x, a.y, a.z, (b.x - a.x) / d, (b.y - a.y) / d, (b.z - a.z) / d, d - 0.05);
  }
  floor(p: Vec): number | null { const h = this.phys.below(p.x, p.y + 0.9, p.z, 3.5); return h ? p.y + 0.9 - h.t : null; }
  /** can one walk from there to there? Asked of the plan over gates, where there is one: a search for no way at all looks everywhere */
  private joined(a: Vec, b: Vec): boolean { return this.nav.trip ? this.nav.trip(a, b) !== null : this.nav.path(a, b, AT_ONCE) !== null; }
  /** The nearest place to `b` that one can walk to from `a`: there, or below it, or at its foot */
  nearest(a: Vec, b: Vec): { at: Vec; below: boolean } | null {
    const there = this.nav.nearest(b, 1.6); if (there && this.joined(a, there)) return { at: there, below: false };
    let tries = 0;
    for (let down = 0; down <= 18; down += 3) for (const r of [0, 4.5, 7]) for (let k = 0; k < (r ? 6 : 1); k++) {
      const p = this.nav.nearest({ x: b.x + Math.cos(k * 1.047) * r, y: b.y - down, z: b.z + Math.sin(k * 1.047) * r }, 1.6);
      if (!p || p.y > b.y + 0.5) continue; if (this.joined(a, p)) return { at: p, below: true }; if (++tries > 14) return null;
    }
    return null;
  }
  /**
   * A way there, now or in a few ticks: by the stairs. `below`: it ends as near as one can walk. `still`: is it wanted yet? A search
   * from one street to another looks at a whole street of floors, so only one is under way, nobody waits behind a question that has been
   * dropped, and a stair that one of them has found is known to all.
   */
  way(a: Vec, goal: Vec, done: (way: Way[] | null, below: boolean) => void, still: () => boolean = () => true): void {
    const { nav } = this;
    if (Math.abs(a.y - goal.y) < 2 && nav.lineClear(a, goal)) { done([{ ...goal }], false); return; }
    const to = this.nearest(a, goal); if (!to) { done(null, true); return; }
    if (Math.abs(a.y - to.at.y) > 2) {
      const by = this.known(a, to.at);
      if (by) { this.find(a, by[0], still, (w) => { if (!w) { done(null, to.below); return; } this.find(by[by.length - 1], to.at, still, (e) => done(e && [...w, ...by.slice(1), ...e], to.below)); }); return; }
    }
    this.find(a, to.at, still, (w) => {
      if (w && !tooFar(a, w)) { this.keep(a, w); done(w, to.below); return; }
      // (from there to here nobody can drop: that way, walked backwards, is all stairs)
      this.find(to.at, a, still, (back) => { const w2 = back && !back.some((p) => p.drop) ? [...back.slice(0, -1).reverse(), to.at] : null; if (w2) this.keep(a, w2); done(w2, to.below); });
    });
  }
  private readonly asks: { a: Vec; b: Vec; still: () => boolean; done: (w: Way[] | null) => void }[] = []; private busy = false;
  private find(a: Vec, b: Vec, still: () => boolean, done: (w: Way[] | null) => void): void {
    if (Math.abs(a.y - b.y) < 2 && this.nav.lineClear(a, b)) { done([{ ...b }]); return; }
    if (!this.nav.ask) { done(this.nav.path(a, b, AT_ONCE)); return; }
    this.asks.push({ a: { ...a }, b: { ...b }, still, done }); this.next();
  }
  private next(): void {
    if (this.busy) return; let q = this.asks.shift(); while (q && !q.still()) q = this.asks.shift(); if (!q) return; const { a, b, done } = q;
    this.busy = true; this.nav.ask!(a, b, (w) => { this.busy = false; done(w); this.next(); });
  }
  // ---- stairs that have been found
  private stairs: Vec[][] = []; private at = -1;
  /** the parts of a way that lead from one street to another */
  private keep(a: Vec, w: readonly Way[]): void { if (Math.abs(a.y - w[w.length - 1].y) < 2 || w.some((p) => p.drop)) return; this.stairs.push([{ ...a }, ...w.map((p) => ({ x: p.x, y: p.y, z: p.z }))]); if (this.stairs.length > 24) this.stairs.shift(); }
  private known(a: Vec, b: Vec): Vec[] | null {
    if (this.at !== (this.nav.changes ?? 0)) { this.at = this.nav.changes ?? 0; this.stairs = []; }
    let best: Vec[] | null = null, least = far(a, b) * 1.6 + 45;
    for (const one of this.stairs) for (const w of [one, [...one].reverse()]) for (let i = 0; i < w.length; i++) {
      if (Math.abs(w[i].y - a.y) > 0.6) continue; let run = far(a, w[i]);
      for (let k = i; k < w.length && run < least; k++) { if (k > i) run += far(w[k - 1], w[k]); if (k > i && Math.abs(w[k].y - b.y) < 0.6 && run + far(w[k], b) < least) { least = run + far(w[k], b); best = w.slice(i, k + 1); } }
    }
    return best;
  }
  /** would he see somebody who stands there? Nobody comes or goes in his sight */
  shows(p: Vec, him: { pos: Vec }): boolean {
    const eye = { x: him.pos.x, y: him.pos.y + 1.6, z: him.pos.z };
    return far(p, him.pos) < 90 && [0.3, 1.1, 1.7].some((h) => this.clear(eye, { x: p.x, y: p.y + h, z: p.z }));
  }
}

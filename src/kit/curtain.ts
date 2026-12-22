// A fall he can walk through (row K15: M13, out of the station's front door; M11, the river coming over the lip of the shaft).
// Plain numbers and no renderer: src/kit/curtain-view.ts draws it.
//
//   const fall = new Curtain({ a: { x: -3, z: 0 }, b: { x: 3, z: 0 }, top: 9, foot: 0 });   fall.pour(0.1);   fall.pour(1, 6);  a thread, then a sheet
//   fall.tick(M.tick, [hero, ...foes]);     once a tick, after the flood's own
//
// Nothing stops him, his foes or a blade in it: it is heavy, so it slows, and it blinds for a moment (`blind`). Whoever has been in it is
// wet (`wet`) until he has dried. It says when somebody comes out on the other side.
import type { Vec } from '../core/hook';
import { clamp } from '../core/rng';
import type { Wader } from './flood';

export const CURTAIN = {
  /** from its middle to each face (m) */ thick: 0.35,
  /** what a full fall leaves of a speed */ slows: 0.62,
  /** seconds until the eye is clear again, and until he is dry */ clears: 0.9, dries: 45,
  /** less of it than this is a thread: it neither slows nor blinds */ thread: 0.2,
} as const;
export interface CurtainPlan { a: { x: number; z: number }; b: { x: number; z: number }; top: number; foot: number }

export class Curtain {
  /** 0 none, 0.1 a thread, 1 a sheet from end to end */
  share = 1;
  /** 0 to 1: how much of it is in his eyes; and how wet he is */
  blind = 0;
  private to = 1; private speed = 0;
  private readonly side = new WeakMap<object, number>(); private readonly damp = new Map<object, number>(); private readonly heard: ((who: Wader, way: 1 | -1) => void)[] = [];
  readonly long: number; private readonly ux: number; private readonly uz: number;
  constructor(readonly plan: CurtainPlan) { const { a, b } = plan; this.long = Math.hypot(b.x - a.x, b.z - a.z); this.ux = (b.x - a.x) / this.long; this.uz = (b.z - a.z) / this.long; }
  /** it comes to so much of itself, in so many seconds; none: at once */
  pour(share: number, secs = 0): void { this.to = share; if (secs > 0) this.speed = Math.abs(share - this.share) / secs; else this.share = share; }
  /** somebody has come through; `way`: 1 to the side its left hand is on when one looks from a to b */
  onThrough(f: (who: Wader, way: 1 | -1) => void): void { this.heard.push(f); }
  /** metres from its middle, and along it from a; `far` keeps its sign */
  place(p: Vec): { far: number; along: number } { const { a } = this.plan, x = p.x - a.x, z = p.z - a.z; return { far: x * this.uz - z * this.ux, along: x * this.ux + z * this.uz }; }
  /** where it falls now: it starts as a thread in the middle and grows to both sides */
  covers(along: number): boolean { const half = (this.long / 2) * clamp(this.share, 0, 1); return this.share > 0 && Math.abs(along - this.long / 2) <= Math.max(half, 0.12); }
  /** 0 to 1: how much of it falls on a body at this place */
  on(p: Vec): number { const { far, along } = this.place(p); return p.y < this.plan.top && p.y > this.plan.foot - 2 && this.covers(along) ? clamp(1 - (Math.abs(far) - CURTAIN.thick) / 0.15, 0, 1) : 0; }
  wet(who: object): number { return this.damp.get(who) ?? 0; }

  tick(dt: number, bodies: readonly Wader[]): void {
    if (this.share !== this.to) { const step = this.speed * dt, d = this.to - this.share; this.share = Math.abs(d) <= step ? this.to : this.share + Math.sign(d) * step; }
    bodies.forEach((b, i) => {
      const { far, along } = this.place(b.pos), k = this.on(b.pos), full = this.share >= CURTAIN.thread;
      if (k > 0 && full) b.wade = Math.min(b.wade ?? 1, 1 - (1 - CURTAIN.slows) * k);
      const was = this.damp.get(b) ?? 0, now = k > 0 ? Math.min(1, was + dt * (full ? 6 : 1.5)) : was - dt / CURTAIN.dries; if (now > 0) this.damp.set(b, now); else this.damp.delete(b);
      // (whoever is first in the list is he whose eyes we look through)
      if (i === 0) this.blind = Math.max(full && k > 0.5 ? 1 : 0, this.blind - dt / CURTAIN.clears);
      if (Math.abs(far) < CURTAIN.thick) return;
      const s = Math.sign(far), last = this.side.get(b); this.side.set(b, s);
      if (last !== undefined && last !== s && this.covers(along) && b.pos.y < this.plan.top) for (const f of this.heard) f(b, s as 1 | -1);
    });
  }
}

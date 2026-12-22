// One guard's legs, eyes and ears. He goes by the walking routes only, and he knows nothing but what he sees and hears: chase.ts
// puts together what they know between them. No renderer here: he can be drawn as any other person (crowd/view.ts, Live).
import type { Vec } from '../core/hook';
import { angDiff, clamp, damp } from '../core/rng';
import type { Live } from '../crowd/view';
import type { Way } from '../foes/nav';
import { M } from '../metrics';
import type { Dye } from '../town/clothes';
import { R } from './rules';
import type { Street } from './street';

export const UNIFORM: Dye = { coat: [0.02, 0.028, 0.045], trim: [0.3, 0.27, 0.18], legs: [0.014, 0.016, 0.022] };
/** him, as anybody could see and hear him */
export interface Runner { pos: Vec; vel: Vec; grounded: boolean; /** where his player looks: guards come and go behind that */ yaw: number; /** he landed this tick, after a fall of so many metres */ landed?: number }
export const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
export const EYES = 1.62, RAD = Math.PI / 180;
/** what he is after: comes (to where it happened), runs (sees him), looks (for him), stands (looks round), off (goes away), round (on his beat), behind (walks him off), door (waits before one) */
export type Doing = 'comes' | 'runs' | 'looks' | 'stands' | 'off' | 'round' | 'behind' | 'door';

export class Guard implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; readonly wears = UNIFORM;
  facing = 0; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; idle = true; readonly act: Live['act'] = null; readonly job: Live['job'] = null;
  does: Doing = 'comes';
  /** he sees him now */ sees = false;
  /** how sure he is that it is him: 0 to 1 */ sure = 0;
  /** s since he last had a clear sight of him */ lost = Infinity;
  /** s he has stood looking round; s he has had him in reach */ stood = 0; near = 0;
  /** where he is going, as he was told */ goal: Vec | null = null;
  /** nobody can walk to where that is: he goes as near as one can, and looks up */ below = false;
  /** until when he stands back and looks up */ up = 0;
  /** for the tests: times he wanted to walk and went nowhere for two seconds */ stuck = 0;
  /** m walked */ walked = 0;
  /** he has stepped off an edge: m/s down */ falls = 0;
  private path: Way[] = []; private for: Vec | null = null; private asking = 0; private asked = 0; private still = 0; private turn = 0; private swing = 0; /** nobody has told him the way yet */ private waits = false;

  constructor(readonly n: number, at: Vec, private readonly street: Street, facing = 0) {
    this.pos = { ...at }; this.facing = this.turn = facing;
    this.who = { id: `guard ${n}`, role: 'stroller', voice: n % 2 ? 'porter' : 'shop', seed: 461 + n, pace: R.walk, stops: [], walks: [] } as Live['who'];
  }
  get walks(): boolean { return this.path.length > 0; }
  /** the rest of his way, for tools */
  get way(): readonly Vec[] { return this.path; }

  // ---- eyes and ears
  /** Does he see him at this moment? `crowd`: he is one of many; `hidden`: behind somebody's door */
  view(him: Runner, crowd: boolean): number {
    const { pos } = this, d = flat(pos, him.pos), up = him.pos.y - pos.y, far = Math.hypot(d, up);
    if (far > R.sees || (crowd && far > R.through)) return 0;
    if (Math.atan2(up + 0.9 - EYES, Math.max(0.01, d)) > (this.sees ? R.upAfter : R.up) * RAD) return 0;
    const quiet = Math.hypot(him.vel.x, him.vel.z) < M.walkSpeed * 0.8, round = d < R.beside && !quiet && Math.abs(up) < 2;
    if (!round && Math.abs(angDiff(this.facing, Math.atan2(him.pos.x - pos.x, him.pos.z - pos.z))) > (this.sees ? 80 : R.wide) * RAD) return 0;
    const eye = { x: pos.x, y: pos.y + EYES, z: pos.z };
    if (!this.street.clear(eye, { x: him.pos.x, y: him.pos.y + 1.1, z: him.pos.z }) && !this.street.clear(eye, { x: him.pos.x, y: him.pos.y + 1.65, z: him.pos.z })) return 0;
    return 1 - far / R.sees + 1e-3;
  }
  /** `dt`: since he last looked. True when he sees him now and did not before */
  watch(dt: number, him: Runner, crowd: boolean, hidden: boolean, slow = 1): boolean {
    const v = hidden ? 0 : this.view(him, crowd), was = this.sees;
    if (v) { this.lost = 0; this.sure = Math.min(1, this.sure + dt / slow / (crowd ? R.among : R.soon + (R.late - R.soon) * (1 - v))); } else { this.lost += dt; this.sure = Math.max(0, this.sure - dt); }
    this.sees = v ? this.sees || this.sure >= 1 : this.sees && this.lost < R.keeps && !hidden;
    if (was && !this.sees) this.sure = 0.5;
    return this.sees && !was;
  }
  hears(him: Runner): boolean {
    const d = flat(this.pos, him.pos), up = Math.abs(him.pos.y - this.pos.y); if (up > 5) return false;
    return ((him.landed ?? 0) > 2 && d < R.lands) || (him.grounded && Math.hypot(him.vel.x, him.vel.z) > M.walkSpeed * 1.4 && d < R.runs && up < 3);
  }

  // ---- legs
  to(goal: Vec): void { this.goal = goal; this.stood = 0; }
  halt(): void { this.goal = this.for = null; this.path = []; this.asking++; this.below = false; }
  /** asks for a way when the goal has moved, a few times a second at most */
  private plan(now: number): void {
    const { goal } = this; if (!goal || now < this.asked) return;
    if (this.for && Math.hypot(goal.x - this.for.x, goal.y - this.for.y, goal.z - this.for.z) < (this.walks ? 0.8 : 0.4)) return;
    this.asked = now + 0.35 + (this.n % 4) * 0.05; this.waits = true; const mine = ++this.asking, from = { ...this.pos }, want = (this.for = { ...goal });
    this.street.way(this.pos, want, (w: Way[] | null, below) => { if (mine !== this.asking) return; this.below = below; this.waits = false; this.path = w ? this.joins(from, w) : []; }, () => mine === this.asking);
  }
  /** The way was asked for a moment ago, and he has walked on since: in at the farthest point of it he can go straight to, or back to where he was */
  private joins(from: Vec, w: readonly Way[]): Way[] {
    const { nav } = this.street; if (flat(from, this.pos) < 0.3) return w.filter((p, i) => i > 0 || w.length === 1 || flat(p, this.pos) > 0.3);
    for (let k = Math.min(3, w.length - 1); k >= 0; k--) if (Math.abs(w[k].y - this.pos.y) < 9 && nav.lineClear(this.pos, w[k])) return w.slice(k);
    if (nav.lineClear(this.pos, from)) return [from, ...w]; this.for = null; this.asked = 0; return [];
  }
  /** `pace`: m/s; `others`: who else is on the way; `face`: what he turns to when he stands */
  walk(dt: number, now: number, pace: number, others: readonly Guard[], him: Runner | null, face: Vec | null): void {
    this.plan(now); const { pos, vel } = this; let v = 0;
    if (this.path.length) {
      let p = this.path[0]; while (this.path.length > 1 && flat(p, pos) < 0.12 && !this.falls) { this.path.shift(); p = this.path[0]; }
      const d = flat(p, pos), dx = (p.x - pos.x) / (d || 1), dz = (p.z - pos.z) / (d || 1);
      // (one behind the other where two go the same way, and nobody through him)
      const ahead = others.some((o) => o !== this && o.n < this.n && o.walks && Math.abs(o.pos.y - pos.y) < 1.5 && flat(o.pos, pos) < 0.85 && (o.pos.x - pos.x) * dx + (o.pos.z - pos.z) * dz > 0 && o.vel.x * dx + o.vel.z * dz > 0.3);
      const inWay = him && flat(him.pos, pos) < 0.7 && Math.abs(him.pos.y - pos.y) < 1.5 && (him.pos.x - pos.x) * dx + (him.pos.z - pos.z) * dz > 0 && Math.abs((him.pos.x - pos.x) * dz - (him.pos.z - pos.z) * dx) < 0.5;
      // (he stands there and does not mean to move: round him, on the side that is free)
      if (inWay && !this.sees) {
        const s = ((him.pos.x - pos.x) * dz - (him.pos.z - pos.z) * dx) > 0 ? -1 : 1, to = [s * 0.6, s * 0.3, -s * 0.6, -s * 0.3].map((k) => ({ x: pos.x + dz * k, y: pos.y, z: pos.z - dx * k })).find((q) => flat(q, him.pos) > flat(pos, him.pos) - 0.05 && this.street.nav.lineClear(pos, q));
        if (to) { v = pace * 0.6; const l = flat(to, pos); vel.x = (to.x - pos.x) / l * v; vel.z = (to.z - pos.z) / l * v; pos.x += vel.x * dt; pos.z += vel.z * dt; this.turn = Math.atan2(dx, dz); }
      } else if (!inWay) {
        v = pace * (ahead ? 0.55 : 1); const step = Math.min(d, v * dt); pos.x += dx * step; pos.z += dz * step; this.walked += step; 
        if (d > 0.05) this.turn = Math.atan2(dx, dz); vel.x = dx * v; vel.z = dz * v;
        // (off an edge and down: he falls as anybody does, and goes on when he has landed)
        const y = this.street.floor(pos), low = y ?? p.y; if (this.falls || low < pos.y - 0.7) { this.falls = Math.min(12, this.falls + 20 * dt); pos.y = Math.max(low, pos.y - this.falls * dt); if (pos.y <= low + 1e-3) this.falls = 0; } else if (y !== null) pos.y = damp(pos.y, y, 22, dt); else pos.y += clamp(p.y - pos.y, -7 * dt, 7 * dt);
        if (d - step < 0.05 && !this.falls) this.path.shift();
      }
    }
    const wants = !!this.goal && !this.path.length && !this.waits && !this.below && flat(this.goal, pos) > 1.2 && !!this.for;
    if (!v) { vel.x = vel.z = 0; if (face) this.turn = Math.atan2(face.x - pos.x, face.z - pos.z); else if (this.does === 'stands' || this.does === 'door') { this.swing += dt; this.turn += Math.cos(this.swing * 2.3) * 2.1 * dt; } }
    this.still = wants ? this.still + dt : 0; if (this.still > 2) { this.still = 0; this.stuck++; this.for = null; }
    this.facing += angDiff(this.facing, this.turn) * Math.min(1, dt * 8);
    this.doing = v > 3.4 ? 'run' : v ? 'walk' : 'stand'; this.idle = !v; this.look = this.sees && him ? { x: him.pos.x, y: him.pos.y + 1.5, z: him.pos.z } : null;
  }
  /** has he got as far as he can? */
  get there(): boolean { return !this.goal || (!this.path.length && this.for !== null && flat(this.goal, this.for) < 0.8 && (this.below || flat(this.goal, this.pos) < 1.2)); }
}

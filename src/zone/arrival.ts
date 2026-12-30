// A glider can spend a second in a walker's line of sight before the
// ordinary passing rules notice the boots. Project a place to step round,
// and keep the gaze on the person in the air, not on the patch of floor.
import type { Vec } from '../core/hook';
import { hash2, smooth } from '../core/rng';
import type { Live } from '../crowd/view';

interface Ground {
  cast(x: number, y: number, z: number, dx: number, dy: number, dz: number, max: number): { t: number } | null;
}
interface Flyer { st: string; grounded: boolean; pos: Vec; vel: Vec }

export class Arrival {
  private readonly step = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 } };
  private readonly eyes = { x: 0, y: 0, z: 0 };
  private readonly watches = new WeakMap<Live, number>();
  private clock = 0;
  private until = 0;
  private above = false;
  constructor(private readonly ground: Ground) {}

  tick(dt: number, hero: Flyer): { pos: Vec; vel: Vec } | null {
    this.clock += dt;
    const { pos, vel } = hero;
    this.above = hero.st === 'glide' && !hero.grounded && vel.y < -.62;
    if (!this.above && this.clock >= this.until) return null;
    this.eyes.x = pos.x; this.eyes.y = pos.y + 1.58; this.eyes.z = pos.z;
    if (!this.above) return null;
    // Lead a little over half a second. The ordinary avoidance takes
    // over within 2m. A stationary mark lets walkers keep their side even
    // as the umbrella brakes and the courier turns.
    const p = this.step.pos;
    p.x = pos.x + vel.x * .53; p.z = pos.z + vel.z * .53;
    const floor = this.ground.cast(p.x, pos.y, p.z, 0, -1, 0, Math.min(5, 2 - vel.y * .73));
    if (!floor || floor.t < 2) return null;
    p.y = pos.y - floor.t;
    return this.step;
  }

  get visible(): boolean { return this.above || this.clock < this.until; }

  notice(a: Live): void {
    if (a.look || a.stare || a.act || (a.doing !== 'stand' && a.doing !== 'walk')) return;
    const watching = (this.watches.get(a) ?? 0) > this.clock;
    if (!this.above && !watching) return;
    const at = this.eyes, head = a.pos.y + (a.who.kind === 'child' ? 1.24 : 1.58);
    const dx = at.x - a.pos.x, dz = at.z - a.pos.z, dy = at.y - head;
    if (dy < -.45 || dy > 6.4 || Math.abs(dx) > 7 || Math.abs(dz) > 7) return;
    const d = Math.hypot(dx, dz), interest = hash2(a.who.seed, 149);
    // An umbrella already in view is easier to follow as it crosses
    // overhead. Do not drop the gaze for just the apex of the pass.
    if (d < .32 || d > 5.1 + 1.9 * interest || dy > (watching ? 1.8 : 1.2) + 2 * d) return;
    const across = (Math.sin(a.facing) * dx + Math.cos(a.facing) * dz) / d;
    if (across < (watching ? -.15 : .2 - .22 * interest)) return;
    const r = Math.hypot(d, dy);
    if (this.ground.cast(a.pos.x, head, a.pos.z, dx / r, dy / r, dz / r, r - .18)) return;
    if (this.above) {
      const until = this.clock + .38 + .39 * interest;
      this.watches.set(a, until); this.until = Math.max(this.until, until);
    }
    a.look = at;
    // Busy hands stay on their props. The empty-handed may gesture.
    if (a.doing === 'stand' && !a.job && !a.pose && !a.holds?.length && Math.hypot(a.vel.x, a.vel.z) < .18) {
      a.stare = (.47 + .36 * interest) * smooth(.03, .66, across) * smooth(.28, 1.86, dy);
    }
  }
}

// The same air that takes the lanterns up over the gallery can carry an
// open umbrella. Once clear of the rail he has full use of both sticks,
// can fold, dive, or leave by a hook. There is no moving floor.
import type { Controls } from '../../../actors/mover';
import type { Updraft } from '../../../core/place';
import { angDiff, smooth } from '../../../core/rng';
import { M } from '../../../metrics';
import type { Climber } from '../../../move/climber';

const ID = 'dragon gate lantern wind';

export class LanternWind {
  private readonly air: Updraft = { x: -3.4, z: 115.4, r: 8.7, y0: 250.15, y1: 270, lift: 3.52, keeps: 1, plunge: true };
  private twist = 0;
  private t = 0;
  private opened = false;
  private active = false;
  private branch: 'first' | 'dive' | 'lift' | 'home' = 'first';
  private low = Infinity;
  private passed = 0;
  private across = 0;
  private along = 0;
  constructor(private readonly hero: Climber, private readonly controls: Controls) {}
  get age(): number { return this.t; }
  /** Progress around the square. An optional dive leaves this circuit
   * and comes back on the windward side of the same roof. */
  get course(): number { return this.branch === 'first' ? this.t : this.branch === 'home' ? this.t - this.passed + 3.53 : 3.53; }
  get diving(): boolean { return this.branch === 'dive'; }
  get lifting(): boolean { return this.branch === 'lift'; }
  get caught(): boolean { return this.low < 249.8 && this.branch === 'home'; }
  get canDive(): boolean {
    const p = this.hero.pos;
    return this.branch === 'first' && this.t >= 2.32 && this.t < 5.72
      && this.hero.st === 'glide' && Math.abs(p.x - 1) < 6.4 && Math.abs(p.z - 114) < 6.7;
  }

  static ready(h: Climber): boolean {
    return h.st === 'move' && h.umbrella && h.grounded && h.stamina > 7
      && h.pos.x < -9 && Math.abs(h.pos.y - 250) < .18 && Math.abs(h.pos.z - 117.6) < 1.5;
  }
  begin(): boolean {
    const h = this.hero;
    if (this.active || !LanternWind.ready(h) || !h.toss(M.jumpSpeed)) return false;
    this.twist = angDiff(h.facing, Math.atan2(7, -2.2));
    this.along = (h.pos.z - 117.6)*.43;
    this.across = (h.pos.x + 10.3)*.35;
    this.active = true;
    h.place.setDraft(ID, this.air);
    this.push(0);
    return true;
  }
  private push(dt: number): void {
    const h = this.hero;
    // Spring nearly straight up to get above the viewer, then cross the
    // rail on the last part of the jump. Gravity still sets the height.
    const f = smooth(.112, .278, this.t);
    // Unwind as the hips come past the post. A quarter turn takes most
    // of the rise. Let the last of it settle just before the catch.
    const span = Math.min(.45, .245 + .097 * Math.abs(this.twist));
    h.facing += this.twist * (smooth(0, span, this.t) - smooth(0, span, this.t - dt));
    h.drive(10.36 * f, -3.17 * f);
  }
  tick(dt: number): 'on' | 'done' {
    const h = this.hero;
    this.t += dt;
    if (!this.active || h.dead || this.t > 21 || h.grounded) return 'done';
    if (!this.opened) {
      if (h.st === 'glide') this.opened = true;
      else if (h.st !== 'move' || this.t > .83) return 'done';
      else if (this.t >= .46 && h.takeWind(this.controls)) this.opened = true;
      else this.push(dt);
      return 'on';
    }
    const a = this.air, p = h.pos;
    // The folded canopy cannot steer. While open, bank across the width of
    // the current. Carry that choice through the turn even after the player
    // moves their thumb back to the lens. The riser itself stays in the well.
    if (h.st === 'glide') {
      const keep = Math.exp(-dt/20);
      this.across = this.across*keep + h.push.x*dt;
      this.along = this.along*keep + h.push.z*dt;
    }
    if (h.st === 'dive' && this.branch === 'first' && this.t > 1.55 && this.t < 6.13) {
      this.branch = 'dive';
      a.x = 1; a.z = 114; a.y0 = 231.7; a.r = 7.5;
      a.lift = 9.34;
    }
    if (this.diving) {
      if (Math.abs(p.x - 1) > 7.55 || Math.abs(p.z - 114) > 7.86 || p.y < a.y0) return 'done';
      if (h.st === 'dive') return 'on';
      if (h.st !== 'glide' || !h.place.updraft(p)) return 'done';
      this.branch = 'lift';
    }
    if (h.st !== 'glide') return 'done';
    if (this.lifting) {
      this.low = Math.min(p.y, this.low);
      if (Math.hypot(p.x - a.x, p.z - a.z) > a.r) return 'done';
      const out = smooth(251, 261, p.y);
      a.x = 1 + 3 * out;
      a.z = 114 - 4.48 * out;
      if (p.y < 261.2 || h.vel.y < 0) return 'on';
      this.branch = 'home';
      this.passed = this.t;
      a.r = 8.7; a.y0 = 250.15;
    }
    // A slow turn above the middle, then the crosswind toward the market
    // and a lee behind its roof. At rest on the stick, return to the walk.
    const t = this.course;
    a.x = -3.4 + 7.64 * smooth(.3, 2.67, t) - 9.12 * smooth(3.32, 7.46, t) - 6.69 * smooth(6.8, 9.28, t);
    a.z = 115.4 - 6.86 * smooth(.76, 4.57, t) + 3.82 * smooth(5.25, 9.11, t);
    // Keep his chosen side of the current through the first turn. Near
    // the edge of the well, let the column draw him in before a dive.
    // A folded umbrella and the vertical return use the unshifted riser.
    const bank = this.branch === 'first'
      ? .86 * smooth(1.3, 2.8, t) * (1 - smooth(5, 7.35, t)) * smooth(7.04, 5.65, Math.hypot(p.x - 1, p.z - 114))
      : 0;
    // The lee spreads along the paving, with little room across the rail.
    // The ordinary glide controller still owns the velocity and contact.
    const lee = smooth(4.18, 8.53, t);
    a.x += (bank + .42 * lee) * Math.tanh(this.across);
    a.z += (bank + 1.18 * lee) * Math.tanh(this.along);
    a.lift = 3.52 * (1 - smooth(4.04, 4.84, t));
    return 'on';
  }
  stop(): void {
    if (this.active) this.hero.place.setDraft(ID, null);
    this.active = false;
  }
}

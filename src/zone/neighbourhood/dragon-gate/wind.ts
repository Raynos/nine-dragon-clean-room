// The same air that takes the lanterns up over the gallery can carry an
// open umbrella. Once clear of the rail he has full use of both sticks,
// can fold, dive, or leave by a hook. There is no moving floor.
import type { Controls } from '../../../actors/mover';
import type { Updraft } from '../../../core/place';
import { angDiff, clamp, smooth } from '../../../core/rng';
import { M } from '../../../metrics';
import type { Climber } from '../../../move/climber';

const ID = 'dragon gate lantern wind';

export class LanternWind {
  private readonly air: Updraft = { x: -3.4, z: 115.4, r: 8.7, y0: 250.15, y1: 270, lift: 3.52, keeps: 1 };
  private t = 0;
  private opened = false;
  private active = false;
  constructor(private readonly hero: Climber, private readonly controls: Controls) {}
  get age(): number { return this.t; }

  static ready(h: Climber): boolean {
    return h.st === 'move' && h.umbrella && h.grounded && h.stamina > 7
      && h.pos.x < -9 && Math.abs(h.pos.y - 250) < .18 && Math.abs(h.pos.z - 117.6) < 1.5;
  }
  begin(): boolean {
    const h = this.hero;
    if (this.active || !LanternWind.ready(h) || !h.toss(M.jumpSpeed)) return false;
    this.active = true;
    h.place.setDraft(ID, this.air);
    this.push();
    return true;
  }
  private push(): void {
    const h = this.hero;
    // Spring nearly straight up to get above the viewer, then cross the
    // rail on the last part of the jump. Gravity still sets the height.
    const f = smooth(.112, .278, this.t);
    const heading = Math.atan2(7, -2.2), by = angDiff(h.facing, heading);
    h.facing += clamp(by, -.154, .154);
    h.drive(10.36 * f, -3.17 * f);
  }
  tick(dt: number): 'on' | 'done' {
    const h = this.hero;
    this.t += dt;
    const t = this.t;
    if (!this.active || h.dead || t > 14 || h.grounded) return 'done';
    if (!this.opened) {
      if (h.st === 'glide') this.opened = true;
      else if (h.st !== 'move' || t > .83) return 'done';
      else if (t >= .46 && h.takeWind(this.controls)) this.opened = true;
      else this.push();
      return 'on';
    }
    if (h.st !== 'glide') return 'done';
    // A slow turn above the middle, then the crosswind toward the market
    // and a lee behind its roof. At rest on the stick, return to the walk.
    const a = this.air;
    a.x = -3.4 + 7.64 * smooth(.3, 2.67, t) - 9.12 * smooth(3.32, 7.46, t) - 6.69 * smooth(6.8, 9.28, t);
    a.z = 115.4 - 6.86 * smooth(.76, 4.57, t) + 3.82 * smooth(5.25, 9.11, t);
    a.lift = 3.52 * (1 - smooth(4.04, 4.84, t));
    return 'on';
  }
  stop(): void {
    if (this.active) this.hero.place.setDraft(ID, null);
    this.active = false;
  }
}

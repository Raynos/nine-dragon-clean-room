import type { Footfall } from '../audio/body-sounds';
import { RULES } from '../combat/data';
import type { Vec } from '../core/hook';
import { clamp, smooth } from '../core/rng';
import { M } from '../metrics';

const NECK = M.bodyRadius + 2*M.bodyHalfHeight;
const vertical = (aspect: number) => 66 + 10*smooth(1.5,.5,aspect);
/** His eyes move back about the base of the skull as he tips his
 * chin towards the shaft. The near plane stays within the capsule. */
const under = (pitch: number) => .085*smooth(.18,.88,pitch);

/** Sight past the lower fist. A moving lapel or a low first frame of
 * deployment should never send the look through the floor. */
export function underGrip(palm: Vec, yaw: number, aspect: number): number {
  const y = palm.y-RULES.eyeHeight;
  const ahead = -Math.sin(yaw)*palm.x - Math.cos(yaw)*palm.z;
  const top = Math.atan(.68*Math.tan(vertical(aspect)*Math.PI/360));
  const want = Math.atan2(y,ahead+.08) - top;
  return clamp(Math.atan2(y,ahead+under(want))-top,.42,.95);
}

// Exact critically damped spring. Even when a picture takes 50 ms
// the impulse can peak between frames without adding energy.
class Motion {
  x = 0;
  v = 0;
  reset(): void { this.x = this.v = 0; }
  advance(dt: number, rate: number): void {
    const k = Math.exp(-rate*dt), d = (this.v + rate*this.x)*dt;
    this.x = (this.x + d)*k;
    this.v = (this.v - rate*d)*k;
  }
}

/** The view from inside the capsule. Taking aim is immediate and
 * independent of the rider's heading. A planted boot transfers some
 * weight to that side, even when the sound of the step is muted. */
export class Eyes {
  readonly eye = { x: 0, y: 0, z: 0 };
  readonly look = { yaw: 0, pitch: 0 };
  readonly hero = false;
  bend = 0;
  roll = 0;
  fov = 66;
  near = .035;
  private readonly last = { x: 0, y: 0, z: 0 };
  private readonly x = new Motion();
  private readonly z = new Motion();
  private readonly y = new Motion();
  private live = false;
  private planted = false;
  private stair = 0;
  private breath = 0;
  private effort = 0;

  reset(): void {
    this.live = false;
    this.x.reset(); this.y.reset(); this.z.reset();
    this.stair = this.breath = this.effort = this.roll = this.bend = 0;
  }

  stepOn({ side, facing, strength, landing }: Pick<Footfall,'side'|'facing'|'strength'|'landing'>): void {
    if (!this.live) return;
    const shift = landing ? 0 : (side === 'L' ? .315 : -.315)*strength;
    this.x.v += shift*Math.cos(facing);
    this.z.v -= shift*Math.sin(facing);
    this.y.v -= (landing ? 1.55 : .83)*strength;
    this.effort = Math.min(1,this.effort+.12*strength);
  }

  step(dt: number, feet: Vec, look: { yaw: number; pitch: number }, grounded: boolean, aspect: number, shakes: number, suspended = false): this {
    const dy = feet.y-this.last.y, walk = Math.hypot(feet.x-this.last.x, feet.z-this.last.z);
    if (dt > .25 || Math.hypot(walk,dy) > Math.max(1,dt*42)) this.reset();
    if (this.live && dt > 0) {
      this.x.advance(dt,10); this.z.advance(dt,10); this.y.advance(dt,20);
      this.effort *= Math.exp(-dt/4);
      this.breath += dt*(1.5+this.effort*2);
      // Spread a tread over the ankle and knee travel. Follow the
      // interpolated feet directly on a lift, a jump or a plunge.
      const step = grounded && this.planted && Math.abs(dy) < .35 && walk > .002;
      const decay = Math.exp(-22*dt);
      this.stair = clamp(this.stair*decay - (step ? dy*(1-decay)/(22*dt) : 0),-.12,.078);
    }
    this.live = true; this.planted = grounded;
    this.last.x = feet.x; this.last.y = feet.y; this.last.z = feet.z;
    const gain = clamp(shakes,0,1);
    const x = gain*clamp(this.x.x,-.015,.015), z = gain*clamp(this.z.x,-.015,.015);
    const air = Math.sin(this.breath)*(.0015+.001*this.effort);
    // A look down pivots from the base of the neck. Put both eyes in
    // front of his lapels, without taking the lens outside the capsule.
    const down = this.bend = smooth(.25,.884,-look.pitch);
    const y = RULES.eyeHeight + this.stair + gain*(clamp(this.y.x,-.042,0)+air) - .051*down;
    const neckOffset = Math.max(0,y-NECK), radius = M.bodyRadius-.055;
    const reach = Math.min(.242*down, Math.sqrt(radius*radius-neckOffset*neckOffset)-Math.hypot(x,z))
      - (suspended ? under(look.pitch) : 0);
    const left = x-Math.sin(look.yaw)*reach, ahead = z-Math.cos(look.yaw)*reach;
    this.eye.x = feet.x+left; this.eye.y = feet.y+y; this.eye.z = feet.z+ahead;
    this.look.yaw = look.yaw; this.look.pitch = look.pitch;
    this.roll = clamp((z*Math.sin(look.yaw)-x*Math.cos(look.yaw))*.43,-.007,.007);
    this.fov = vertical(aspect);
    // The entire near plane has to fit, including its outside corners
    // looking up at an awning on the way down a flight of stairs.
    const tangent = Math.tan(this.fov*Math.PI/360);
    const room = M.bodyRadius - Math.hypot(left,ahead,neckOffset) - .01;
    this.near = Math.min(.035,room/Math.hypot(1,tangent,tangent*aspect));
    return this;
  }
}

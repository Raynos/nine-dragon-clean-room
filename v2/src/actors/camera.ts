// The third-person camera: a spring arm. The lens is a ball, and everywhere it goes it travels there from
// inside the hero's own body through clear space: up to the look point, out to the shoulder, back along the
// boom with the shake already in it. So it cannot end in a solid or behind a wall, however tight the alley,
// and there is no least distance to break that. Plain numbers, no three.js: the tests run it headless.
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_VEIL, G_WORLD, type Physics } from '../core/physics';
import { angDiff, clamp, damp, lerp, vnoise } from '../core/rng';
import { M } from '../metrics';

/** the near plane: M.lensRadius must hold all of it, at any window shape (tests/camera.test.ts) */
export const NEAR = 0.1;
export const FOV_WIDE = 52;
export const FOV_TALL = 74;
/** highest point of the hero's capsule axis: a lens ball here is always inside the body */
const NECK = M.bodyRadius + 2 * M.bodyHalfHeight;
/** nearer the body's middle than this, and there is nothing to see but the inside of a coat */
export const CLEAR = 2 * M.bodyRadius + M.lensRadius;
/** kept off what it touched, so the next leg starts free */
const GAP = 0.01;
/** the look point stays this far under a roof or a cloth: hard against a sloping one, every way back from there is shut at once */
const UNDER = 0.35;

export class SpringCamera {
  yaw = 0;
  pitch = -0.08;
  roll = 0;
  fov = FOV_WIDE;
  /** the lens */
  readonly eye: Vec = { x: 0, y: 0, z: 0 };
  /** where it looks, shake and all */
  readonly look = { yaw: 0, pitch: 0 };
  /** lens to look point, now */
  arm = 0;
  /** extra field of view from speed (degrees) */
  speedFov = 0;
  /** aboard a ride: its own rails and walls do not stop the lens (a closed car must be drawn cut away) */
  riding = false;
  /** ... and where a rider who leaves the camera alone looks, from how high over where it is on foot (core/rides.ts) */
  outlook: { yaw: number; lift: number } | null = null;
  private lift = 0;
  /** A shot someone asks for on top of where the player points it (combat/framing.ts): a tilt (rad), the boom
   *  let out by this factor (and this much faster than it eases out on foot), the look point raised (m). The player's own yaw and pitch stay as they are. */
  readonly shot = { tilt: 0, boom: 1, rise: 0, haste: 1 };
  /** the corners of the way the arm took: over the feet, then out at the shoulder */
  readonly hub: Vec = { x: 0, y: 0, z: 0 };
  readonly shoulder: Vec = { x: 0, y: 0, z: 0 };
  private readonly feet: Vec = { x: 0, y: 0, z: 0 };
  private side = 0;
  private slope = 0;
  private trauma = 0;
  private idle = 0;
  private t = 0;

  constructor(private phys: Physics) {}

  turn(dx: number, dy: number): void {
    if (dx || dy) this.idle = 0;
    this.yaw -= dx;
    this.pitch = clamp(this.pitch - dy, -1.35, 1.3);
  }
  /** turned by the game, not by the player */
  ease(dyaw: number): void { this.yaw += dyaw; }
  /** seconds since the player last turned it */
  get handsOff(): number { return this.idle; }
  shake(amount: number): void { this.trauma = Math.min(1, this.trauma + amount * this.shakes); }
  /** how much of every shake they want (ui/settings.ts) */
  shakes = 1;

  /** how far a point is from the upright line through a body standing at `feet`: the lens may be short of boom and still well over their head */
  private off(p: Vec, feet: Vec): number { return Math.hypot(p.x - feet.x, p.y - clamp(p.y, feet.y + M.bodyRadius, feet.y + NECK), p.z - feet.z); }
  /** the hero is drawn only when the lens is clear of the body */
  get heroShown(): boolean { return this.off(this.eye, this.feet) > CLEAR; }

  private sweep(p: Vec, dx: number, dy: number, dz: number, max: number, gap = GAP): number {
    const free = this.phys.sweepBall(M.lensRadius, p.x, p.y, p.z, dx, dy, dz, max, this.riding ? G_WORLD : G_WORLD | G_PLATFORM);
    const open = free < max ? Math.max(0, free - gap) : max;
    // not behind a cloth or a shutter either (aboard, they go by); one that hangs on the hero's own head counts for nothing
    if (this.riding || open <= 0) return open;
    const veil = this.phys.sweepBall(M.lensRadius, p.x, p.y, p.z, dx, dy, dz, open, G_VEIL);
    return veil < open && veil > GAP ? Math.max(0, veil - gap) : open;
  }

  private pivot(tall: boolean, rise = this.shot.rise): number { return (tall ? M.pivotTall : M.pivotWide) + rise + this.lift; }
  private boomAt(pitch: number, tall: boolean): number { return (tall ? M.boomTall : M.boomWide) * (1 + clamp(-pitch, -0.9, 1) * 0.28) * this.shot.boom; }
  /** the whole boom at this window shape, as the player has it pitched */
  boom(aspect: number): number { return this.boomAt(clamp(this.pitch + this.shot.tilt, -1.35, 1.3), aspect < 1); }
  /** Where the lens would come to rest, turned this way: the same legs as update(), with no easing and no shake. */
  probe(feet: Vec, aspect: number, yaw: number, pitch: number, out: Vec, rise = this.shot.rise): number {
    const tall = aspect < 1, pivot = this.pivot(tall, rise), cp = Math.cos(pitch), boom = this.boomAt(pitch, tall);
    out.x = feet.x; out.y = feet.y + Math.min(NECK, pivot); out.z = feet.z;
    out.y += this.sweep(out, 0, 1, 0, pivot - NECK, UNDER);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw), side = this.sweep(out, rx, 0, rz, tall ? M.shoulderTall : M.shoulderWide);
    out.x += rx * side; out.z += rz * side;
    const bx = Math.sin(yaw) * cp, by = -Math.sin(pitch), bz = Math.cos(yaw) * cp, free = this.sweep(out, bx, by, bz, boom);
    out.x += bx * free; out.y += by * free; out.z += bz * free;
    return free / boom;
  }

  /**
   * @param feet the hero's feet
   * @param follow the hero's heading and level speed: the camera drifts behind a runner who leaves it alone
   */
  update(dt: number, feet: Vec, aspect: number, follow?: { facing: number; speed: number }): void {
    this.t += dt;
    this.idle += dt;
    // how steep the ground is they run on (a fall or a jump is not ground): down a stair the lens looks down it, not out over it
    const run = Math.hypot(feet.x - this.feet.x, feet.z - this.feet.z), up = feet.y - this.feet.y;
    this.slope = damp(this.slope, run > 1e-3 && run < 1 && Math.abs(up) < run ? up / run : 0, 2.5, dt);
    Object.assign(this.feet, feet);
    if (follow && this.idle > 1.6 && follow.speed > 3) {
      const d = angDiff(this.yaw, follow.facing + Math.PI);
      if (Math.abs(d) < 0.76 * Math.PI) this.yaw += d * Math.min(1, dt * 0.9);
      this.pitch = damp(this.pitch, -0.1 + clamp(this.slope, -0.7, 0.4) * 0.55, Math.abs(this.slope) > 0.15 ? 1.6 : 0.5, dt);
    }
    const o = this.outlook;
    this.lift = damp(this.lift, (o?.lift ?? 0) * (aspect < 1 ? 1 : 0.5), 1.2, dt); // (a wide picture has less room below)
    if (o && this.idle > 1.6) {
      this.yaw += angDiff(this.yaw, o.yaw) * Math.min(1, dt * 1.1);
      this.pitch = damp(this.pitch, -0.15 * o.lift, 0.8, dt);
    }
    const tall = aspect < 1;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma * this.trauma;
    const n = (o: number) => vnoise(this.t * 34 + o, o * 7.3) * 2 - 1;

    const pitch = clamp(this.pitch + this.shot.tilt, -1.35, 1.3), pivot = this.pivot(tall);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), cp = Math.cos(pitch);
    const fx = -Math.sin(this.yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(this.yaw) * cp;

    // up to the look point, then out to the shoulder: in at once, out with ease
    const e = this.eye;
    e.x = feet.x; e.y = feet.y + Math.min(NECK, pivot); e.z = feet.z;
    e.y += this.sweep(e, 0, 1, 0, pivot - NECK, UNDER);
    Object.assign(this.hub, e);
    const side = this.sweep(e, rx, 0, rz, tall ? M.shoulderTall : M.shoulderWide);
    this.side = Math.min(side, damp(this.side, side, M.boomOut, dt));
    e.x += rx * this.side; e.z += rz * this.side;
    Object.assign(this.shoulder, e);

    // the boom, aimed at the place the shaken lens wants; looking up pulls it in, looking down lets it out
    const boom = this.boomAt(pitch, tall);
    const bx = -fx * boom + n(41) * s * 0.12, by = -fy * boom + n(51) * s * 0.12, bz = -fz * boom;
    const len = Math.hypot(bx, by, bz);
    const free = this.sweep(e, bx / len, by / len, bz / len, len);
    this.arm = Math.min(free, damp(this.arm, free, M.boomOut * this.shot.haste, dt));
    e.x += (bx / len) * this.arm; e.y += (by / len) * this.arm; e.z += (bz / len) * this.arm;

    this.look.yaw = this.yaw + n(11) * s * 0.045;
    this.look.pitch = pitch + n(1) * s * 0.045;
    this.roll = n(31) * s * 0.05;
    this.fov = lerp(FOV_WIDE, FOV_TALL, tall ? 1 : 0) + this.speedFov;
  }
}

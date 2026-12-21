// The third-person camera: a spring arm. The lens is a ball, and everywhere it goes it travels there from
// inside the hero's own body through clear space: up to the look point, out to the shoulder, back along the
// boom with the shake already in it. So it cannot end in a solid or behind a wall, however tight the alley,
// and there is no least distance to break that. Plain numbers, no three.js: the tests run it headless.
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_SHELL, G_VEIL, G_WORLD, type Physics } from '../core/physics';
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
/** Nothing but the floor is seen steeper than `floor` (rad). A wall at the hero's back pushes the lens into their coat, and they are gone from the picture. With less room than `least` to
 *  the body (m; `enough` to be done with it) it looks for another place: from higher up, and, while the player leaves it alone
 *  for so long (s), from farther round. [how much lower it looks], [how far round] (rad), and how fast it goes there and back (1/s) */
const CRAMPED = { least: 1.5, enough: 1.85, down: [0, 0.35, 0.7, 1.05], round: [0, 0.45, 0.9, 1.4, 2, 2.7], idle: 0.3, post: 0.6, every: 0.1, go: 7, back: 2, floor: -0.9 } as const;
/** the look point stays this far under a roof or a cloth: hard against a sloping one, every way back from there is shut at once */
const UNDER = 0.35;
/** Give the player time to start walking after a deliberate camera turn. */
const FOLLOW_IDLE = 1.6;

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
  readonly shot = { tilt: 0, boom: 1, rise: 0, haste: 1, side: 0 };
  /** the corners of the way the arm took: over the feet, then out at the shoulder */
  readonly hub: Vec = { x: 0, y: 0, z: 0 };
  readonly shoulder: Vec = { x: 0, y: 0, z: 0 };
  private readonly feet: Vec = { x: 0, y: 0, z: 0 };
  /** how much lower it looks than the player asks, to have the hero in the picture (rad, 0 or less) */
  relief = 0;
  /** down the sights it looks where the player points it and nowhere else (combat/lens.ts) */
  aims = false;
  /** somebody else has found the place for it: it looks for no other (game/talk-cam.ts) */
  placed = false;
  private out = { down: 0, round: 0 };
  private outT = 0;
  private hid = 0;
  private side = 0;
  private armCrowded = false;
  private slope = 0;
  private trauma = 0;
  private idle = 0;
  private orbitWait: number = CRAMPED.idle;
  private t = 0;

  constructor(private phys: Physics) {}

  turn(dx: number, dy: number): void {
    if (dx || dy) { this.idle = 0; this.orbitWait = FOLLOW_IDLE; this.out.round = 0; }
    this.yaw -= dx;
    this.pitch = clamp(this.pitch - dy, -1.35, 1.3);
  }
  /** turned by the game, not by the player */
  ease(dyaw: number): void { this.yaw += dyaw; }
  /** seconds since the player last turned it */
  get handsOff(): number { return this.idle; }
  shake(amount: number): void { this.trauma = Math.min(1, this.trauma + amount * this.shakes); }
  /** knocked to one side (rad), and the picture closed in (degrees, under 0) or thrown open: both are gone again in a moment */
  kick(yaw: number, pitch: number): void { this.kicked.yaw += yaw * this.shakes; this.kicked.pitch += pitch * this.shakes; }
  punch(deg: number): void { this.punched += deg * this.shakes; }
  private readonly kicked = { yaw: 0, pitch: 0 };
  private punched = 0;
  /** how much of every shake they want (ui/settings.ts) */
  shakes = 1;

  /** how far a point is from the upright line through a body standing at `feet`: the lens may be short of boom and still well over their head */
  private off(p: Vec, feet: Vec): number { return Math.hypot(p.x - feet.x, p.y - clamp(p.y, feet.y + M.bodyRadius, feet.y + NECK), p.z - feet.z); }
  /** the hero is drawn only when the lens is clear of the body */
  get heroShown(): boolean { return this.off(this.eye, this.feet) > CLEAR; }

  private sweep(p: Vec, dx: number, dy: number, dz: number, max: number, gap = GAP): number {
    const free = this.phys.sweepBall(M.lensRadius, p.x, p.y, p.z, dx, dy, dz, max, G_WORLD | G_SHELL | (this.riding ? 0 : G_PLATFORM));
    const open = free < max ? Math.max(0, free - gap) : max;
    // not behind a cloth or a shutter either (aboard, they go by); one that hangs on the hero's own head counts for nothing
    if (this.riding || open <= 0) return open;
    const veil = this.phys.sweepBall(M.lensRadius, p.x, p.y, p.z, dx, dy, dz, open, G_VEIL);
    if (veil >= open) return open;
    // A shelf can touch the outer lens sphere without touching its centre.
    // Only escape a fitting that already encloses the eye itself.
    if (veil <= GAP && this.phys.holds(NEAR * .4, p, G_VEIL)) return open;
    return Math.max(0, veil - gap);
  }

  /** Look around the other shoulder when the preferred side is against
   * a fitting. Both legs stay swept, including the spring on the way back.
   * The portrait lens is centred, so it needs clearance on either side. */
  private slide(p: Vec, floor: number, rx: number, rz: number, tall: boolean, dt?: number): number {
    const side = (tall ? M.shoulderTall : M.shoulderWide) + this.shot.side;
    if (this.riding || this.aims || this.placed) {
      const end = this.sweep(p, rx, 0, rz, side);
      return dt === undefined ? end : clamp(damp(this.side, end, M.boomOut, dt), 0, end);
    }
    const reach = Math.max(.48, side);
    if (!side && (dt === undefined || this.side === 0) &&
      !this.phys.holds(reach + M.lensRadius, p, G_WORLD | G_PLATFORM | G_SHELL | G_VEIL)) return 0;
    // In landscape the lens rides over the right shoulder. Feel one body
    // width beyond that shoulder so it can tuck in before a corner hits
    // the boom. The portrait view starts centred.
    const margin = tall ? 0 : 2 * M.bodyRadius;
    let right = this.sweep(p, rx, 0, rz, reach + margin);
    if (right === reach + margin && side === reach && (dt === undefined || this.side >= 0))
      return dt === undefined ? side : Math.min(side, damp(this.side, side, M.boomOut, dt));
    let left = this.sweep(p, -rx, 0, -rz, reach);

    // A pendant at shoulder height can pinch both sides. Try a little
    // lower on the vertical segment already swept above the neck.
    const room = Math.max(left, right);
    if (room < M.lensRadius && p.y > floor + NECK + .15) {
      const high = p.y;
      p.y -= Math.min(high - floor - NECK, M.lensRadius - room);
      const r = this.sweep(p, rx, 0, rz, reach + margin), l = this.sweep(p, -rx, 0, -rz, reach);
      if (Math.max(r, l) > room + .14) { right = r; left = l; }
      else p.y = high;
    }
    const target = clamp(Math.min(side, right) + right - left - margin, -left, Math.min(reach, right));
    if (dt === undefined) return target;
    const rate = !tall && target < this.side ? 2 * M.boomOut : M.boomOut;
    // A post can change the preferred shoulder in one tick. Ease that
    // move at most half as fast as a run. Keep the collision limits last
    // so a real obstruction can always pull the shoulder in immediately.
    const step = .5 * M.runSpeed * dt;
    const wanted = damp(this.side, target, rate, dt);
    const offset = clamp(tall ? wanted : clamp(wanted, this.side - step, this.side + step), -left, right);
    return Math.abs(offset) < .001 ? 0 : offset;
  }

  // The back of the camera rises when the player looks down. Probe above
  // the requested height as well, so a sloping ceiling lowers the shoulder
  // before the spring arm hits it. The chest is on the same capsule axis.
  private liftPoint(p: Vec, feet: Vec, pivot: number, pitch: number): void {
    // Only duck for a downward view the player asked for. The automatic
    // pitch adjustment can otherwise lower the shoulder while looking up.
    const down = -Math.max(pitch, this.pitch + this.shot.tilt);
    const lean = this.riding || this.aims || this.placed ? 0 : clamp(down / .12, 0, 1);
    const base = NECK - M.bodyRadius * lean;
    const room = lerp(UNDER, 2 * M.bodyRadius, lean);
    p.x = feet.x; p.y = feet.y + Math.min(base, pivot); p.z = feet.z;
    const up = Math.max(0, pivot - base);
    p.y += Math.min(up, this.sweep(p, 0, 1, 0, up + room * lean, room));
  }

  private pivot(tall: boolean, rise = this.shot.rise): number { return (tall ? M.pivotTall : M.pivotWide) + rise + this.lift; }
  private boomAt(pitch: number, tall: boolean): number { return (tall ? M.boomTall : M.boomWide) * (1 + clamp(-pitch, -0.9, 1) * 0.28) * this.shot.boom; }
  /** the whole boom at this window shape, as the player has it pitched */
  boom(aspect: number): number { return this.boomAt(clamp(this.pitch + this.shot.tilt, -1.35, 1.3), aspect < 1); }
  /** Where the lens would come to rest, turned this way: the same legs as update(), with no easing and no shake. */
  probe(feet: Vec, aspect: number, yaw: number, pitch: number, out: Vec, rise = this.shot.rise): number {
    const tall = aspect < 1, pivot = this.pivot(tall, rise), cp = Math.cos(pitch), boom = this.boomAt(pitch, tall);
    this.liftPoint(out, feet, pivot, pitch);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw), side = this.slide(out, feet.y, rx, rz, tall);
    out.x += rx * side; out.z += rz * side;
    const bx = Math.sin(yaw) * cp, by = -Math.sin(pitch), bz = Math.cos(yaw) * cp, free = this.sweep(out, bx, by, bz, boom);
    out.x += bx * free; out.y += by * free; out.z += bz * free;
    return free / boom;
  }

  /** are the hero's chest and head in the picture from there, with nothing before them? */
  private shows(e: Vec, yaw: number, pitch: number, feet: Vec, aspect: number): boolean {
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan(((aspect < 1 ? FOV_TALL : FOV_WIDE) * Math.PI) / 360), x = feet.x - e.x, z = feet.z - e.z;
    for (const up of [1.2, 1.6]) {
      const y = feet.y + up - e.y, ahead = -sy * cp * x + sp * y - cy * cp * z, d = Math.hypot(x, y, z);
      if (ahead < 0.1 || Math.abs(cy * x - sy * z) > 0.92 * ahead * tv * aspect || Math.abs(sy * sp * x + cp * y + cy * sp * z) > 0.95 * ahead * tv) return false;
      if (d > M.bodyRadius && this.phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - M.bodyRadius, G_WORLD | G_PLATFORM | G_SHELL | G_VEIL)) return false;
    }
    return true;
  }
  private readonly tried: Vec = { x: 0, y: 0, z: 0 };
  /** where else the lens could be when there is no room for it here: the least it has to turn */
  private wayOut(feet: Vec, aspect: number): { down: number; round: number } {
    const none = { down: 0, round: 0 }, pitch = clamp(this.pitch + this.shot.tilt, -1.35, 1.3), room = (down: number, round: number): number => {
      const yaw = this.yaw + round, tilt = Math.min(pitch, Math.max(CRAMPED.floor, pitch - down)); this.probe(feet, aspect, yaw, tilt, this.tried);
      return this.shows(this.tried, yaw, tilt, feet, aspect) ? this.off(this.tried, feet) : Math.min(0.6, 0.4 * this.off(this.tried, feet));
    };
    const had = room(0, 0), begun = this.out.down !== 0 || this.out.round !== 0;
    if (this.riding || this.aims || this.placed || had >= (begun ? CRAMPED.enough : CRAMPED.least)) { this.hid = 0; return none; }
    // (a post they walk past is no reason to turn: only one they stay behind)
    if (!begun && this.off(this.eye, feet) > CRAMPED.least && (this.hid += CRAMPED.every) < CRAMPED.post) return none;
    let best = none, least = Infinity, most = 0;
    const still = this.orbitWait === 0;
    for (const down of CRAMPED.down) for (const round of still ? CRAMPED.round : [0]) for (const s of round ? [1, -1] : [1]) {
      const r = Math.min(room(down, round * s), CRAMPED.enough), cost = round + down * 1.6;
      // (what is begun is gone on with; and where nothing is enough, the most there is)
      if (r > most + 0.05 || (r > most - 0.05 && cost - (this.out.round * s > 0 ? 0.3 : 0) < least)) { most = Math.max(most, r); least = cost; best = { down: Math.min(0, Math.max(CRAMPED.floor - pitch, -down)), round: round * s }; }
    }
    return best;
  }

  /**
   * @param feet the hero's feet
   * @param follow the hero's heading and level speed: the camera drifts behind a runner who leaves it alone
   * @param move movement input, including when a wall or train stops the hero
   */
  update(dt: number, feet: Vec, aspect: number, follow?: { facing: number; speed: number }, move?: { x: number; y: number }): void {
    this.t += dt;
    this.idle += dt;
    // Walking is camera-relative. Orbiting to dodge an obstruction also
    // steers the hero. Use height and arm length until the stick rests,
    // and discard a turn already in progress on the first moving frame.
    this.orbitWait = Math.max(0, this.orbitWait - dt);
    const moving = !!(move?.x || move?.y);
    if (moving) {
      this.orbitWait = Math.max(CRAMPED.idle, this.orbitWait);
      this.out.round = 0;
    }
    // how steep the ground is they run on (a fall or a jump is not ground): down a stair the lens looks down it, not out over it
    const run = Math.hypot(feet.x - this.feet.x, feet.z - this.feet.z), up = feet.y - this.feet.y;
    this.slope = damp(this.slope, run > 1e-3 && run < 1 && Math.abs(up) < run ? up / run : 0, 2.5, dt);
    Object.assign(this.feet, feet);
    if (follow && this.idle > FOLLOW_IDLE && follow.speed > 3) {
      const d = angDiff(this.yaw, follow.facing + Math.PI);
      if (Math.abs(d) < 0.76 * Math.PI) this.yaw += d * Math.min(1, dt * 0.9);
      this.pitch = damp(this.pitch, -0.1 + clamp(this.slope, -0.7, 0.4) * 0.55, Math.abs(this.slope) > 0.15 ? 1.6 : 0.5, dt);
    }
    const o = this.outlook;
    this.lift = damp(this.lift, (o?.lift ?? 0) * (aspect < 1 ? 1 : 0.5), 1.2, dt); // (a wide picture has less room below)
    if (o && this.idle > FOLLOW_IDLE) {
      this.yaw += angDiff(this.yaw, o.yaw) * Math.min(1, dt * 1.1);
      this.pitch = damp(this.pitch, -0.15 * o.lift, 0.8, dt);
    }
    const tall = aspect < 1;
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma * this.trauma;
    const n = (o: number) => vnoise(this.t * 34 + o, o * 7.3) * 2 - 1;

    if ((this.outT -= dt) <= 0) { this.outT = CRAMPED.every; this.out = this.wayOut(feet, aspect); }
    this.relief = damp(this.relief, this.out.down, this.out.down ? CRAMPED.go : CRAMPED.back, dt);
    if (this.out.round && this.orbitWait === 0) { const turn = this.out.round * (1 - Math.exp(-4 * dt)); this.yaw += turn; this.out.round -= turn; }
    const own = clamp(this.pitch + this.shot.tilt, -1.35, 1.3), pitch = Math.min(own, Math.max(CRAMPED.floor, own + this.relief)), pivot = this.pivot(tall);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw), cp = Math.cos(pitch);
    const fx = -Math.sin(this.yaw) * cp, fy = Math.sin(pitch), fz = -Math.cos(this.yaw) * cp;

    // up to the look point, then out to the shoulder: in at once, out with ease
    const e = this.eye;
    this.liftPoint(e, feet, pivot, pitch);
    this.side = this.slide(e, feet.y, rx, rz, tall, dt);
    Object.assign(this.hub, e);
    e.x += rx * this.side; e.z += rz * this.side;
    Object.assign(this.shoulder, e);

    // the boom, aimed at the place the shaken lens wants; looking up pulls it in, looking down lets it out
    const boom = this.boomAt(pitch, tall);
    const bx = -fx * boom + n(41) * s * 0.12, by = -fy * boom + n(51) * s * 0.12, bz = -fz * boom;
    const len = Math.hypot(bx, by, bz);
    const free = this.sweep(e, bx / len, by / len, bz / len, len);
    const eased = damp(this.arm, free, M.boomOut * this.shot.haste, dt);
    const recover = moving && !this.riding && !this.aims && !this.placed;
    // While the obstruction has the lens in the Courier's coat, let the
    // boom follow a receding surface at running speed. Return to the
    // spring as soon as there is room to draw the Courier again.
    const opening = recover && this.armCrowded ? Math.max(eased, this.arm + M.runSpeed * dt) : eased;
    this.arm = Math.min(free, opening);
    e.x += (bx / len) * this.arm; e.y += (by / len) * this.arm; e.z += (bz / len) * this.arm;
    this.armCrowded = recover && (this.armCrowded || eased >= free) && !this.heroShown;

    const back = Math.exp(-11 * dt);
    this.kicked.yaw *= back; this.kicked.pitch *= back; this.punched *= Math.exp(-8 * dt);
    this.look.yaw = this.yaw + n(11) * s * 0.045 + this.kicked.yaw;
    this.look.pitch = pitch + n(1) * s * 0.045 + this.kicked.pitch;
    this.roll = n(31) * s * 0.05;
    this.fov = lerp(FOV_WIDE, FOV_TALL, tall ? 1 : 0) + this.speedFov + this.punched;
  }
}

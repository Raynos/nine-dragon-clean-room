// The last step of every camera there is: play, fight, fall, climb, talk, ride. Whatever they ask for, the lens itself gets there
// like a thing with weight. It may move as fast as it likes, but its speed changes only so much from one picture to the next:
// it never starts, turns back or stops in one. The way it looks is held to the same rule.
//
// Not held to it: what the player's own thumb turns (at once, always), and a cut. A wall that comes between does not pull it in at
// once either: it comes in fast, over a few pictures, and what stands between is cut away as long (`near` in camera.ts).
// Plain numbers, no three.js. Tests: tests/steady/.
import type { Vec } from '../core/hook';
import { angDiff, clamp } from '../core/rng';

export const STEADY = {
  /** the lens's speed changes by no more than this, a second (m/s): 1.5 m/s in a sixtieth ... */
  push: 90,
  /** ... or, at speed, by what stops it within this far (m): or it would run on through him when he lands */
  within: 2,
  /** a wall will be between them in a moment: it comes in with this many times the push, which is still no jump */
  hurry: 3.5,
  /** the way it looks: rad/s, a second */
  spin: 24,
  /** how briskly it closes on where it should be (1/s) */
  close: 12, face: 16,
  /** and never faster than this on top of how fast he goes himself (m/s): coming in before a wall while he runs, and catching up when he flies */
  gain: [20, 9],
  /** and coming in because of a wall, no farther than this in one picture (m), over how far he goes himself */
  reel: 0.23,
  /** out of a wall it only brushes it goes by itself, from so near (m) */
  brush: 0.4,
  /** so near to him (m) it takes care not to run past its place */
  coat: 1.2,
  /** nobody moves so fast (m/s): he was put somewhere else, and that is a cut */
  jump: 70,
} as const;
/** what the lens's speed may change by in so long (m/s), at this speed */
export const pushAt = (speed: number, dt: number, hurry = false): number => Math.max(STEADY.push * (hurry ? STEADY.hurry : 1), (speed * speed) / (2 * STEADY.within)) * dt;

const STILL: Vec = { x: 0, y: 0, z: 0 };
const take = (to: Vec, from: Vec): void => { to.x = from.x; to.y = from.y; to.z = from.z; };

export class SteadyLens {
  readonly eye: Vec = { x: 0, y: 0, z: 0 };
  yaw = 0; pitch = 0;
  /** it is on its way in before a wall that is coming */
  hurried = false;
  private readonly v: Vec = { x: 0, y: 0, z: 0 };
  /** as fast as it went in the last picture, from where it was to where it is */
  private readonly seen: Vec = { x: 0, y: 0, z: 0 };
  private yv = 0; private pv = 0;
  private readonly want: Vec = { x: 0, y: 0, z: 0 };
  private readonly wallRate: Vec = { x: 0, y: 0, z: 0 };
  private sliding = false;
  private readonly feet: Vec = { x: 0, y: 0, z: 0 };
  private readonly hub: Vec = { x: 0, y: 0, z: 0 };
  private wantYaw = 0; private wantPitch = 0;
  private fresh = true;

  /** the next picture is a cut: it is simply there */
  cut(): void { this.fresh = true; }

  /**
   * @param to where the lens should be, and `yaw`, `pitch` how it should look
   * @param pivot what the arm hangs from: the shoulder; `hub`: what the thumb turns it all about, the look point over him
   * @param thumb what the player turned since the last picture
   * @param free how far a lens may go from the look point towards a place, as a share of the way (1: all of it)
   * @param wall one is coming, or there already
   * @param coat where it has to be instead, if from there it would see nothing but the inside of his coat
   * @param off the shortest way out of a wall it touches
   */
  step(dt: number, to: Vec, yaw: number, pitch: number, feet: Vec, pivot: Vec, hub: Vec, thumb: { yaw: number; pitch: number }, free: (to: Vec) => number, wall = false, coat?: (at: Vec) => Vec | null, off?: (at: Vec) => Vec | null): void {
    const had = this.hurried;
    this.hurried = false;
    const gone = Math.hypot(feet.x - this.feet.x, feet.y - this.feet.y, feet.z - this.feet.z);
    if (dt <= 0 && !this.fresh) return;
    if (this.fresh || gone > Math.max(1.5, STEADY.jump * dt) || Math.abs(angDiff(this.wantYaw, yaw) - thumb.yaw) > 0.7) return this.put(to, yaw, pitch, feet, hub);
    // the thumb first: all there is goes round with it
    if (thumb.yaw || thumb.pitch) {
      this.yaw += thumb.yaw; this.pitch += thumb.pitch; this.wantYaw += thumb.yaw; this.wantPitch += thumb.pitch;
      this.round(this.eye, thumb); this.round(this.want, thumb);
    }
    const n = Math.max(1, Math.ceil(dt * 60 - 1e-6)), h = dt / n, { v, eye, want } = this, old = { ...eye }, was = this.seen;
    // how fast he goes, and how fast what it wants goes round him: it goes with both, and does not trail behind
    const f = { x: (feet.x - this.feet.x) / dt, y: (feet.y - this.feet.y) / dt, z: (feet.z - this.feet.z) / dt };
    const yr = clamp(angDiff(this.wantYaw, yaw) / dt, -6, 6), pr = clamp((pitch - this.wantPitch) / dt, -4, 4);
    // While a wall holds the lens in, let it brake under the same limits.
    // Once clear on the right side of the wall, an orbit is free to move
    // sideways. Keeping the pull-in limit until the orbit comes to rest
    // would let the view turn much faster than the arm can follow.
    const stop = Math.hypot(to.x - pivot.x, to.y - pivot.y, to.z - pivot.z), over = Math.hypot(eye.x - pivot.x, eye.y - pivot.y, eye.z - pivot.z) - stop;
    // Judge the remaining reach in the moving player's frame. In world
    // space a departing car can spend a frame's travel beyond the limit.
    const orbit = !wall && Math.abs(yr) > .25;
    const pulling = had && (orbit
      ? Math.hypot(eye.x + f.x * dt - pivot.x, eye.y + f.y * dt - pivot.y, eye.z + f.z * dt - pivot.z) > stop + .05
      : over > .05 || Math.hypot(v.x - f.x, v.y - f.y, v.z - f.z) > 3);
    const hurry = this.hurried = (wall && over > .25) || pulling, push = STEADY.push * (hurry ? STEADY.hurry : 1);
    // When the shot rises over a fight the shoulder rises independently
    // of his feet. Bound the wall pull relative to that moving shoulder.
    // During a fast drop, including the lens still braking on landing,
    // it has to follow the body directly.
    const falling = Math.min(f.y, v.y) < -STEADY.gain[1];
    if (hurry && !falling) f.y = (hub.y - this.hub.y) / dt;
    const g = { x: (to.x - want.x) / dt - f.x, y: (to.y - want.y) / dt - f.y, z: (to.z - want.z) / dt - f.z };
    // A sweep grazing trim may alternate between two nearby contact
    // points. Average the two velocities, keeping position and thumb live.
    const brush = wall && !falling && Math.hypot(g.x, g.y, g.z) * dt < STEADY.brush;
    if (brush) for (const a of ['x', 'y', 'z'] as const) {
      const rate = g[a];
      if (this.sliding) g[a] = (rate + this.wallRate[a]) * .5;
      this.wallRate[a] = rate;
    }
    this.sliding = brush;
    const fast = Math.hypot(g.x, g.y, g.z), k = fast > STEADY.gain[0] ? STEADY.gain[0] / fast : 1;
    const gain = hurry ? Math.min(STEADY.gain[0], STEADY.reel / dt) : clamp(STEADY.gain[0] - 0.5 * Math.hypot(f.x, f.y, f.z), STEADY.gain[1], STEADY.gain[0]);
    for (let i = 1; i <= n; i++) {
      const u = i / n, ex = want.x + (to.x - want.x) * u - eye.x, ey = want.y + (to.y - want.y) * u - eye.y, ez = want.z + (to.z - want.z) * u - eye.z;
      const most = pushAt(Math.hypot(v.x, v.y, v.z), h, hurry), e = Math.hypot(ex, ey, ez), s = e > 1e-6 ? Math.min(STEADY.close * e, gain, Math.sqrt(0.8 * push * e)) / e : 0;
      const aim = { x: g.x * k + ex * s, y: g.y * k + ey * s, z: g.z * k + ez * s };
      if (hurry) { const l = Math.hypot(aim.x, aim.y, aim.z), q = l > gain ? gain / l : 1; aim.x *= q; aim.y *= q; aim.z *= q; }
      // (towards him never faster than it can stop where it should be: a hand's breadth farther and it is in his coat)
      const ix = pivot.x - eye.x, iy = pivot.y - eye.y, iz = pivot.z - eye.z, il = Math.hypot(ix, iy, iz);
      if (il > 1e-3) {
        const inward = (aim.x * ix + aim.y * iy + aim.z * iz) / il, may = Math.sqrt(1.4 * push * Math.max(0, il - Math.min(stop, STEADY.coat)));
        if (inward > may) { const less = (inward - may) / il; aim.x -= ix * less; aim.y -= iy * less; aim.z -= iz * less; }
      }
      const dx = f.x + aim.x - v.x, dy = f.y + aim.y - v.y, dz = f.z + aim.z - v.z, d = Math.hypot(dx, dy, dz), c = d > most ? most / d : 1;
      v.x += dx * c; v.y += dy * c; v.z += dz * c;
      eye.x += v.x * h; eye.y += v.y * h; eye.z += v.z * h;
      // and the way it looks
      const a = angDiff(this.yaw, this.wantYaw + yr * dt * u), b = this.wantPitch + pr * dt * u - this.pitch, r = Math.hypot(a, b), q = r > 1e-6 ? Math.min(STEADY.face * r, Math.sqrt(0.8 * STEADY.spin * r)) / r : 0;
      const da = yr + a * q - this.yv, db = pr + b * q - this.pv, w = Math.hypot(da, db), m = w > STEADY.spin * h ? (STEADY.spin * h) / w : 1;
      this.yv += da * m; this.pv += db * m;
      this.yaw += this.yv * h; this.pitch += this.pv * h;
    }
    take(want, to); take(this.feet, feet); take(this.hub, hub); this.wantYaw = yaw; this.wantPitch = pitch;
    // (near enough is there)
    if (Math.hypot(angDiff(this.yaw, yaw), this.pitch - pitch) < 1e-4 && Math.hypot(this.yv, this.pv) < 0.01) this.face(yaw, pitch);
    // it touches a wall: along it, if that is no more than it may do by itself. Otherwise it goes on as it was, through it
    const open = free(eye);
    if (open < 1) {
      let x = pivot.x + (eye.x - pivot.x) * open, y = pivot.y + (eye.y - pivot.y) * open, z = pivot.z + (eye.z - pivot.z) * open;
      // (the way to where it should be is clear: over on to that, just as far out, when that is the smaller step)
      const out = Math.hypot(eye.x - pivot.x, eye.y - pivot.y, eye.z - pivot.z), far = Math.hypot(to.x - pivot.x, to.y - pivot.y, to.z - pivot.z), u = far > 1e-6 ? Math.min(1, out / far) : 1;
      const x2 = pivot.x + (to.x - pivot.x) * u, y2 = pivot.y + (to.y - pivot.y) * u, z2 = pivot.z + (to.z - pivot.z) * u;
      if (Math.hypot(x2 - eye.x, y2 - eye.y, z2 - eye.z) < Math.hypot(x - eye.x, y - eye.y, z - eye.z)) { x = x2; y = y2; z = z2; }
      // (or straight out of the wall: it slides along one a hand's breadth deep, and the way to him is long)
      const o = off?.(eye);
      if (o && Math.hypot(o.x - eye.x, o.y - eye.y, o.z - eye.z) < Math.hypot(x - eye.x, y - eye.y, z - eye.z)) ({ x, y, z } = o);
      if (Math.hypot(x - eye.x, y - eye.y, z - eye.z) < STEADY.brush) this.over({ x, y, z }, old, was, f, dt, hurry);
    }
    const out = coat?.(eye);
    if (out) this.over(out, old, was, f, dt, hurry);
    for (const a of ['x', 'y', 'z'] as const) this.seen[a] = (eye[a] - old[a]) / dt;
  }
  /** over to there in this picture, or as far that way as it may go without a jolt, and against him (`f`: how he goes) no farther than a wall may pull it */
  private over(to: Vec, old: Vec, was: Vec, f: Vec, dt: number, hurry: boolean): void {
    const s = { x: (to.x - old.x) / dt, y: (to.y - old.y) / dt, z: (to.z - old.z) / dt }, own = Math.hypot(s.x - f.x, s.y - f.y, s.z - f.z), slow = own > STEADY.reel / dt ? STEADY.reel / dt / own : 1;
    for (const a of ['x', 'y', 'z'] as const) s[a] = f[a] + (s[a] - f[a]) * slow;
    const change = Math.hypot(s.x - was.x, s.y - was.y, s.z - was.z), most = pushAt(Math.hypot(was.x, was.y, was.z), dt, hurry), c = change > most ? most / change : 1;
    for (const a of ['x', 'y', 'z'] as const) { this.v[a] = was[a] + (s[a] - was[a]) * c; this.eye[a] = old[a] + this.v[a] * dt; }
  }
  /** it looks just so, from now */
  face(yaw: number, pitch: number): void { this.yaw = this.wantYaw = yaw; this.pitch = this.wantPitch = pitch; this.yv = this.pv = 0; }
  private put(to: Vec, yaw: number, pitch: number, feet: Vec, hub: Vec): void {
    this.sliding = false;
    this.fresh = false; take(this.eye, to); take(this.want, to); take(this.feet, feet); take(this.hub, hub);
    this.yaw = this.wantYaw = yaw; this.pitch = this.wantPitch = pitch;
    take(this.seen, STILL);
    this.v.x = this.v.y = this.v.z = this.yv = this.pv = 0;
  }
  /** turned about the look point (as it was in the last picture) as the thumb turns the picture */
  private round(p: Vec, by: { yaw: number; pitch: number }): void {
    const { x: ox, y: oy, z: oz } = this.hub, s = Math.sin(by.yaw), c = Math.cos(by.yaw), x0 = p.x - ox, z0 = p.z - oz, x = x0 * c + z0 * s, z = z0 * c - x0 * s, y = p.y - oy;
    // up and down in the plane the lens looks in
    const bx = Math.sin(this.yaw), bz = Math.cos(this.yaw), out = x * bx + z * bz, sp = Math.sin(by.pitch), cp = Math.cos(by.pitch), o2 = out * cp + y * sp;
    p.x = ox + x + bx * (o2 - out); p.z = oz + z + bz * (o2 - out); p.y = oy + y * cp - out * sp;
  }
}

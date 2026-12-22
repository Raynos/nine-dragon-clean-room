// Open on both people, then cut over a shoulder to the speaker's face.
// Choices show both unless a reaction is held across the question. A cut and
// never a swing, no two of them soon after each other, and always from the same side of the line between the two. A picture
// is taken only from where nothing solid and nobody stands in it: where there is no such place it stays on both, and where
// there is none for both the plain camera has the talk (talk-cam.ts).
import { CLEAR, FOV_TALL, FOV_WIDE, type SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_VEIL, G_WORLD, type Physics } from '../core/physics';
import { angDiff, clamp, lerp, smooth } from '../core/rng';
import { M } from '../metrics';

/** somebody in the talk: the floor they stand on, and their eyes */
export interface Talker { feet: Vec; eyes: Vec }
export interface Talk {
  /** whoever the hero talks with now */
  who: Talker; hero: Talker;
  /** whose words are on the screen: theirs, the hero's, or nobody's that can be seen */
  speaks: 'who' | 'hero' | null;
  /** which person it is, and whether there is something to choose */
  id: unknown; choices: boolean;
  /** Stay on the listener while a reply is being considered. */
  reaction?: boolean;
  /** one line and no more: not worth a cut */
  brief: boolean;
  /** everybody else who stands about */
  others: readonly Vec[];
}
export interface Pose { eye: Vec; yaw: number; pitch: number; fov: number }
export type View = 'both' | 'who' | 'hero';

/** the lens of both is so much narrower than the one on foot */
const NARROW = 0.62;
/** Minimum seconds between ordinary reverse cuts and before an opening or prompted portrait. */
export const APART = 2.5, OPENS = 1.2;
/** chin to brow (m), and how much of the picture's height it fills on a phone upright, on a phone on its side, on a desktop */
export const FACE = 0.2;
const SHARE = { tall: 0.145, low: 0.235, wide: 0.18 } as const;
/** a window lower than this is a phone on its side */
const LOW = 1.9;
/** eyes a third from the top */
const EYES = 1 / 3;
/** points of a face that must be clear: [up from the eyes, across] (m); then of what is under it, which had better be */
const POINTS = [[0, 0], [0.1, 0], [-0.13, 0], [-0.03, 0.09], [-0.03, -0.09]] as const, CHEST = [[-0.35, 0], [-0.38, 0.16], [-0.38, -0.16]] as const;
/** the hat: how wide, from where and to where over the eyes (m); the coat; and anybody else */
const HAT = { r: 0.44, from: -0.06, to: 0.4 } as const, COAT = M.bodyRadius + 0.05, BODY = 0.3;
/** a lens this near to somebody is in their hair (m) */
const ROOM = 0.6;
/** over the other one's shoulder: so far behind them, so far to the side, so far over their eyes (m) */
const BACK = [1, 1.4, 0.75, 1.9] as const, SIDE = [0.62, 0.78, 0.52, 0.95, 1.15] as const, OVER = [-0.02, 0.12, -0.18] as const;
/** the Courier's face is under a brim: from lower down, and nearer */
const UNDER = -0.22, HATTED = 1.2;
/** or from between them: so far from the face (m), so far round from the line to the other one (rad) */
const NEAR = [1.7, 1.35, 2.2] as const, ROUND = [0.4, 0.6, 0.25, 0.85, 1.1] as const;
/** both: behind the hero, to the side, over their eyes (m) */
const BEHIND = [2.5, 3.1, 2, 3.8, 1.2, 0.8] as const, BESIDE = [1, 1.4, 0.7, 1.9, 2.5] as const, ABOVE = [0.1, 0.35, -0.2] as const;
/** the lens goes in on a face by so much of its angle, in so many seconds */
const CREEP = 0.05, CREEPS = 6;
/** from the camera on foot to the first picture, and back (s) */
const GLIDE = 0.55;
/** somebody who has gone so far from where they were is looked for again (m) */
const MOVED = 0.6;

export class TalkLens {
  /** what is shown, since when, and what from */
  view: View = 'both';
  pose: Pose | null = null;
  /** how often it has cut, for who counts */
  cuts = 0;
  private who: unknown = null;
  private shown = '';
  private t = 0;
  private cutAt = -Infinity;
  private side = 0;
  private from: Pose | null = null;
  private gone = 0;
  private reacting = false;
  private push = 0;
  private lastZoom = 1;
  private stood: { who: Vec; hero: Vec } | null = null;
  private none = new Set<string>();
  constructor(private readonly phys: Physics) {}

  get on(): boolean { return this.pose !== null; }

  /** After the camera on foot has been worked out: puts the talk's own picture over it. `null`: nobody talks */
  update(dt: number, talk: Talk | null, cam: SpringCamera, aspect: number): void {
    const foot: Pose = { eye: { ...cam.eye }, yaw: cam.look.yaw, pitch: cam.look.pitch, fov: cam.fov };
    if (!talk) return this.leave(dt, cam, foot);
    const first = !this.stood, key = (v: View): string => (v === 'hero' ? v : `${v} ${String(talk.id)}`);
    if (first) { this.t = 0; this.cutAt = -Infinity; this.cuts = 0; this.side = 0; this.none.clear(); this.push = 0; this.reacting = false; }
    this.t += dt; this.gone = 0;
    const moved = !first && Math.max(this.who === talk.id ? far(this.stood!.who, talk.who.feet) : 0, far(this.stood!.hero, talk.hero.feet)) > MOVED;
    if (moved) this.none.clear();
    // A portrait holds across a question and its choices, even if the
    // Courier spoke last. Give a previously obstructed angle one fresh
    // search when the question starts. A player who advanced past the
    // question may reach the choice before the ordinary reverse cut. Give
    // that prompt the same minimum settling time as an opening shot.
    if (talk.reaction && !this.reacting) this.none.delete(key('who'));
    this.reacting = !!talk.reaction;
    const speaker = this.reacting ? 'who' : talk.speaks;
    let to: View = first || (talk.choices && !this.reacting) || talk.brief || !speaker || this.none.has(key(speaker)) ? 'both' : speaker;
    const wait = this.reacting && talk.choices && to === 'who' && this.view !== 'who' ? OPENS : APART;
    if (first || (this.t - this.cutAt >= wait && this.t >= OPENS && (moved || key(to) !== this.shown))) {
      let p = this.plan(to, talk, aspect);
      // (no place for the face alone: both of them, then)
      if (!p && to !== 'both') { this.none.add(key(to)); to = 'both'; p = !moved && key(to) === this.shown ? this.pose : this.plan(to, talk, aspect); }
      // from the camera on foot it goes there, if the way is free; else that is a cut as well
      if (first) this.from = p && this.free(foot.eye, p.eye) ? foot : null;
      else if (p !== this.pose) { this.from = null; this.cutAt = this.t; this.cuts++; }
      this.pose = p; this.view = to; this.shown = key(to); this.who = talk.id;
      this.stood = { who: { ...talk.who.feet }, hero: { ...talk.hero.feet } };
    }
    if (!this.pose) return;
    const k = this.from ? smooth(0, 1, Math.min(1, this.t / GLIDE)) : 1;
    if (k >= 1) this.from = null;
    // Ease in during the question. Keep the face in the top third, clear
    // of the reply buttons on a portrait phone. Release on the reverse cut.
    if (this.view !== 'who') this.push = 0;
    else this.push += ((this.reacting ? 1 : 0) - this.push) * (1 - Math.exp(-3.8 * dt));
    const zoom = this.view === 'both' ? 1 : 1 - CREEP * Math.min(1, (this.t - this.cutAt) / CREEPS);
    this.lastZoom = zoom * (1 - 0.215 * this.push);
    this.put(cam, this.from ? blend(this.from, this.pose, k) : this.pose, this.lastZoom);
    // the camera on foot waits behind the hero, looking at whoever it is
    cam.yaw += angDiff(cam.yaw, Math.atan2(talk.hero.feet.x - talk.who.feet.x, talk.hero.feet.z - talk.who.feet.z)) * (1 - Math.exp(-5 * dt));
  }
  /** the talk is over: back to the camera on foot, along a free way or at once */
  private leave(dt: number, cam: SpringCamera, foot: Pose): void {
    if (!this.pose) { this.stood = null; return; }
    if (this.stood) {
      this.stood = null; this.gone = 0;
      if (!this.free(this.pose.eye, foot.eye)) { this.pose = null; return; }
      // Start the return at the lens angle the player last saw.
      this.pose = { ...this.pose, fov: this.pose.fov * this.lastZoom };
    }
    if ((this.gone += dt) >= GLIDE) { this.pose = null; return; }
    this.put(cam, blend(this.pose, foot, smooth(0, 1, this.gone / GLIDE)), 1);
  }
  /** a way for the lens, in a straight line */
  private free(a: Vec, b: Vec): boolean { const d = far(a, b); return d < 0.01 || this.phys.sweepBall(M.lensRadius - 0.01, a.x, a.y, a.z, (b.x - a.x) / d, (b.y - a.y) / d, (b.z - a.z) / d, d, G_WORLD | G_PLATFORM | G_VEIL) >= d; }
  private put(cam: SpringCamera, p: Pose, zoom: number): void { Object.assign(cam.eye, p.eye); cam.look.yaw = p.yaw; cam.look.pitch = p.pitch; cam.fov = p.fov * zoom; cam.roll = 0; }

  // ---------------------------------------------------------------- where to stand
  /** the best picture of it there is, or none */
  plan(view: View, talk: Talk, aspect: number): Pose | null {
    const s = view === 'hero' ? talk.hero : talk.who, o = view === 'hero' ? talk.who : talk.hero, dx = o.feet.x - s.feet.x, dz = o.feet.z - s.feet.z, d = Math.hypot(dx, dz);
    if (d < 0.5) return null;
    const ux = dx / d, uz = dz / d;
    let best: Pose | null = null, most = -Infinity;
    const take = (eye: Vec, cost: number, side: number): void => {
      if (-cost + 1 <= most) return;
      const pose = view === 'both' ? this.two(eye, talk, aspect) : close(eye, s.eyes, aspect, view === 'hero' ? HATTED : 1);
      if (!pose) return;
      const got = this.clear(pose, view, s, o, talk, aspect);
      if (got < 0) return;
      const score = got - cost - (this.side && side !== this.side && view !== 'both' ? 0.7 : 0);
      if (score > most) { most = score; best = pose; kept = side; }
    };
    let kept = 0;
    // (the side of the line between the two that the lens is on, seen from the hero towards whoever it is)
    const way = view === 'hero' ? -1 : 1, low = view === 'hero' ? UNDER : 0;
    if (view === 'both') for (const [b, back] of BEHIND.entries()) for (const [n, beside] of BESIDE.entries()) for (const [u, up] of ABOVE.entries()) for (const k of [1, -1])
      take({ x: o.eyes.x + ux * back - uz * beside * k, y: o.eyes.y + up, z: o.eyes.z + uz * back + ux * beside * k }, b * 0.06 + n * 0.05 + u * 0.06, k);
    else {
      for (const [b, back] of BACK.entries()) for (const [n, beside] of SIDE.entries()) for (const [u, over] of OVER.entries()) for (const k of [1, -1])
        take({ x: o.eyes.x + ux * back - uz * beside * k, y: (low ? s.eyes.y : lerp(o.eyes.y, s.eyes.y, 0.5)) + over + low, z: o.eyes.z + uz * back + ux * beside * k }, b * 0.06 + n * 0.05 + u * 0.05, k * way);
      const a = Math.atan2(ux, uz);
      for (const [r, off] of NEAR.entries()) for (const [n, round] of ROUND.entries()) for (const [u, over] of OVER.entries()) for (const k of [1, -1])
        take({ x: s.eyes.x + Math.sin(a - round * k) * off, y: s.eyes.y + over + low, z: s.eyes.z + Math.cos(a - round * k) * off }, 0.35 + r * 0.05 + n * 0.05 + u * 0.05, k * way);
    }
    if (best && !this.side) this.side = kept;
    return best;
  }

  /** both in the picture: whoever speaks to one side of it, the hero from behind at the other */
  private two(eye: Vec, { who, hero }: Talk, aspect: number): Pose | null {
    const tall = aspect < 1, fov = (tall ? FOV_TALL : FOV_WIDE) * NARROW, tv = Math.tan((fov * Math.PI) / 360), th = tv * aspect;
    const a = bearing(eye, who.eyes), b = bearing(eye, hero.eyes), apart = angDiff(a, b), half = Math.atan(th);
    if (Math.abs(apart) > half * 1.45) return null;
    // (a little nearer to the middle for the one who has a face)
    const yaw = a + apart * 0.45, level = Math.hypot(who.eyes.x - eye.x, who.eyes.z - eye.z), pitch = Math.atan2(who.eyes.y - eye.y, level) - Math.atan((tall ? 0.22 : 0.3) * tv);
    return Math.abs(pitch) > 0.6 ? null : { eye, yaw, pitch, fov };
  }

  /** -1: that will not do. Else how good it is, 0 to 1 and a little */
  private clear(p: Pose, view: View, s: Talker, o: Talker, talk: Talk, aspect: number): number {
    const { eye: e } = p;
    if (Math.hypot(e.x - s.feet.x, e.z - s.feet.z) < CLEAR || Math.hypot(e.x - o.feet.x, e.z - o.feet.z) < ROOM + 0.1) return -1;
    for (const q of talk.others) if (Math.abs(q.y - s.feet.y) < 2.5 && Math.hypot(e.x - q.x, e.z - q.z) < ROOM) return -1;
    const at = (t: Vec, up: number, across: number): Vec => { const dx = t.x - e.x, dz = t.z - e.z, l = Math.hypot(dx, dz) || 1; return { x: t.x - (dz / l) * across, y: t.y + up, z: t.z + (dx / l) * across }; };
    for (const [up, across] of POINTS) { const q = at(s.eyes, up, across), on = spot(p, q, aspect); if (Math.abs(on.x) > 0.88 || on.y > 0.92 || on.y < (aspect < 1 ? -0.3 : view === 'both' ? 0.02 : -0.2) || this.before(e, q, o, talk)) return -1; }
    if (view === 'both') {
      // (the hero's hat and shoulders, at least)
      const h = spot(p, { ...o.eyes, y: o.eyes.y + 0.2 }, aspect);
      if (Math.abs(h.x) > 0.8 || h.y > 0.95 || h.y < -0.6 || !this.sees(e, o.eyes)) return -1;
    }
    if (this.solid(e)) return -1;
    let good = 0.6 + (0.2 * CHEST.filter(([up, across]) => !this.before(e, at(s.eyes, up, across), o, talk)).length) / CHEST.length;
    // the other one's shoulder at the edge says where we are
    if (view !== 'both') { const q = spot(p, { x: o.eyes.x, y: o.eyes.y - 0.3, z: o.eyes.z }, aspect), half = Math.abs(q.x) - 0.3 / Math.max(0.3, q.far * Math.tan((p.fov * Math.PI) / 360) * aspect); if (q.far > 0.3 && half < 1) good += 0.2; }
    return good;
  }
  /** is there something or somebody between the eye and that point? */
  private before(e: Vec, q: Vec, o: Talker, talk: Talk): boolean {
    if (between(e, q, o.feet, COAT, 0, o.eyes.y + 0.1 - o.feet.y) || (o === talk.hero && between(e, q, o.feet, HAT.r, o.eyes.y + HAT.from - o.feet.y, o.eyes.y + HAT.to - o.feet.y))) return true;
    for (const b of talk.others) if (between(e, q, b, BODY, 0, 1.8)) return true;
    return !this.sees(e, q);
  }
  private sees(e: Vec, q: Vec): boolean { const x = q.x - e.x, y = q.y - e.y, z = q.z - e.z, d = Math.hypot(x, y, z); return !this.phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - 0.1, G_WORLD | G_PLATFORM | G_VEIL); }
  /** the lens's ball in a wall */
  private solid(e: Vec): boolean { return this.phys.holds(M.lensRadius, e, G_WORLD | G_PLATFORM | G_VEIL); }
}

const far = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const bearing = (e: Vec, p: Vec): number => Math.atan2(e.x - p.x, e.z - p.z);
function blend(a: Pose, b: Pose, k: number): Pose {
  return { eye: { x: lerp(a.eye.x, b.eye.x, k), y: lerp(a.eye.y, b.eye.y, k), z: lerp(a.eye.z, b.eye.z, k) }, yaw: a.yaw + angDiff(a.yaw, b.yaw) * k, pitch: lerp(a.pitch, b.pitch, k), fov: lerp(a.fov, b.fov, k) };
}
/** a face alone, as large as it must be, the eyes a third from the top and a little to the side they look to */
function close(eye: Vec, s: Vec, aspect: number, more: number): Pose {
  const share = more * (aspect < 1 ? SHARE.tall : aspect > LOW ? SHARE.low : SHARE.wide), dx = s.x - eye.x, dy = s.y - eye.y, dz = s.z - eye.z, level = Math.hypot(dx, dz), d = Math.hypot(level, dy);
  const tv = clamp(FACE / share / 2 / d, 0.1, 0.7);
  return { eye, yaw: bearing(eye, s), pitch: Math.atan2(dy, level) - Math.atan(tv * EYES), fov: (Math.atan(tv) * 360) / Math.PI };
}
/** where a point is in the picture, -1 to 1 each way, and how far ahead (m) */
export function spot(p: Pose, q: Vec, aspect: number): { x: number; y: number; far: number } {
  const x = q.x - p.eye.x, y = q.y - p.eye.y, z = q.z - p.eye.z, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), sp = Math.sin(p.pitch), cp = Math.cos(p.pitch), tv = Math.tan((p.fov * Math.PI) / 360), ahead = -sy * cp * x + sp * y - cy * cp * z;
  return ahead < 0.05 ? { x: 9, y: 9, far: ahead } : { x: (cy * x - sy * z) / (ahead * tv * aspect), y: (sy * sp * x + cp * y + cy * sp * z) / (ahead * tv), far: ahead };
}
/** does the line from `e` to `q` go through an upright drum over `feet`? */
export function between(e: Vec, q: Vec, feet: Vec, r: number, from: number, to: number): boolean {
  const x = q.x - e.x, y = q.y - e.y, z = q.z - e.z, f = x * x + z * z, hx = feet.x - e.x, hz = feet.z - e.z;
  if (f < 1e-6) return false;
  const t = (hx * x + hz * z) / f, off = Math.hypot(hx - x * t, hz - z * t);
  if (off >= r) return false;
  const half = Math.sqrt((r * r - off * off) / f), a = Math.max(0, t - half), b = Math.min(1, t + half);
  if (a >= b) return false;
  const y0 = e.y + y * a - feet.y, y1 = e.y + y * b - feet.y;
  return Math.max(y0, y1) > from && Math.min(y0, y1) < to;
}

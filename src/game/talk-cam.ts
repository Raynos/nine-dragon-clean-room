// The camera while somebody talks to the hero. Whoever speaks must be seen to speak: their face in the picture, over the
// box with the words, and nothing before it, the hero's own back and wide hat least of all. It stands off to one side of
// the line between the two, as it always has; where a wall, a counter or a narrow room has no place for that it looks for
// another: the other side, farther round, nearer, and at last out of the hero's own eyes, which is clear in any room.
import { CLEAR, type SpringCamera } from '../actors/camera';
import type { Vec } from '../core/hook';
import { G_PLATFORM, G_VEIL, G_WORLD, type Physics } from '../core/physics';
import { angDiff, clamp, damp } from '../core/rng';
import { M } from '../metrics';

/** off the line to them, to either side (rad); the first is the one it likes best */
const OFF = [0.5, 0.7, 0.35, 0.95, 1.25, 1.6] as const;
const PITCH = [-0.1, -0.24, 0.04] as const;
/** and where none of that has them both in the picture: from higher up, over his hat, with [how far off the line] (rad) */
const OVER = [-0.4, -0.55, -0.72] as const, OVER_OFF = [0, 0.2, 0.45, 0.8, 1.25] as const, OVER_BOOM = [0.72, 1, 0.45] as const;
/** what it is worth to have the hero in it as well as the whole face */
const BOTH = 0.7;
/** how much of the boom: a step nearer than on foot, for it is a face that is looked at */
const BOOM = [0.72, 1, 0.5] as const;
/** so little of it that the lens is in the hero's collar, and they are not drawn */
const EYES = 0.02;
/** where a face may be in the picture: across, and up from over the words (a tall picture has more room over them) */
const ACROSS = 0.78, TOP = 0.86, LOW = { tall: -0.32, wide: 0.06 } as const;
/** how far round the hero's middle they hide what is behind (m): the coat, and the hat over it */
const COAT = M.bodyRadius + 0.05, HAT = 0.42, BRIM = 1.5, CROWN = 1.95;
/** what is looked at: [up from the mouth, across] (m), the face first and then the chest */
const FACE = [[0, 0], [0.1, -0.1], [0.1, 0.1], [0.2, 0], [-0.08, 0]] as const, CHEST = [[-0.3, 0], [-0.35, -0.18], [-0.35, 0.18]] as const;
/** it is thought about again so often (s), and changed only for a face that shows this much better */
const EVERY = 0.3, HOLD = 0.2;
/** and it turns no faster than this (rad/s), and takes a moment to begin (rad/s, a second) */
const TURN = 5, START = 12;

export interface Shot { yaw: number; pitch: number; boom: number; /** the share of the face that shows, and what it is worth all in all */ face: number; score: number; /** the hero is in the picture too */ both: boolean }
/** the height of somebody's mouth, for how tall they are (m) */
export const mouthOf = (tall = 1.66): number => tall * 0.91;

export class TalkCam {
  private shot: Shot | null = null;
  private who: unknown = null;
  private wait = 0;
  /** m the arm may be all the way round to there */
  private tight = 0;
  /** rad/s it turns */
  private rate = 0;
  private readonly eye: Vec = { x: 0, y: 0, z: 0 };
  private asked: number[] = [Infinity, 0, 0, 0];
  constructor(private readonly cam: SpringCamera, private readonly phys: Physics) {}

  /** before cam.update(), after the fight's framing. `id`: who speaks; null: nobody does */
  update(dt: number, id: unknown, at: Vec | null, feet: Vec, aspect: number, tall?: number): void {
    const { cam } = this;
    cam.placed = !!at;
    if (!at) { this.shot = null; this.who = null; this.rate = 0; cam.bound = null; return; }
    if (id !== this.who || (this.wait -= dt) <= 0) { const same = id === this.who; this.wait = EVERY; this.who = id; this.shot = this.plan(at, feet, aspect, tall, same ? this.shot : null); this.tight = cam.round(feet, aspect, cam.yaw, cam.yaw + angDiff(cam.yaw, this.shot.yaw), this.shot.pitch); }
    const s = this.shot!;
    // (from one who speaks to another behind him it is half a circle: it goes round, it does not whip)
    // (first in as far as the narrowest place on the way needs it, and then round)
    const left = angDiff(cam.yaw, s.yaw), whole = cam.boom(aspect), out = Math.hypot(cam.eye.x - cam.shoulder.x, cam.eye.y - cam.shoulder.y, cam.eye.z - cam.shoulder.z), narrow = Math.abs(left) > 0.15 && this.tight < whole * s.boom - 0.05;
    const rate = Math.abs(left) > 0.15 && out > Math.max(0.5, Math.min(this.tight, whole * s.boom)) + 0.8 ? 0 : clamp(left * 8, -TURN, TURN);
    this.rate = Math.abs(rate) < Math.abs(this.rate) && rate * this.rate > 0 ? rate : clamp(rate, this.rate - START * dt, this.rate + START * dt);
    cam.yaw += this.rate * dt; cam.bound = { yaw: s.yaw, rate: TURN };
    cam.pitch = damp(cam.pitch, s.pitch, 5, dt);
    cam.shot.boom *= narrow ? Math.max(EYES, this.tight / whole) : s.boom;
  }

  /** the best there is from here; the one it has, if that will do */
  plan(at: Vec, feet: Vec, aspect: number, tall?: number, has: Shot | null = null): Shot {
    const to = Math.atan2(feet.x - at.x, feet.z - at.z), mouth = { x: at.x, y: at.y + mouthOf(tall), z: at.z };
    const look = (yaw: number, pitch: number, boom: number, cost: number): Shot => {
      const { face, all, both } = this.shows(mouth, feet, aspect, yaw, pitch, boom);
      return { yaw, pitch, boom, face, both, score: all + (both && face >= 1 ? BOTH : 0) - cost };
    };
    const now = has && look(has.yaw, has.pitch, has.boom, 0);
    // (where it is not to be had with both of them, it is not asked again until one of them has moved)
    const moved = Math.hypot(feet.x - this.asked[0], feet.z - this.asked[1], at.x - this.asked[2], at.z - this.asked[3]) > 0.05;
    if (now && now.face >= 1 && (now.both || !moved)) return now;
    this.asked = [feet.x, feet.z, at.x, at.z];
    let best: Shot | null = now && { ...now, score: now.score + HOLD };
    const take = (s: Shot): void => { if (!best || s.score > best.score) best = s; };
    for (const [b, boom] of BOOM.entries()) for (const [p, pitch] of PITCH.entries()) for (const [o, off] of OFF.entries()) for (const s of [1, -1]) take(look(to + off * s, pitch, boom, b * 0.12 + p * 0.03 + o * 0.05 + (s < 0 ? 0.02 : 0) + 0.04 * Math.abs(angDiff(this.cam.yaw, to + off * s))));
    if (!(best!.face >= 1 && best!.both)) for (const [b, boom] of OVER_BOOM.entries()) for (const [p, pitch] of OVER.entries()) for (const [o, off] of OVER_OFF.entries()) for (const s of off ? [1, -1] : [1]) take(look(to + off * s, pitch, boom, 0.15 + b * 0.1 + p * 0.06 + o * 0.04 + 0.04 * Math.abs(angDiff(this.cam.yaw, to + off * s))));
    // out of their own eyes: aimed a little under the mouth, and across what the lens stands to the right of them (M.shoulderWide)
    if (best!.face < 1) { const far = Math.hypot(at.x - feet.x, at.z - feet.z); for (const lower of [0, 0.3]) for (const o of aspect < 1 ? [0] : [0, 0.25, 0.5, 0.8, 1.1]) take(look(to + o, clamp(Math.atan2(mouth.y - 0.25 * Math.min(1, far / 1.5) - feet.y - M.bodyRadius - 2 * M.bodyHalfHeight, far) - lower, -1.1, 0.3), EYES, 0.35 + o * 0.05 + lower * 0.1)); }
    return best!;
  }

  private shows(mouth: Vec, feet: Vec, aspect: number, yaw: number, pitch: number, boom: number): { face: number; all: number; both: boolean } {
    const { cam, eye: e } = this, was = cam.shot.boom, tall = aspect < 1;
    cam.shot.boom = boom; cam.probe(feet, aspect, yaw, pitch, e); cam.shot.boom = was;
    const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch), tv = Math.tan((cam.fov * Math.PI) / 360), dx = mouth.x - e.x, dz = mouth.z - e.z, l = Math.hypot(dx, dz) || 1;
    const shown = Math.hypot(e.x - feet.x, e.y - clamp(e.y, feet.y + M.bodyRadius, feet.y + M.bodyRadius + 2 * M.bodyHalfHeight), e.z - feet.z) > CLEAR;
    const share = (points: readonly (readonly [number, number])[], low: number): number => points.filter(([up, side]) => {
      const x = dx - (dz / l) * side, y = mouth.y + up - e.y, z = dz + (dx / l) * side, ahead = -sy * cp * x + sp * y - cy * cp * z, right = cy * x - sy * z, above = sy * sp * x + cp * y + cy * sp * z;
      if (ahead < 0.2 || Math.abs(right) > ahead * tv * aspect * ACROSS || above > ahead * tv * TOP || above < ahead * tv * low) return false;
      return !(shown && this.behind(feet, x, y, z)) && this.open(x, y, z);
    }).length / points.length;
    const face = share(FACE, tall ? LOW.tall : LOW.wide);
    // (his head, or his chest)
    const both = shown && [1.6, 1.15].some((up) => {
      const x = feet.x - e.x, y = feet.y + up - e.y, z = feet.z - e.z, ahead = -sy * cp * x + sp * y - cy * cp * z;
      return ahead > 0.3 && Math.abs(cy * x - sy * z) < ahead * tv * aspect * 0.95 && Math.abs(sy * sp * x + cp * y + cy * sp * z) < ahead * tv * 0.95 && this.open(x, y, z);
    });
    return { face, both, all: 2 * face + (face >= 1 ? 1 : 0) + (face ? 0.4 * share(CHEST, -1) : 0) };
  }
  /** nothing that stands there is between */
  private open(x: number, y: number, z: number): boolean { const { eye: e } = this, d = Math.hypot(x, y, z); return !this.phys.cast(e.x, e.y, e.z, x / d, y / d, z / d, d - 0.12, G_WORLD | G_PLATFORM | G_VEIL); }
  /** does the line from the eye by (x, y, z) go through the hero, hat and all? */
  private behind(feet: Vec, x: number, y: number, z: number): boolean {
    const { eye: e } = this, hx = feet.x - e.x, hz = feet.z - e.z, f = x * x + z * z, t = f > 1e-6 ? (hx * x + hz * z) / f : 0;
    if (t <= 0 || t >= 1) return false;
    const off = Math.hypot(hx - x * t, hz - z * t), at = e.y + y * t - feet.y;
    if (off < COAT && at < CROWN) return true;
    if (off >= HAT) return false;
    // (a line on a slope may pass under the brim beside them and through it a hand farther on)
    const half = Math.sqrt((HAT * HAT - off * off) / f), a = at - y * Math.min(half, t), b = at + y * Math.min(half, 1 - t);
    return Math.max(a, b) > BRIM && Math.min(a, b) < CROWN;
  }
}

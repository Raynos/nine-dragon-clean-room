// Fits a shot to the screen. A shot says what must be in frame, where the lens stands round it and how long the lens is; this
// finds how far back it must go so that all of it is in, on a wide screen and on a tall one, with the faces clear of the
// subtitles. Plain numbers, no three.js.
import type { P3 } from './data';

/** something that must be in frame: a ball */
export interface Subject { at: P3; r: number; /** it must not be under the subtitles */ face: boolean }
/** forward is (-sin yaw, sin pitch, -cos yaw), as the play camera; fov is vertical, in degrees */
export interface Pose { eye: P3; yaw: number; pitch: number; roll: number; fov: number }
/** the part of the screen to fill, -1 to 1 each way */
export interface Room { left: number; right: number; low: number; high: number }

/** no subject nearer the edge than this */
const EDGE = 0.94;
/** The subtitles reach up to here on an iPhone, and faces stay over it. The page knows better for its own screen and type size (ScenePlayer.subsTop). */
export const SUBS_TOP = { wide: -0.46, tall: -0.09 } as const;
export const isTall = (aspect: number): boolean => aspect < 1;
/** a face nearer than this is bent by any lens (m) */
const NEAREST = 0.6;
const RAD = Math.PI / 180;

export function axes(yaw: number, pitch: number) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  return { f: { x: -sy * cp, y: sp, z: -cy * cp }, r: { x: cy, y: 0, z: -sy }, u: { x: sy * sp, y: cp, z: cy * sp } };
}
export const dot = (a: P3, b: P3) => a.x * b.x + a.y * b.y + a.z * b.z;

/** a subject that fills this much, so far off centre; pushed back in where that would cut it */
export function roomOf(fill: number, lead: readonly [number, number]): Room {
  const span = (c: number) => { const m = Math.max(-EDGE + fill, Math.min(EDGE - fill, c)); return [m - fill, m + fill]; };
  const [left, right] = span(lead[0]), [low, high] = span(lead[1]);
  return { left, right, low, high };
}

/** The nearest place, looking this way through this lens, from which every subject is inside the room; with slack to spare one way, they sit in the middle of it. */
export function fit(subjects: readonly Subject[], yaw: number, pitch: number, fov: number, aspect: number, room: Room): Pose {
  const { f, r, u } = axes(yaw, pitch), tv = Math.tan((fov * RAD) / 2), th = tv * aspect;
  const left = room.left * th, right = room.right * th, low = room.low * tv, high = room.high * tv;
  // Seen along f, a subject at (x, y, d) is inside when left <= (x - r - ex) / (d - ed) and (x + r - ex) / (d - ed) <= right,
  // and so up and down. Each bounds the eye (ex, ey, ed) by a straight line, and the greatest ed is where the tightest two cross.
  let aL = Infinity, aR = -Infinity, bL = Infinity, bH = -Infinity, front = Infinity;
  for (const s of subjects) {
    const x = dot(s.at, r), y = dot(s.at, u), d = dot(s.at, f);
    aL = Math.min(aL, x - s.r - left * d); aR = Math.max(aR, x + s.r - right * d);
    bL = Math.min(bL, y - s.r - low * d); bH = Math.max(bH, y + s.r - high * d);
    front = Math.min(front, d - s.r);
  }
  const ed = Math.min((aL - aR) / (right - left), (bL - bH) / (high - low), front - NEAREST);
  const ex = (aL + left * ed + aR + right * ed) / 2, ey = (bL + low * ed + bH + high * ed) / 2;
  return { eye: { x: r.x * ex + u.x * ey + f.x * ed, y: r.y * ex + u.y * ey + f.y * ed, z: r.z * ex + u.z * ey + f.z * ed }, yaw, pitch, roll: 0, fov };
}

/** The same, with the faces over the subtitles: the frame sinks until they are, or they reach the top. */
export function fitFaces(subjects: readonly Subject[], yaw: number, pitch: number, fov: number, aspect: number, fill: number, lead: readonly [number, number], over: number = isTall(aspect) ? SUBS_TOP.tall : SUBS_TOP.wide): Pose {
  for (let up = lead[1]; ; up += 0.05) {
    const p = fit(subjects, yaw, pitch, fov, aspect, roomOf(fill, [lead[0], up]));
    if (up >= EDGE - fill || subjects.every((s) => !s.face || edges(p, s, aspect).low >= over)) return p;
  }
}

/** where a ball lands on the screen, -1 to 1 each way, and how far in front it is */
export function edges(p: Pose, s: { at: P3; r: number }, aspect: number): Room & { d: number } {
  const { f, r, u } = axes(p.yaw, p.pitch), v = { x: s.at.x - p.eye.x, y: s.at.y - p.eye.y, z: s.at.z - p.eye.z }, d = dot(v, f), t = Math.tan((p.fov * RAD) / 2) * d;
  return { left: (dot(v, r) - s.r) / t / aspect, right: (dot(v, r) + s.r) / t / aspect, low: (dot(v, u) - s.r) / t, high: (dot(v, u) + s.r) / t, d };
}
export function inFrame(p: Pose, s: { at: P3; r: number }, aspect: number, edge = 1): boolean {
  const e = edges(p, s, aspect);
  return e.d > 0 && e.left >= -edge && e.right <= edge && e.low >= -edge && e.high <= edge;
}

export const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
/** between two poses, turned about the point they both look at nearby, so a blend swings and does not swerve */
export function between(a: Pose, b: Pose, k: number): Pose {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const m = (x: number, y: number) => x + (y - x) * k, FAR = 6;
  const fa = axes(a.yaw, a.pitch).f, fb = axes(b.yaw, b.pitch).f, eye = { x: m(a.eye.x, b.eye.x), y: m(a.eye.y, b.eye.y), z: m(a.eye.z, b.eye.z) };
  const dx = m(a.eye.x + fa.x * FAR, b.eye.x + fb.x * FAR) - eye.x, dy = m(a.eye.y + fa.y * FAR, b.eye.y + fb.y * FAR) - eye.y, dz = m(a.eye.z + fa.z * FAR, b.eye.z + fb.z * FAR) - eye.z;
  const flat = Math.hypot(dx, dz);
  // (two lenses that face each other have no swing between them: turn evenly)
  const yaw = flat < 1 ? a.yaw + wrap(b.yaw - a.yaw) * k : Math.atan2(-dx, -dz);
  return { eye, yaw, pitch: flat < 1 ? m(a.pitch, b.pitch) : Math.atan2(dy, flat), roll: m(a.roll, b.roll), fov: m(a.fov, b.fov) };
}

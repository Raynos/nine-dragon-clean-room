// Fits a shot to the screen: the proof scene's own solver (tools/hero/scene.ts, frame), made a plain function so the game and the
// tests can ask it about any moment. A shot says what must be in frame, where the lens stands round it and how long it is; the
// lens backs off until all of that fits, on a wide screen and on a tall one. New here: faces stay clear of the subtitles, and
// look room never pushes anyone out of the picture. No three.js.
import type { P3 } from './data';

/** something that must be in frame: a ball */
export interface Subject { at: P3; r: number; /** it must not be under the subtitles */ face: boolean }
/** forward is (-sin yaw, sin pitch, -cos yaw), as the play camera; fov is vertical, in degrees */
export interface Pose { eye: P3; yaw: number; pitch: number; roll: number; fov: number }
/** no subject nearer the edge than this, -1 to 1 */
const EDGE = 0.97;
/** The subtitles reach up to here on an iPhone, and faces stay over it. The page knows better for its own screen and type size (ScenePlayer.subsTop). */
export const SUBS_TOP = { wide: -0.46, tall: -0.09 } as const;
export const isTall = (aspect: number): boolean => aspect < 1;
/** a subject nearer than this is bent by any lens (m) */
const NEAREST = 0.6;
const RAD = Math.PI / 180;

export function axes(yaw: number, pitch: number) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  return { f: { x: -sy * cp, y: sp, z: -cy * cp }, r: { x: cy, y: 0, z: -sy }, u: { x: sy * sp, y: cp, z: cy * sp } };
}
export const dot = (a: P3, b: P3) => a.x * b.x + a.y * b.y + a.z * b.z;
export function aim(from: P3, to: P3): { yaw: number; pitch: number } {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}

/** a shot at one moment, in the world: angles in radians, `push` the distance's scale now */
export interface Framing { az: number; el: number; fov: number; fill: number; push: number; lead: readonly [number, number]; /** the lens stands here */ from?: P3 }

export function frameShot(subjects: readonly Subject[], s: Framing, aspect: number, over: number = isTall(aspect) ? SUBS_TOP.tall : SUBS_TOP.wide): { pose: Pose; centre: P3 } {
  const side = (a: 'x' | 'y' | 'z') => { const v = subjects.map((q) => q.at[a]); return (Math.min(...v) + Math.max(...v)) / 2; };
  const c = { x: side('x'), y: side('y'), z: side('z') }, tv = Math.tan((s.fov * RAD) / 2);
  let eye = s.from;
  if (!eye) {
    // back off until every point fits both ways
    const { f, r, u } = axes(s.az, -s.el), v = tv * s.fill, h = v * aspect;
    let need = NEAREST;
    for (const q of subjects) {
      const o = { x: q.at.x - c.x, y: q.at.y - c.y, z: q.at.z - c.z }, along = -dot(o, f);
      need = Math.max(need, along + (Math.abs(dot(o, u)) + q.r) / v, along + (Math.abs(dot(o, r)) + q.r) / h);
    }
    const d = Math.max(NEAREST, need * s.push);
    eye = { x: c.x - f.x * d, y: c.y - f.y * d, z: c.z - f.z * d };
  }
  // look room: aim beside the subject so it sits off centre (positive is right and up on the screen)
  const a = aim(eye, c), { r, u } = axes(a.yaw, a.pitch), half = Math.hypot(eye.x - c.x, eye.y - c.y, eye.z - c.z) * tv;
  const look = (x: number, y: number): Pose => {
    const dx = -x * half * aspect, dy = -y * half;
    return { eye: eye!, ...aim(eye!, { x: c.x + r.x * dx + u.x * dy, y: c.y + r.y * dx + u.y * dy, z: c.z + r.z * dx + u.z * dy }), roll: 0, fov: s.fov };
  };
  let [x, y] = s.lead, pose = look(x, y);
  const all = (p: Pose) => {
    const e = subjects.map((q) => edges(p, q, aspect));
    return { right: Math.max(...e.map((q) => q.right)), left: Math.min(...e.map((q) => q.left)), high: Math.max(...e.map((q) => q.high)), face: Math.min(1, ...e.filter((_, i) => subjects[i].face).map((q) => q.low)) };
  };
  // less of it when it would cut someone off. (Where the lens was put by hand, so was the picture.)
  if (!s.from) for (let n = 0; n < 20 && x; n++) { const e = all(pose); if (x > 0 ? e.right <= EDGE : e.left >= -EDGE) break; x = Math.abs(x) < 0.03 ? 0 : x * 0.85; pose = look(x, y); }
  for (let n = 0; n < 40; n++) { const e = all(pose); if (e.face >= over || e.high > EDGE - 0.04) break; pose = look(x, (y += 0.03)); }
  return { pose, centre: c };
}

/** where a ball lands on the screen, -1 to 1 each way, and how far in front it is */
export function edges(p: Pose, s: { at: P3; r: number }, aspect: number): { left: number; right: number; low: number; high: number; d: number } {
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

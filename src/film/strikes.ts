// The blows of the stand-ins: a few plain keys each, on the one clock every clip has (0 to 1 the wind-up, 1 the hit, 2 to 3 the
// rest after it). The real clips are src/hero/anim/blows.ts; these are here so that a scene in grey has something to see.
type V3 = readonly [number, number, number];
/** the hand and the way of the blade: left, up, forward */
interface Key { u: number; hand: V3; blade: V3; bend: number; twist: number; crouch: number }
const k = (u: number, hand: V3, blade: V3, bend = 0, twist = 0, crouch = 0): Key => ({ u, hand, blade, bend, twist, crouch });

const CLIPS: Record<string, readonly Key[]> = {
  // from over the right shoulder, down across to the left
  cut: [k(0, [-0.3, 1.05, 0.3], [-0.2, 0.3, 0.9]), k(0.8, [-0.42, 1.78, -0.02], [-0.3, 0.85, -0.4], -6, -34, 0.04), k(1, [-0.06, 1.32, 0.62], [0.12, 0.16, 0.98], 12, 6, 0.12), k(2, [0.3, 0.86, 0.4], [0.75, -0.5, 0.45], 18, 34, 0.14), k(3, [-0.25, 0.98, 0.32], [-0.1, 0.2, 0.95])],
  // flat, from the left back to the right
  back: [k(0, [-0.25, 1.05, 0.3], [-0.1, 0.3, 0.9]), k(0.8, [0.34, 1.25, 0.24], [0.9, 0.15, -0.3], 4, 40, 0.06), k(1, [0, 1.28, 0.64], [0.1, 0.05, 1], 8, 0, 0.1), k(2, [-0.52, 1.2, 0.2], [-0.9, 0, 0.3], 6, -34, 0.1), k(3, [-0.25, 1, 0.32], [-0.1, 0.25, 0.95])],
  thrust: [k(0, [-0.28, 1.05, 0.28], [0, 0.1, 1]), k(0.8, [-0.3, 1.12, -0.06], [0.05, 0.05, 1], 0, -30, 0.12), k(1, [-0.05, 1.3, 0.7], [0, 0.02, 1], 16, 18, 0.18), k(2, [-0.05, 1.3, 0.7], [0, 0.02, 1], 16, 18, 0.18), k(3, [-0.26, 1.05, 0.3], [0, 0.2, 0.98])],
  // both arms up and a full second about it, then straight down
  club: [k(0, [-0.2, 1.1, 0.35], [0, 0.6, 0.8]), k(0.75, [-0.1, 1.95, -0.02], [0.05, 0.6, -0.8], -14, -6, -0.03), k(0.92, [-0.1, 1.98, -0.06], [0.05, 0.5, -0.86], -16, -6, -0.03), k(1, [-0.04, 1.2, 0.62], [0, 0, 1], 24, 4, 0.16), k(2, [0, 0.7, 0.55], [0, -0.45, 0.9], 40, 6, 0.28), k(3, [-0.2, 1.08, 0.34], [0, 0.5, 0.85])],
  // the guard that stops one
  block: [k(0, [-0.2, 1.05, 0.35], [0, 0.4, 0.9]), k(1, [-0.24, 1.52, 0.44], [0.96, 0.16, 0.1], -4, 0, 0.14), k(2, [-0.24, 1.42, 0.36], [0.96, 0.12, 0.1], -2, 0, 0.2), k(3, [-0.25, 1, 0.32], [-0.1, 0.25, 0.95])],
};
export const STRIKE_NAMES = Object.keys(CLIPS);
const mix = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function strikeAt(clip: string, u: number): Omit<Key, 'u'> {
  const keys = CLIPS[clip] ?? CLIPS.cut, i = Math.max(0, keys.findIndex((x) => x.u > u) - 1), a = u >= 3 ? keys.at(-1)! : keys[i], b = u >= 3 ? a : keys[i + 1];
  const n = b.u > a.u ? (u - a.u) / (b.u - a.u) : 1, t = b.u === 1 ? n * n : n * n * (3 - 2 * n), m = (p: number, q: number) => p + (q - p) * t;
  return { hand: mix(a.hand, b.hand, t), blade: mix(a.blade, b.blade, t), bend: m(a.bend, b.bend), twist: m(a.twist, b.twist), crouch: m(a.crouch, b.crouch) };
}

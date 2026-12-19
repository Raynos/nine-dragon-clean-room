// Reads a baked mouth track at any moment, as the face rig's own speech channels (hero/anim/face.ts, FacePose).
// A track says nothing about how it was made: v2/tools/voice bakes it from the clip and its words. No three.js.
import type { FacePose } from '../hero/anim/face';

export const MOUTH = ['jaw', 'wide', 'round', 'funnel', 'upper', 'lower', 'press', 'fv'] as const satisfies readonly (keyof FacePose)[];
export type MouthPose = Record<(typeof MOUTH)[number], number>;

/** seconds, then each channel of MOUTH, 0 to 100: the mouth's aim from this moment until the next key's */
export type MouthKey = readonly number[];
export interface MouthTrack {
  /** seconds, as the clip */
  length: number;
  keys: readonly MouthKey[];
  /** when each word of the line starts, for subtitles that turn a page */
  words: readonly number[];
}
export const mouthPose = (): MouthPose => Object.fromEntries(MOUTH.map((k) => [k, 0])) as MouthPose;

/** Asked for this early (s): lips move before the sound, and the rig itself takes a moment to follow (Face's own easing). */
export const LEAD = 0.05;
const EASE = 0.035;
const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));

/** the mouth `t` seconds into the clip. Same time, same mouth: it keeps nothing, so a scene may jump about in time. */
export function mouthAt(track: MouthTrack | null, t: number, out: MouthPose): MouthPose {
  for (const c of MOUTH) out[c] = 0;
  if (!track || !track.keys.length || t < -LEAD || t >= track.length) return out;
  const k = track.keys, at = t + LEAD, end = (i: number) => (i + 1 < k.length ? k[i + 1][0] : track.length);
  // half the time a change takes; short sounds are still reached
  const half = (i: number) => (i <= 0 || i >= k.length ? EASE : Math.min(EASE, 0.4 * (k[i][0] - k[i - 1][0]), 0.4 * (end(i) - k[i][0])));
  let lo = 0, hi = k.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (k[m][0] <= at) lo = m; else hi = m - 1; }
  for (let i = Math.max(0, lo - 1); i <= Math.min(k.length - 1, lo + 1); i++) {
    const a = half(i), b = half(i + 1);
    const on = ease((at - k[i][0] + a) / (2 * a || 1)) - ease((at - end(i) + b) / (2 * b || 1));
    if (on > 0) MOUTH.forEach((c, j) => { out[c] += (on * k[i][j + 1]) / 100; });
  }
  return out;
}

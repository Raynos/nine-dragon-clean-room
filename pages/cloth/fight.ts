// The fight in the light of the projector: three stand-ins (src/film/people.ts), a loop of twelve seconds. He has a straw hat, a
// scarf and a sword; they have clubs. Side on to the lens, because a shadow has no face: it is read by its outline.
import type { ActorPose } from '../../src/scene/score';
import { stands } from '../../src/scene/stance';

type P = readonly [t: number, x: number, z: number, /** degrees, 90 faces +x */ yaw: number, lean?: number, crouch?: number, bend?: number];
type Blow = readonly [from: number, hit: number, end: number, clip: string];
export const LOOP = 12;
/** x to the audience's right, z from the lens. Where they are when nothing is said is on the straight line between */
const WAY: Record<'tao' | 'right' | 'left', readonly P[]> = {
  tao: [[0, -0.35, 2.5, 90], [1.6, -0.35, 2.5, 90, 0, 0.12, 4], [2.6, -0.2, 2.5, 90, 0, 0.12, 4], [2.85, 0.1, 2.5, 90, 0, 0.18, 8], [3.6, 0.0, 2.5, 90, 0, 0.04], [5.2, -0.05, 2.5, 90, 0, 0.04], [5.62, -0.05, 2.5, -90, 0, 0.26, 6], [6.0, -0.25, 2.5, -90, 0, 0.2, 10], [7.2, -0.1, 2.5, -90, 0, 0.02], [9.4, 0.0, 2.5, -90], [10.2, -0.1, 2.5, 90], [12, -0.35, 2.5, 90]],
  right: [[0, 2.6, 2.75, -90], [1.5, 0.95, 2.7, -90, 0, 0.06, 6], [2.8, 0.85, 2.7, -90, 0, 0.1, 8], [3.05, 1.0, 2.7, -90, 14, 0.06, -10], [3.7, 1.25, 2.75, -90, 82, 0.05], [5.5, 1.3, 2.75, -90, 86, 0.05], [5.6, 3.4, 2.75, -90, 86], [6, 3.4, 2.8, -90], [12, 2.6, 2.75, -90]],
  left: [[0, -3.2, 2.8, 90], [3.4, -3.2, 2.8, 90], [4.7, -1.15, 2.7, 90, 0, 0.02, 0], [5.6, -1.05, 2.7, 90, 0, 0.02, -4], [5.95, -1.0, 2.7, 90, 0, 0.1, 10], [6.2, -1.15, 2.7, 90, -16, 0.06, -12], [6.95, -1.5, 2.75, 90, -84, 0.05], [9.2, -1.5, 2.75, 90, -86, 0.05], [9.3, -3.6, 2.8, 90, -86], [9.6, -3.6, 2.8, 90], [12, -3.2, 2.8, 90]],
};
const BLOWS: Record<keyof typeof WAY, readonly Blow[]> = { tao: [[1.9, 2.45, 2.62, 'block'], [2.62, 2.95, 3.8, 'cut'], [5.7, 6.08, 6.9, 'back']], right: [[1.3, 2.5, 3.2, 'club']], left: [[4.3, 6.3, 7, 'club']] };
/** what is shouted, and when: they see him before he does */
export const SHOUTS: readonly (readonly [number, string, string])[] = [[4.45, '後面！', 'Behind you!'], [7.1, '這是節目嗎？', 'Is this the show?']];

const FACE = {} as ActorPose['face'], mix = (a: number, b: number, k: number): number => a + (b - a) * k;
/** how somebody stands at a moment of the loop; `o` is where the lens is, over the boards, and it looks along +z */
export function poseAt(who: keyof typeof WAY, time: number, o: readonly [number, number, number]): ActorPose {
  const at = (t: number): number[] => { const w = WAY[who], i = Math.max(1, w.findIndex((p) => p[0] >= t)), a = w[i - 1], b = w[i], n = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), k = n * n * (3 - 2 * n); return [mix(a[1], b[1], mix(n, k, 0.6)), mix(a[2], b[2], n), mix(a[3], b[3], k), mix(a[4] ?? 0, b[4] ?? 0, n * n), mix(a[5] ?? 0, b[5] ?? 0, k), mix(a[6] ?? 0, b[6] ?? 0, k)]; };
  const t = ((time % LOOP) + LOOP) % LOOP, now = at(t), next = at(Math.min(LOOP, t + 0.02)), blow = BLOWS[who].find((b) => t >= b[0] && t < b[2]), down = Math.abs(now[3]) > 30;
  const u = blow ? (t < blow[1] ? (t - blow[0]) / (blow[1] - blow[0]) : 1 + (2 * (t - blow[1])) / (blow[2] - blow[1])) : 0, v = Math.abs(next[0] - now[0]) < 0.06 ? (next[0] - now[0]) / 0.02 : 0;
  return { pos: { x: o[0] + now[0], y: o[1], z: o[2] + now[1] }, facing: (now[2] * Math.PI) / 180, vel: { x: down ? 0 : v, y: 0, z: 0 }, lookAt: null, gaze: null, action: null, face: FACE, line: null, held: { ...stands(), lean: { x: now[3], z: 0 }, crouch: now[4], bend: now[5] }, ...(blow && !down ? { strike: { clip: blow[3], u } } : {}) };
}

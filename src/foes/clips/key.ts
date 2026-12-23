import type { BlowKey } from '../../hero/anim/blows';

/** one key of a clip on one line, in the order of BlowKey: hand, blade, roll, trunk, hips, left hand */
export const key = (t: number, hand: BlowKey['hand'], blade: BlowKey['blade'], roll: number, trunk: BlowKey['trunk'], hips: BlowKey['hips'], off: BlowKey['off']): BlowKey => ({ t, hand, blade, roll, trunk, hips, off });

export type P3 = readonly [number, number, number];
/** one key with the hands where they are in the chest's own space, and not by angles */
export interface At { t: number; /** the right hand and which way what it holds runs, in the chest's own space (left, up, forward) */ hand: P3; to: P3; /** the hips and the chest turned to his left, bent forward, over to the left (degrees) */ trunk: readonly [number, number, number, number]; /** forward, down, left (m) */ hips: P3; /** the left hand, when it is not on the same thing */ off?: P3; /** which way the edge looks (BlowKey.roll); 90 without it */ roll?: number }
const DEG = 180 / Math.PI;
/** the chest's own space, turned and bent, as the format's azimuth and elevation */
function sees([x, y, z]: P3, yaw: number, bend: number): P3 {
  const b = bend / DEG, a = yaw / DEG, y1 = y * Math.cos(b) - z * Math.sin(b), z1 = y * Math.sin(b) + z * Math.cos(b);
  return [x * Math.cos(a) + z1 * Math.sin(a), y1, -x * Math.sin(a) + z1 * Math.cos(a)];
}
const polar = ([x, y, z]: P3): P3 => { const r = Math.hypot(x, y, z) || 1e-6; return [Math.atan2(x, z) * DEG, Math.asin(y / r) * DEG, r]; };
/** those as keys of a clip */
export function inChest(all: readonly At[]): BlowKey[] {
  let last = [0, 0];
  return all.map(({ t, hand, to, trunk, hips, off, roll = 90 }, i) => {
    const yaw = trunk[0] + trunk[1], h = sees(hand, yaw, trunk[2]), a = polar([h[0], h[1] - 0.14, h[2]]), d = polar(sees(to, yaw, trunk[2]));
    // (the short way round from key to key)
    const near = (v: number, k: number): number => (i ? v + 360 * Math.round((last[k] - v) / 360) : v), az = near(a[0], 0), baz = near(d[0], 1); last = [az, baz];
    return { t, hand: [az, a[1], a[2]], blade: [baz, d[1]], roll, trunk, hips, off: off ?? [0, 0, 0.3] };
  });
}
/** a point as he faces (left, up, ahead of the middle of his chest), in the chest's own space when that is turned and bent so */
export function facing([x, y, z]: P3, trunk: At['trunk']): P3 {
  const a = (trunk[0] + trunk[1]) / DEG, b = trunk[2] / DEG, z1 = x * Math.sin(a) + z * Math.cos(a);
  return [x * Math.cos(a) - z * Math.sin(a), y * Math.cos(b) + z1 * Math.sin(b), -y * Math.sin(b) + z1 * Math.cos(b)];
}
/** a moment told as he faces you himself: both hands (to his left, up, ahead of the middle of his chest), and which way the right one's blade lies, where that counts */
export const pair = (t: number, right: P3, left: P3, trunk: At['trunk'], hips: P3, to: P3 = [0, 1, 0], roll = 90): At => ({ t, hand: facing(right, trunk), to: facing(to, trunk), roll, trunk, hips, off: facing(left, trunk) });

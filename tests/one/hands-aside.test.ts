// Whoever plays the missions by keys (m12-hands.ts, `plain`) walks round what he doesn't fit through, though the floors call it a way
import { expect, it } from 'vitest';
import type { Now } from './by-keys';
import { plain } from './m12-hands';

type Box = readonly [x0: number, x1: number, z0: number, z1: number];
/** he runs 5 m/s where he looks, and stands still where a box is; s until he is within 1.3 m of `to`, or null */
function walks(from: { x: number; z: number }, to: { x: number; z: number }, boxes: readonly Box[], secs: number): number | null {
  const pos = { x: from.x, y: 0, z: from.z }, look = { yaw: 0, pitch: 0 }, hand = { now: 0, move: { x: 0, y: 0 }, isHeld: () => false, press: () => undefined, release: () => undefined, tap: () => undefined }, R = 0.32;
  const n = { t: 0, pressed: -9, look, hand, p: { hands: 'walk', to: { ...to, y: 0 } }, g: { hero: { pos }, fight: { nav: { path: (_: unknown, b: unknown) => [b] } } } }, solid = (x: number, z: number): boolean => boxes.some(([a, b, c, d]) => x > a - R && x < b + R && z > c - R && z < d + R);
  for (; n.t < secs; n.t += 1 / 60) { plain(n as unknown as Now, true); if (hand.move.y) { const x = pos.x - (Math.sin(look.yaw) * 5) / 60, z = pos.z - (Math.cos(look.yaw) * 5) / 60; if (!solid(x, pos.z)) pos.x = x; if (!solid(pos.x, z)) pos.z = z; } if (Math.hypot(pos.x - to.x, pos.z - to.z) < 1.3) return n.t; }
  return null;
}
/** the two stalls of the Night Market, and the next one to the east */ const STALLS: readonly Box[] = [[-4.78, -2.38, 90.8, 91.8], [-1.73, 0.67, 90.8, 91.8], [4.63, 7.03, 90.8, 91.8]], SWITCH = { x: -2.2, z: 87.05 };
it('goes straight where the way is free', () => { expect(walks({ x: 1.4, z: 100 }, SWITCH, [], 20)).toBeLessThan(4); });
it('walks round two stalls whose gap is too narrow for him, from either side', () => {
  const shut: Box[] = [...STALLS, [-2.4, -1.7, 91, 91.6]]; for (const x of [-2, 1.4, -4]) expect(walks({ x, z: x === -2 ? 92.2 : 100 }, SWITCH, shut, 60), `from x ${x}`).not.toBeNull();
});

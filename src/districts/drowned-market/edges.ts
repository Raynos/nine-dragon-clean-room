// Nobody is killed by a jump at a rail: over every rail with a deadly drop behind it stands an unseen edge (core/physics.ts, `edge`), which holds him on
// foot and lets rope, umbrella, lens and shots through. And the gaps between the ring's rail and the two open stairs, wide enough for him, are railed off.
import type { Solid } from '../../core/place';
import type { Set4 } from '../../one/m4/build';
import { P } from '../../one/m4/paints';
import { BRIDGE, RING, round } from './where';

const RAD = Math.PI / 180, /** m: as deep under him the stair is left open; a fall from there hurts and does not kill */ LOW = 20, /** so far over the floor it holds him */ HIGH = 12;
export const RAIL = { r: RING.edge + 0.12, high: 1.1, steps: 96 } as const;
/** where the four stairs begin and end, hall degrees: the first and last lead down and are open, the others up and are shut; `half`: no rail of the ring there */
export const HEADS = { down: [-12.2, 167.8], up: [-44.1, 135.9], half: 4.4 } as const;
/** round to 180 each way */
export const off = (a: number, b: number): number => ((a - b + 540) % 360) - 180;
export const railed = (mid: number): boolean => ![...HEADS.down, ...HEADS.up].some((h) => Math.abs(off(mid, h)) < HEADS.half);
/** the gaps beside an open stair, from its own rail out to the ring's: hall degrees, and which way along the ring it drops */
export const GAPS = HEADS.down.flatMap((h) => [{ deg: h - 2.8, to: -1 }, { deg: h + 4.2, to: 1 }] as const);
const GAP = { in: 23.6, out: RAIL.r + 0.05 };

/** upright and `half` long to each side, its z along `yaw` (degrees), the drop on that side */
const upright = (x: number, z: number, yaw: number, half: number, low: number, top: number): Solid => ({ tone: 'wall', x, y: (low + top) / 2, z, hx: half, hy: (top - low) / 2, hz: 0.06, rot: { x: 0, y: Math.sin(yaw * RAD / 2), z: 0, w: Math.cos(yaw * RAD / 2) } });
const edge = (...a: Parameters<typeof upright>): Solid => ({ ...upright(...a), edge: 1 });
/** over the ring's own rail, all the way round but for the two open stairs */
const overRing = (): Solid[] => Array.from({ length: RAIL.steps }, (_, k) => ((k + 0.5) * 360) / RAIL.steps).filter((a) => !HEADS.down.some((h) => Math.abs(off(a, h)) < HEADS.half)).map((a) => { const [x, z] = round(a, RAIL.r); return edge(x, z, a + 180, 0.84, RING.y + RAIL.high, RING.y + HIGH); });
/** over the city's rails on the two stairs down, as far as the drop is deadly. The short ones across a landing's end drop away from it */
export function overStairs(rails: readonly (readonly number[])[]): Solid[] {
  return rails.flatMap(([ax, ay, az, bx, by, bz, high]) => {
    const low = Math.min(ay!, by!) + high! / 2; if (low - high! < LOW || low > RING.y + 1.8) return [];
    const x = (ax! + bx!) / 2, z = (az! + bz!) / 2, long = Math.hypot(bx! - ax!, bz! - az!), across = Math.abs(Math.hypot(ax!, az!) - Math.hypot(bx!, bz!)) > 0.5, deg = Math.atan2(x, z) / RAD, r = Math.hypot(x, z);
    const yaw = across ? deg + (HEADS.down.some((h) => Math.abs(off(deg, h)) < HEADS.half) ? -90 : 90) : deg + (r < 22.6 ? 180 : 0);
    return [edge(x, z, yaw, long / 2 + 0.2, low, Math.max(ay!, by!) + 6)];
  });
}
/** over the bridge's rails, but for the open middle, where he comes and goes through the air */
function overBridge(open: number, wide: number): Solid[] {
  const [cx, cz] = round(BRIDGE.deg, BRIDGE.r), a = BRIDGE.deg * RAD, v = (BRIDGE.long + open) / 2;
  return [-1, 1].flatMap((side) => [-1, 1].map((end) => { const u = side * wide, w = end * v; return edge(cx + u * Math.cos(a) + w * Math.sin(a), cz - u * Math.sin(a) + w * Math.cos(a), BRIDGE.deg + side * 90, (BRIDGE.long - open) / 2, BRIDGE.y + 1.1, BRIDGE.y + 6); }));
}
/** Between the hall's slab (18.6 m to each side) and the blocks under its walls (from r 27.4) only the thin skin of the city's rock carries him, and at the
 *  foot of the stair he fell through it into nothing. A metre of floor under that skin, a finger lower than it, so that no step changes */
export const FLOOR = { in: 17.6, out: 28.4, top: -0.21, deep: 1, parts: 32 } as const;
const underfoot = (): Solid[] => Array.from({ length: FLOOR.parts }, (_, k) => {
  const deg = (k * 360) / FLOOR.parts, [x, z] = round(deg, (FLOOR.in + FLOOR.out) / 2);
  return { ...upright(x, z, deg, FLOOR.out * Math.tan(Math.PI / FLOOR.parts) + 0.05, FLOOR.top - FLOOR.deep, FLOOR.top), hz: (FLOOR.out - FLOOR.in) / 2, tone: 'floor' };
});
export function edges(s: Set4, rails: readonly (readonly number[])[], bridge: { open: number; wide: number }): void {
  for (const { deg, to } of GAPS) {
    const [ax, az] = round(deg, GAP.in), [bx, bz] = round(deg, GAP.out), x = (ax + bx) / 2, z = (az + bz) / 2, half = (GAP.out - GAP.in) / 2, y = RING.y;
    for (const [h, q] of [[1.08, 0.028], [0.62, 0.016], [0.2, 0.016]] as const) s.shape.tube([[ax, y + h, az], [bx, y + h, bz]], q, P.iron); for (const [px, pz] of [[ax, az], [bx, bz]] as const) s.shape.tube([[px, y - 0.3, pz], [px, y + 1.08, pz]], 0.024, P.iron);
    s.solids.push(upright(x, z, deg + to * 90, half, y - 0.3, y + RAIL.high), edge(x, z, deg + to * 90, half, y + RAIL.high, y + HIGH));
  }
  s.solids.push(...underfoot(), ...overRing(), ...overStairs(rails), ...overBridge(bridge.open, bridge.wide));
}

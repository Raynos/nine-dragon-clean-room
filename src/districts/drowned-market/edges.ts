// Nobody is killed by a jump at a rail: over every rail with a deadly drop behind it stands an unseen edge (core/physics.ts, `edge`), which holds him on
// foot and lets rope, umbrella, lens and shots through. And the gaps between the ring's rail and the two open stairs, wide enough for him, are railed off.
import type { Solid } from '../../core/place';
import type { Set4 } from '../../look/hall/build';
import { P } from '../../look/hall/paints';
import { bar } from '../../zone/city/railing';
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
export const upright = (x: number, z: number, yaw: number, half: number, low: number, top: number): Solid => ({ tone: 'wall', x, y: (low + top) / 2, z, hx: half, hy: (top - low) / 2, hz: 0.06, rot: { x: 0, y: Math.sin(yaw * RAD / 2), z: 0, w: Math.cos(yaw * RAD / 2) } });
export const edge = (...a: Parameters<typeof upright>): Solid => ({ ...upright(...a), edge: 1 });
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
/** Along the climbing rails of the two stairs down, as far as the drop is deadly: the city's own lean with the flight, and at a flight's upper end their low corner is a ramp. In a roll down the steps he came up
 *  over it and fell 20 m. These stand upright, and reach .3 m on to the landings' rails */
export function stairBars(rails: readonly (readonly number[])[]): Solid[] {
  return rails.flatMap(([ax, ay, az, bx, by, bz, high]) => {
    const low = Math.min(ay!, by!) + high! / 2; if (Math.abs(ay! - by!) < .3 || low - high! < LOW || low > RING.y + 1.8) return [];
    const k = .3 / Math.hypot(bx! - ax!, bz! - az!), dx = (bx! - ax!) * k, dy = (by! - ay!) * k, dz = (bz! - az!) * k, foot = high! / 2;
    return [bar([ax! - dx, ay! - dy - foot, az! - dz], [bx! + dx, by! + dy - foot, bz! + dz])];
  });
}
/** Over the bridge's rails and over the open middle, 39 m up: whoever glides in lands there, for an edge lets him in from its drop, and nobody leaps out on foot.
 *  (mission 4 has bridges of its own) */
function overBridge(wide: number): Solid[] {
  const [cx, cz] = round(BRIDGE.deg, BRIDGE.r), a = BRIDGE.deg * RAD;
  return [-1, 1].map((side) => { const u = side * wide; return edge(cx + u * Math.cos(a), cz - u * Math.sin(a), BRIDGE.deg + side * 90, BRIDGE.long + 0.5, BRIDGE.y + 0.1, BRIDGE.y + 8); });
}
/** Between the hall's slab (18.6 m to each side) and the blocks under its walls (from r 27.4) only the thin skin of the city's rock carries him, and at the
 *  foot of the stair he fell through it into nothing. A metre of floor under that skin, a finger lower than it, so that no step changes */
export const FLOOR = { in: 17.6, out: 28.4, top: -0.21, deep: 1, parts: 32 } as const;
const underfoot = (): Solid[] => Array.from({ length: FLOOR.parts }, (_, k) => {
  const deg = (k * 360) / FLOOR.parts, [x, z] = round(deg, (FLOOR.in + FLOOR.out) / 2);
  return { ...upright(x, z, deg, FLOOR.out * Math.tan(Math.PI / FLOOR.parts) + 0.05, FLOOR.top - FLOOR.deep, FLOOR.top), hz: (FLOOR.out - FLOOR.in) / 2, tone: 'floor' };
});
export function edges(s: Set4, rails: readonly (readonly number[])[], bridge: { wide: number }): void {
  for (const { deg, to } of GAPS) {
    const [ax, az] = round(deg, GAP.in), [bx, bz] = round(deg, GAP.out), x = (ax + bx) / 2, z = (az + bz) / 2, half = (GAP.out - GAP.in) / 2, y = RING.y;
    for (const [h, q] of [[1.08, 0.028], [0.62, 0.016], [0.2, 0.016]] as const) s.shape.tube([[ax, y + h, az], [bx, y + h, bz]], q, P.iron); for (const [px, pz] of [[ax, az], [bx, bz]] as const) s.shape.tube([[px, y - 0.3, pz], [px, y + 1.08, pz]], 0.024, P.iron);
    s.solids.push(upright(x, z, deg + to * 90, half, y - 0.3, y + RAIL.high), edge(x, z, deg + to * 90, half, y + RAIL.high, y + HIGH));
  }
  s.solids.push(...underfoot(), ...overRing(), ...overStairs(rails), ...stairBars(rails), ...overBridge(bridge.wide));
}

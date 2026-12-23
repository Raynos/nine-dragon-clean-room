// The flooded hall as the drawn city has it: the foot of the Drum, cut out by the join (drum.json: boxes, flights and bars of m4-hall.json, turned so that
// the east stair's foot lies along +z, and its floor at 0). Thirty-two thick walls in a ring, twelve pillars, duckboards, and two stairs up into the dark.
// Two duckboards are left out here: one so that he can walk in from the stair, one where the noodle bar stands.
import { turn } from '../../core/physics';
import type { Set4 } from './build';
import cut from './drum.json';
import { P, type Paint, type V3 } from './paints';

type Row = readonly number[];
const RAD = Math.PI / 180, { boxes, flights, bars } = cut as unknown as { boxes: Row[]; flights: Row[]; bars: Row[] };
const MOSS: Paint = { scan: 'tile-white', tint: [0.3, 0.38, 0.26], grime: 1, wet: 0.9 }, RUST: Paint = { ...P.iron, tint: [0.62, 0.3, 0.17] };
/** The wet market this hall was: each tiled block is a fishmonger's, with a steel lip, two empty basins in its top, and a pipe rail with hooks at its back. +z looks to the water's middle */
export function stall({ shape }: Set4, x: number, y: number, z: number, l: number, h: number, w: number, deg: number): void {
  const L = l / 2, W = w / 2, H = h / 2; shape.at([x, y, z], deg, () => {
    shape.box([-L - 0.02, -y, -W - 0.02], [L + 0.02, 0.22 - y, W + 0.02], MOSS); shape.box([-L - 0.07, H - 0.05, W - 0.14], [L + 0.07, H + 0.03, W + 0.07], P.stone, { bevel: 0.02 });
    for (const q of [-1, 0, 1]) shape.box([q * (L - 0.06) - 0.07, H - 0.02, -W], [q * (L - 0.06) + 0.07, H + 0.16, W - 0.14], P.counter, { bevel: 0.02 });
    for (const q of [-1, 1]) { const c = q * (L / 2 - 0.02); shape.box([c - L / 2 + 0.14, H - 0.01, -W + 0.3], [c + L / 2 - 0.14, H + 0.02, W - 0.3], { ...P.counter, tint: [0.2, 0.24, 0.23], wet: 1 }); shape.box([c - 0.09, H + 0.02, -0.09], [c + 0.09, H + 0.03, 0.09], P.iron); }
    // (the front in bays: posts of darker tile, and a drain that has run down the middle for years)
    for (const q of [-1, -0.33, 0.33, 1]) shape.box([q * (L - 0.1) - 0.1, 0.22 - y, W], [q * (L - 0.1) + 0.1, H - 0.05, W + 0.045], { ...P.counter, tint: [0.42, 0.52, 0.5] }, { bevel: 0.012 }); shape.box([-0.05, 0.22 - y, W], [0.05, H - 0.05, W + 0.02], MOSS);
    for (const q of [-1, 0, 1]) shape.tube([[q * (L - 0.1), H, -W + 0.1], [q * (L - 0.1), H + 1.25, -W + 0.1]], 0.035, RUST); for (const u of [0.7, 1.25]) shape.tube([[-L + 0.1, H + u, -W + 0.1], [L - 0.1, H + u, -W + 0.1]], 0.03, RUST); for (const q of [-1, 1]) shape.tube([[q * (L - 0.1), H + 1.25, -W + 0.1], [q * (L - 0.1), H + 1.25, W * 0.3], [q * (L - 0.1), H, W * 0.3]], 0.03, RUST);
    for (let k = 0; k < 9; k++) { const u = -L + 0.45 + k * (l - 0.9) / 8; if ((k * 7 + Math.round(x)) % 4) shape.tube([[u, H + 1.25, -W + 0.1], [u, H + 1.02, -W + 0.1], [u + 0.03, H + 0.97, -W + 0.14], [u, H + 0.95, -W + 0.18]], 0.008, P.iron); }
  });
}
/** builds it, and says where the landings of its stairs are, the low ones first */
export function drum(s: Set4): V3[] {
  const { shape } = s, solid = (x: number, y: number, z: number, l: number, h: number, w: number, deg: number, floor: boolean): void => { s.solids.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, rot: turn('y', deg * RAD), tone: floor ? 'floor' : 'wall' }); };
  for (const [x, y, z, l, h, w, deg, r, g, b, arch, half, straight] of boxes) {
    const low = y - h / 2, wood = l === 5.4 && h === 1.5, floor = l > 30; if (floor) continue;
    const paint: Paint = wood ? P.counter : { scan: low < 6 ? 'concrete-stained' : 'concrete-dark', tint: [r * 2.2, g * 2.2, b * 2.2], grime: 0.85, wet: low < 3 ? 0.6 : 0.25 };
    shape.at([x, y, z], deg, () => { if (!arch) shape.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint, h > 1 && low < 16 ? { bevel: 0.03 } : undefined); else { shape.box([-l / 2, -h / 2, -w / 2], [-half, h / 2, w / 2], paint); shape.box([half, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint); shape.box([-half, -h / 2 + straight, -w / 2], [half, h / 2, w / 2], paint); } });
    if (wood) stall(s, x, y, z, l, h, w, deg);
    // (nobody gets higher than the first flights here)
    if (low < 9 && !arch) solid(x, y, z, l, h, w, deg, wood); if (h > 3 && w > 1 && !arch) s.light.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: deg * RAD } as (typeof s.light)[number]);
  }
  for (const [ax, ay, az, bx, by, bz, n, deep, rise, wide] of flights) {
    const deg = Math.atan2(bx - ax, bz - az) / RAD;
    for (let i = 0; i < n; i++) { const k = i / (n - 1), at: V3 = [ax + (bx - ax) * k, ay + (by - ay) * k - rise / 2, az + (bz - az) * k]; shape.at(at, deg, () => shape.box([-wide / 2, -rise / 2, -deep / 2 - 0.02], [wide / 2, rise / 2, deep / 2 + 0.02], P.stone)); if (ay < 9) solid(at[0], at[1], at[2], wide, rise, deep + 0.04, deg, true); }
  }
  for (const [ax, ay, az, bx, by, bz, thick, , rail] of bars) {
    if (!rail) { shape.tube([[ax, ay, az], [bx, by, bz]], Math.min(0.2, thick / 2), P.iron); continue; }
    const up = thick / 2 - 0.03; for (const d of [up, 0]) shape.tube([[ax, ay + d, az], [bx, by + d, bz]], 0.022, P.iron); for (let k = 0; k <= 4; k++) { const f = k / 4, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, z = az + (bz - az) * f; shape.tube([[x, y - up - 0.05, z], [x, y + up, z]], 0.016, P.iron); }
  }
  return flights.map(([, , , bx, by, bz]): V3 => [bx * 0.93, by, bz * 0.93]).filter(([, y]) => y < 17).sort((a, b) => a[1] - b[1]);
}

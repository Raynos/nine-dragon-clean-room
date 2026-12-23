// The climb on foot: the wall stair from the gorge's floor (64) past two streets up to the one at the bridge (104), in the hall's metres. Plain
// and dark: rock and concrete, homes hung on the wall with their doors shut, a lamp at every second turn. Walls, steps and rails are the
// city's (climb.json, made by tools/zone/drum.py) and solid already; here they are clothed.
import { hash2 } from '../../core/rng';
import { ROOMS } from '../../look/parts/panes';
import { COLD, WARM, cooler, pipes, shutFront, wallWith, window, type Hole } from '../../look/parts/parts';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import climb from './climb.json';

const RAD = Math.PI / 180, WALL = 0.3, STOREY = 2.9;
const SKINS: readonly Paint[] = [P.brick, P.plaster, { ...P.roof, tint: [0.5, 0.46, 0.42] }, P.cast, { ...P.teal, tint: [0.5, 0.58, 0.56] }];
/** One side of a home, `wide` by `high`, its foot at 0: windows by storeys, most of them dark. `street`: its foot is on a street, and there is a shop with its shutter down */
function front(s: Set4, wide: number, high: number, street: boolean, seed: number, paint: Paint, far: boolean): void {
  const { shape } = s, r = (k: number): number => hash2(seed + 1700, k), rows = Math.max(1, Math.round(high / STOREY)), cols = Math.max(1, Math.floor(wide / 2.2)), holes: Hole[] = [], shut: number[] = [], up = high / rows, over = wide / cols;
  for (let i = 0; i < cols; i++) {
    const x = -wide / 2 + over * (i + 0.5); if (street) { holes.push([x - 0.95, 0, x + 0.95, 2.3]); shut.push(x); }
    for (let k = street ? 1 : 0; k < rows; k++) if (r(i * 11 + k) < 0.7) { const w = Math.min(0.55 + r(i + k * 7 + 40) * 0.2, wide / 2 - 0.3), y = k * up + 0.85; holes.push([x - w, y, x + w, Math.min(y + 1.25, (k + 1) * up - 0.3)]); }
  }
  // (high above whoever walks there: a flat wall, and before it the windows' panes with a ledge under each)
  if (far) { shape.box([-wide / 2, 0, -WALL], [wide / 2, high, 0], paint, { skip: 'zyY' }); for (const [i, [x0, y0, x1, y1]] of holes.entries()) { shape.pane({ at: [x0, y0, .02], wide: x1 - x0, tall: y1 - y0, room: Object.values(ROOMS)[Math.floor(r(i + 80) * 4)]!, lit: r(i + 60) < .22 ? .45 : 0 }); shape.box([x0 - .08, y0 - .08, 0], [x1 + .08, y0, .1], P.dark, { skip: 'z' }); } return; }
  wallWith(shape, [-wide / 2, 0, wide / 2, high], holes, paint, WALL);
  for (const x of shut) shape.at([x, 0, 0], 0, () => shutFront(shape, { wide: 1.9, high: 2.3, tint: r(3) < 0.5 ? [0.4, 0.44, 0.42] : [0.46, 0.38, 0.32] }));
  const rooms = Object.values(ROOMS); for (const [i, [x0, y0, x1, y1]] of holes.entries()) if (y0 > 0) window(shape, { at: [x0, y0], wide: x1 - x0, tall: y1 - y0, lit: r(i + 60) < 0.22 ? 0.45 : 0, room: rooms[Math.floor(r(i + 80) * 4)]!, cage: r(i + 90) < 0.5 });
  if (wide > 2 && r(5) < 0.6) shape.at([wide / 2 - 0.25, 0, 0.02], 0, () => pipes(shape, { from: 0, to: high, count: 2, radius: 0.045 })); if (r(6) < 0.35 && high > 2) shape.at([-wide / 2 + 0.6, 0.35, 0.3], 0, () => cooler(shape));
}
/** a lamp on a post, its arm towards +z of where it stands; `out`: how far from the post it hangs */
export function post(s: Set4, colour: typeof COLD, power: number, reach: number): void {
  const { shape } = s; shape.tube([[0, 0, 0], [0, 2.7, 0], [0, 2.8, 0.5]], 0.025, P.iron, 5); shape.box([-0.16, 2.74, 0.36], [0.16, 2.79, 0.72], P.black); shape.box([-0.06, 2.64, 0.48], [0.06, 2.74, 0.6], { scan: 'plain', tint: colour, glow: 0.7 }, { bevel: 0.03 });
  shape.lamp({ at: [0, 2.55, 0.54], colour, power, reach, kind: 'lamp' });
}
/** by the outer rail of each street, and on the two slanting pieces that lead to the bridge: x, y, z and the way the arm points (degrees from +z towards +x) */
const POSTS: readonly (readonly [number, number, number, number])[] = [...[-0.2, 19.8, 39.8].flatMap((y) => [[-42.6, y, 68.2, 0], [-37.3, y, 68, 0], [-31.4, y, 67.8, 0]] as const), [-27.4, 39.92, 70.6, -32], [-21.66, 38.94, 74.26, -32]];
/** the streets' heights in the hall's metres: whatever stands on one has a door there */
const STREETS = [-0.2, 19.8, 39.8];
/** what tools/zone/drum.py cuts out of the city: plain boxes, homes with their free sides, flights and rails, in the hall's metres */
export interface Cut { boxes: readonly (readonly number[])[]; homes: readonly (readonly number[])[]; flights: readonly (readonly number[])[]; rails: readonly (readonly number[])[] }
/** The walls, homes and steps of a cut, clothed. `streets`: the heights at which a home has a shop; from `far` up the homes are drawn plainly */
export function blocks(s: Set4, cut: Cut, streets: readonly number[], far = Infinity, seed = 0): void {
  const { shape } = s;
  for (const [x, y, z, l, h, w, deg] of cut.boxes as unknown as number[][] as [number, number, number, number, number, number, number][]) {
    const thin = h <= 0.6, paint: Paint = thin && l > 3 ? P.paving : { scan: 'concrete-dark', tint: [0.6, 0.59, 0.55], grime: 0.9, wet: 0.4 };
    shape.at([x, y, z], deg, () => shape.box([-l / 2, -h / 2, -w / 2], [l / 2, h / 2, w / 2], paint, h > 1 ? { bevel: 0.03 } : undefined));
    if (h > 3 && Math.min(l, w) >= 1) s.light.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: deg * RAD });
  }
  for (const [i, [x, y, z, l, h, w, deg, free]] of (cut.homes as unknown as [number, number, number, number, number, number, number, number][]).entries()) {
    const paint = SKINS[Math.floor(hash2(i + seed, 17) * SKINS.length)]!, foot = y - h / 2, street = streets.some((q) => Math.abs(foot - q) < 0.5), has = (b: number): number => (free & b ? WALL - 0.01 : 0);
    shape.at([x, foot, z], deg, () => {
      shape.box([-l / 2 + has(8), 0, -w / 2 + has(4)], [l / 2 - has(2), h, w / 2 - has(1)], { ...P.black, tint: [0.1, 0.1, 0.1] });
      for (const [k, [u, v, wide]] of ([[0, w / 2, l], [l / 2, 0, w], [0, -w / 2, l], [-l / 2, 0, w]] as const).entries()) if (free & (1 << k)) shape.at([u, 0, v], k * 90, () => {
        // (a tall block is drawn in full only up to there)
        const low = Math.ceil((far - foot) / STOREY) * STOREY, n = (i + seed) * 4 + k, shop = street && wide > 2.2; if (foot > far || h < low + STOREY) { front(s, wide, h, shop, n, paint, foot > far); return; }
        front(s, wide, low, shop, n, paint, false); shape.at([0, low, 0], 0, () => front(s, wide, h - low, false, n + 7000, paint, true));
      });
      shape.box([-l / 2 - 0.12, h, -w / 2 - 0.12], [l / 2 + 0.12, h + 0.06, w / 2 + 0.12], { ...P.roof, tint: [0.5, 0.42, 0.38] });
    });
    if (h > 3) s.light.push({ x, y, z, hx: l / 2, hy: h / 2, hz: w / 2, yaw: deg * RAD });
  }
  for (const [i, [ax, ay, az, bx, by, bz, n, deep, wide]] of (cut.flights as unknown as [number, number, number, number, number, number, number, number, number][]).entries()) {
    const deg = Math.atan2(bx - ax, bz - az) / RAD, rise = (by - ay) / (n - 1);
    for (let k = 0; k < n; k++) { const t = k / (n - 1); shape.at([ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t], deg, () => shape.box([-wide / 2, -rise, -deep / 2 - 0.02], [wide / 2, 0, deep / 2 + 0.02], P.stone)); }
    if (i % 2) continue;
    // a lamp on a post at the foot of every second flight
    shape.at([ax, ay, az], deg, () => shape.at([wide / 2 - 0.1, 0, -0.5], -90, () => post(s, i % 4 ? COLD : WARM, 10, 9)));
  }
}
/** its rails, with posts; and what are planks and pipes among the city's bars */
export function bars(s: Set4, cut: Cut): void {
  const { shape } = s;
  for (const [ax, ay, az, bx, by, bz, high, wide] of cut.rails as unknown as [number, number, number, number, number, number, number, number][]) {
    if (wide > 1) { const deg = Math.atan2(bx - ax, bz - az) / RAD, long = Math.hypot(bx - ax, bz - az); shape.at([(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2], deg, () => shape.box([-wide / 2, -high / 2, -long / 2], [wide / 2, high / 2, long / 2], P.planks)); continue; }
    if (wide > 0.3) { shape.tube([[ax, ay, az], [bx, by, bz]], 0.2, { ...P.cast, grime: 0.9 }, 6); continue; }
    const up = high / 2 - 0.03; for (const d of [up, 0]) shape.tube([[ax, ay + d, az], [bx, by + d, bz]], 0.022, P.iron);
    const posts = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.1)); for (let k = 0; k <= posts; k++) { const f = k / posts, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, z = az + (bz - az) * f; shape.tube([[x, y - up - 0.05, z], [x, y + up, z]], 0.016, P.iron); }
  }
}
export function climbs(s: Set4): void {
  const { shape } = s; blocks(s, climb, STREETS);
  // the city's bare ground lies just as high as the lowest street, and its bare rock stands behind the stair: paving over the one, a wall before the other
  for (const [x, , z, l, , w, deg] of climb.boxes.filter((b) => b[1]! < 0 && b[1]! > -0.7) as unknown as number[][]) shape.at([x!, -0.17, z!], deg!, () => shape.box([-l! / 2 - 0.4, -0.05, -w! / 2 - 0.4], [l! / 2 + 0.4, 0, w! / 2 + 0.4], P.paving));
  shape.box([-47, -1, 81.65], [-33, 42, 81.8], { scan: 'concrete-dark', tint: [0.5, 0.48, 0.45], grime: 1, wet: 0.5 });
  for (const [i, [x, y, z, deg]] of POSTS.entries()) shape.at([x, y, z], deg, () => post(s, i % 3 === 1 ? COLD : WARM, 13, 11));
  bars(s, climb);
}

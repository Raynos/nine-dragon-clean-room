// Chow's hall in the rock behind the upper road: four aisles between bunks, three high, and the washroom behind them. One comes in by a curtain and a
// passage, as everywhere in Coffin Row. Its measures are the fight's (src/foes/bosses/chow.ts, HALL); the curtains of the top bunks move and are hers
// (src/foes/bosses/chow-curtains.ts). In the hall's own metres: aisles along z, the way in at -z.
import { hash2 } from '../../core/rng';
import type { Solid } from '../../core/place';
import type { V3 } from '../../look/parts/shape';
import { Shape } from '../../look/parts/shape';
import { P, type Paint } from '../../look/hall/paints';
import { AISLES, HALL, Hall } from '../../foes/bosses/chow';
import type { Room } from '../../page/rock';
import { curtain } from './homes-look';
import { UPPER } from './where';

export const CHOWS = new Hall({ x: -99.3, y: UPPER, z: -103.72 }, -Math.PI / 2);
const HALF = HALL.long / 2, END = HALF + HALL.cross, W = 2 * (HALL.aisle + HALL.bunk) + 0.2, DOOR = AISLES[2]!, BATH = { x0: DOOR - HALL.bath.wide / 2, x1: DOOR + HALL.bath.wide / 2, z0: END + 0.2, z1: END + HALL.bath.deep, high: 3.9 } as const;
/** the passage from the hall's front wall out to the road, and how high it is */
const PASSAGE = { long: 4.2, high: 2.35 } as const;
/** the bays of a row of bunks, and its three floors */
const BAY = 2, BAYS = HALL.long / BAY, FLOORS = [0.1, 0.92, 1.75] as const, DEEP = 0.9;
/** every face of bunks on an aisle: where it stands, and which way it looks (degrees) */
export const FACES: readonly { x: number; turn: 90 | -90 }[] = AISLES.flatMap((x) => [{ x: x - HALL.aisle / 2, turn: 90 }, { x: x + HALL.aisle / 2, turn: -90 }] as const);
/** what has to be cut out of the rock for it, in city metres. For the district's card */
export const ROOMS: readonly Room[] = [{ c: [-99.3, UPPER + 3, -103.72], half: [6.8, 3, 6.7], yaw: 0 }, { c: [-109, UPPER + 2, -102.12], half: [3.4, 2, 3.4], yaw: 0 }, { c: [-90.2, UPPER + 1.2, -102.12], half: [2.8, 1.2, 0.7], yaw: 0 }];

const WALL: Paint = { ...P.plaster, tint: [0.62, 0.66, 0.6], wet: 0 }, DADO: Paint = { ...P.teal, tint: [0.4, 0.56, 0.5], wet: 0 }, BOARDS: Paint = { ...P.planks, tint: [0.52, 0.42, 0.34] }, FRAME: Paint = { ...P.iron, tint: [0.34, 0.42, 0.38], wet: 0 }, PLY: Paint = { ...P.planks, tint: [0.7, 0.56, 0.42] };
const TILE: Paint = { ...P.tile, tint: [0.92, 0.96, 0.94], wet: 0.5, grime: 0.5 }, plain = (tint: readonly [number, number, number], glow = 0): Paint => ({ scan: 'plain', tint, ...(glow ? { glow } : {}) });
const CLOTHS = [[0.34, 0.12, 0.1], [0.14, 0.26, 0.3], [0.36, 0.28, 0.13], [0.22, 0.26, 0.16], [0.3, 0.27, 0.24]] as const, WARM = [1, 0.7, 0.4] as const, COLD = [0.8, 0.95, 1] as const;

/** a wall between two points, seen from the side it is turned to (its right, looking from a to b) */
function wall(s: Shape, a: readonly [number, number], b: readonly [number, number], y0: number, y1: number, paint: Paint): void { s.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], paint); }
/** one bay of three bunks, `z` 0 its front, x along the aisle from 0 to 2 */
function bunks(s: Shape, seed: number): void {
  const r = (k: number): number => hash2(seed, k);
  for (const x of [0.03, BAY - 0.03]) { s.box([x - 0.03, 0, -0.06], [x + 0.03, HALL.high, 0], FRAME, { bevel: 0.006 }); s.box([x - 0.02, 0, -DEEP], [x + 0.02, HALL.high, -0.06], PLY); }
  s.box([0, 0, -DEEP], [BAY, HALL.high, -DEEP + 0.02], PLY); s.box([0, HALL.high - 0.05, -DEEP], [BAY, HALL.high, 0], FRAME);
  FLOORS.forEach((y, i) => {
    s.box([0.05, y - 0.05, -DEEP], [BAY - 0.05, y, -0.005], PLY); s.box([0.05, y - 0.07, -0.03], [BAY - 0.05, y + 0.05, 0], FRAME, { bevel: 0.006 });
    s.box([0.08, y, -DEEP + 0.03], [BAY - 0.08, y + 0.09, -0.06], plain([0.5, 0.46, 0.38]), { bevel: 0.03 }); const cloth = CLOTHS[Math.floor(r(i + 5) * 5)]!, lit = r(i + 9) < 0.4;
    s.box([0.5, y + 0.09, -DEEP + 0.05], [BAY - 0.12, y + 0.15 + r(i) * 0.1, -0.08], plain([cloth[0] * 0.8, cloth[1] * 0.8, cloth[2] * 0.8]), { bevel: 0.05 });
    // (who is awake has a small light, and one sees it round the curtain's edge)
    if (lit) s.box([0.14, y + 0.56, -0.5], [0.2, y + 0.62, -0.42], plain([1, 0.72, 0.42], 0.7), { bevel: 0.015 });
    if (i < 2) { const wide = r(i + 20) < 0.7 ? 1.86 : 1.2; s.at([0.07 + (r(i + 30) < 0.5 ? 0 : 1.86 - wide), FLOORS[i + 1]! - 0.09, 0.012], 0, () => { curtain(s, wide, i ? 0.72 : 0.7, cloth, seed + i * 3.1); }); }
  });
  if (r(40) < 0.6) for (const x of [0.5, 0.62]) s.box([x, 0, -0.02], [x + 0.09, 0.07, 0.04], plain([0.1, 0.09, 0.08]), { bevel: 0.02 });
}
function lamp(s: Shape, at: V3, high: number, colour: readonly [number, number, number], power: number): void {
  s.tube([[at[0], high, at[2]], [at[0], at[1] + 0.12, at[2]]], 0.008, P.black, 4); s.box([at[0] - 0.14, at[1] + 0.06, at[2] - 0.14], [at[0] + 0.14, at[1] + 0.13, at[2] + 0.14], FRAME, { bevel: 0.03 }); s.box([at[0] - 0.05, at[1] - 0.05, at[2] - 0.05], [at[0] + 0.05, at[1] + 0.06, at[2] + 0.05], plain([...colour], 0.9), { bevel: 0.03 }); s.lamp({ at: [at[0], at[1] - 0.1, at[2]], colour, power, reach: 6.5, kind: 'room' });
}
function washroom(s: Shape): void {
  const { x0, x1, z0, z1, high } = BATH, d = HALL.door / 2;
  s.quad([x0, 0.012, z1], [x1, 0.012, z1], [x1, 0.012, z0 - 0.2], [x0, 0.012, z0 - 0.2], { ...TILE, wet: 0.9 }); s.quad([x0, high, z0], [x1, high, z0], [x1, high, z1], [x0, high, z1], { ...P.cast, tint: [0.6, 0.62, 0.6] });
  for (const [a, b] of [[[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]], [[x1, z0], [x1, z1]], [[x0, z0], [DOOR - d, z0]], [[DOOR + d, z0], [x1, z0]]] as const) { wall(s, a, b, 0, 2.2, TILE); wall(s, a, b, 2.2, high, WALL); }
  wall(s, [DOOR - d, z0], [DOOR + d, z0], 2.3, high, WALL);
  // a trough along the far wall with four taps, a pipe over it, and a row of hooks
  s.box([x0 + 0.5, 0.72, z1 - 0.34], [x1 - 0.5, 0.92, z1], { ...TILE, tint: [0.86, 0.9, 0.88] }, { bevel: 0.03 }); for (const x of [x0 + 0.8, DOOR, x1 - 0.8]) s.box([x - 0.06, 0, z1 - 0.2], [x + 0.06, 0.72, z1 - 0.04], TILE);
  s.tube([[x0 + 0.05, 1.28, z1 - 0.06], [x1 - 0.05, 1.28, z1 - 0.06]], 0.025, P.iron, 8); for (let k = 0; k < 4; k++) { const x = x0 + 1.1 + k * 1.4; s.tube([[x, 1.28, z1 - 0.06], [x, 1.24, z1 - 0.2], [x, 1.14, z1 - 0.21]], 0.016, P.iron, 6); }
  for (let k = 0; k < 6; k++) { const z = z0 + 0.8 + k * 0.75; s.tube([[x0 + 0.01, 1.7, z], [x0 + 0.08, 1.68, z], [x0 + 0.09, 1.74, z]], 0.008, P.iron, 5); if (k % 2) s.at([x0 + 0.06, 1.7, z + 0.2], 90, () => { curtain(s, 0.4, 0.7, [0.62, 0.6, 0.54], k); }); }
  for (const z of [z0 + 1.5, z1 - 1.7]) { s.box([DOOR - 0.65, high - 0.09, z - 0.05], [DOOR + 0.65, high - 0.03, z + 0.05], plain([0.8, 0.95, 1], 0.9), { bevel: 0.02 }); s.lamp({ at: [DOOR, high - 0.25, z], colour: COLD, power: 26, reach: 8, kind: 'room' }); }
}
/** A door of old bed boards in the way in, bolted from inside: so it is until the story lets him in */
function leaf(s: Shape): void {
  const z = -END - 0.1, e = HALL.entry / 2; for (let k = 0; k < 7; k++) s.box([DOOR - e + k * 0.2 + 0.004, 0.02, z - 0.03], [DOOR - e + k * 0.2 + 0.196, 2.3, z + 0.02], k % 3 ? PLY : BOARDS, { bevel: 0.008 });
  for (const y of [0.45, 1.75]) s.box([DOOR - e, y, z - 0.07], [DOOR + e, y + 0.14, z - 0.03], FRAME, { bevel: 0.01 }); s.tube([[DOOR + e - 0.2, 0.98, z - 0.03], [DOOR + e - 0.2, 1, z - 0.1], [DOOR + e - 0.2, 1.16, z - 0.1], [DOOR + e - 0.2, 1.18, z - 0.03]], 0.012, P.iron, 6);
}
/** all that stands still, in city metres */
export function hall(s: Shape, /** the story has come so far: one can go in */ open = true): void {
  s.at([CHOWS.middle.x, CHOWS.middle.y, CHOWS.middle.z], (CHOWS.yaw * 180) / Math.PI, () => {
    const top = HALL.tall - 0.05, e = HALL.entry / 2, d = HALL.door / 2;
    for (const [i, x] of AISLES.entries()) { for (let k = 0; k < 8; k++) { const z = -HALF + k * 1.25; s.box([x - 0.68, 0, z + 0.005], [x + 0.68, 0.012 + 0.004 * hash2(i, k), z + 1.245], BOARDS, { skip: 'y' }); } }
    for (const z of [-1, 1]) s.box([-W, 0, Math.min(z * HALF, z * END)], [W, 0.014, Math.max(z * HALF, z * END)], BOARDS, { skip: 'y' });
    for (const [a, b] of [[[W, END], [DOOR + d, END]], [[DOOR - d, END], [-W, END]], [[-W, END], [-W, -END]], [[-W, -END], [DOOR - e, -END]], [[DOOR + e, -END], [W, -END]], [[W, -END], [W, END]]] as const) { wall(s, a, b, 0, 1.2, DADO); wall(s, a, b, 1.2, top, WALL); }
    wall(s, [DOOR + d, END], [DOOR - d, END], 2.3, top, WALL); wall(s, [DOOR - e, -END], [DOOR + e, -END], PASSAGE.high, top, WALL);
    s.quad([-W, top, -END], [W, top, -END], [W, top, END], [-W, top, END], { ...P.cast, tint: [0.5, 0.5, 0.48] }); for (const z of [-3.3, 0, 3.3]) s.box([-W, top - 0.3, z - 0.12], [W, top, z + 0.12], P.wood, { bevel: 0.02 });
    // the frames of both doors
    for (const [z, half] of [[-END, e], [END, d]] as const) { for (const x of [DOOR - half, DOOR + half]) s.box([x - 0.05, 0, z - 0.12], [x + 0.05, 2.35, z + 0.12], P.wood, { bevel: 0.01 }); s.box([DOOR - half - 0.05, 2.3, z - 0.12], [DOOR + half + 0.05, 2.42, z + 0.12], P.wood, { bevel: 0.01 }); }
    FACES.forEach(({ x, turn }, f) => { for (let k = 0; k < BAYS; k++) s.at([x, 0, turn > 0 ? -HALF + (k + 1) * BAY : -HALF + k * BAY], turn, () => { bunks(s, f * 10 + k + 1); }); });
    // half of the lamps over the aisles are dark: the cable crew has their cable
    AISLES.forEach((x, i) => { for (const z of [-2.7, 2.7]) lamp(s, [x, 3.5, z], top - 0.3, WARM, (i + (z > 0 ? 1 : 0)) % 2 ? 17 : 8); }); for (const x of [-4, 4]) lamp(s, [x, 3.2, -END + 0.75], top, WARM, 13);
    // the passage: boards underfoot, boards at its sides, one small light
    const z0 = -END - 0.2 - PASSAGE.long, z1 = -END - 0.2; s.box([DOOR - e, 0, z0], [DOOR + e, 0.014, z1 + 0.2], BOARDS, { skip: 'y' }); wall(s, [DOOR - e, z1], [DOOR - e, z0], 0, PASSAGE.high, P.brick); wall(s, [DOOR + e, z0], [DOOR + e, z1], 0, PASSAGE.high, P.brick); s.quad([DOOR - e, PASSAGE.high, z0], [DOOR + e, PASSAGE.high, z0], [DOOR + e, PASSAGE.high, z1], [DOOR - e, PASSAGE.high, z1], P.brick);
    s.box([DOOR - 0.05, PASSAGE.high - 0.14, z0 + 2], [DOOR + 0.05, PASSAGE.high - 0.03, z0 + 2.1], plain([1, 0.7, 0.4], 0.9), { bevel: 0.03 }); s.lamp({ at: [DOOR, PASSAGE.high - 0.25, z0 + 2.05], colour: WARM, power: 9, reach: 5, kind: 'room' });
    washroom(s); if (!open) leaf(s);
  });
}
/** bunks, walls and floors. The rock behind them is the city's */
export const hallSolids = (open = true): Solid[] => {
  const floor = (x0: number, x1: number, z0: number, z1: number, on: 'wood' | 'tile'): Solid => { const p = CHOWS.world((x0 + x1) / 2, (z0 + z1) / 2); return { x: p.x, y: UPPER - 0.09, z: p.z, hx: (x1 - x0) / 2, hy: 0.1, hz: (z1 - z0) / 2, rot: { x: 0, y: Math.sin(CHOWS.yaw / 2), z: 0, w: Math.cos(CHOWS.yaw / 2) }, tone: 'floor', floor: on }; };
  return [...CHOWS.boxes(), ...(open ? [] : [CHOWS.gate])].map((b): Solid => ({ ...b, tone: 'wall' })).concat(floor(-W, W, -END - 0.2, END, 'wood'), floor(BATH.x0, BATH.x1, END, BATH.z1, 'tile'), floor(DOOR - HALL.entry / 2, DOOR + HALL.entry / 2, -END - 0.2 - PASSAGE.long, -END - 0.2, 'wood'));
};

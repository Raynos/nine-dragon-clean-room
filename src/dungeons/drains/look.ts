// What the main drain looks like and what of it is solid. (Its water: water.ts. Light in the air, drops, the gangs' lamps: air.ts.)
import type { PlaceParts } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { Set4 } from '../../look/hall/build';
import { P, Shape, type Paint, type V3 } from '../../look/hall/paints';
import { deeper } from './deep';
import { CHANNEL, CISTERN, DEEP, GAPS, HALL, HEAD, HIGH, mark, MAIN, MOUTH, OUT, SHORT, STAIR, STEP, STEPS, TOP, v, WALL, Z } from './where';

const BRICK: Paint = { scan: 'paving-blocks', tint: [0.5, 0.34, 0.25], wet: 0.9, grime: 0.9 }, FLOOR: Paint = { scan: 'paving-granite', tint: [0.4, 0.4, 0.38], wet: 0.95, grime: 0.8 }, SLIME: Paint = { scan: 'plaster-mossy', tint: [0.27, 0.37, 0.15], wet: 0.95, grime: 0.45 }, BED: Paint = { ...P.stone, tint: [0.2, 0.22, 0.22], wet: 1 };
const IRON: Paint = { ...P.iron, tint: [0.28, 0.23, 0.19] }, WARM = [1, 0.62, 0.3] as const, COLD = [0.55, 0.72, 1] as const, T = 0.5;
export const SPOTS = {
  start: mark(0, -2.4, 0), sluice: mark(0, 39, Math.PI), cistern: mark(3.5, 46.4, 0), flow: mark(17.4, 58.5, Math.PI / 2), hall: mark(21.7, 32.6, Math.PI, 0.2), 'find chest': mark(8.7, 14, Math.PI, 0), 'find crate': mark(-3.6, 63.2, -Math.PI / 2, 0), 'find mouth': mark(8, 27.5, Math.PI / 2, MOUTH.floor),
} as const;

/** where the red lamps hang: x and z */
export const REDS = MAIN.reds;
/** The ribs under the roof and the slanted brick along it, with the pipe that hangs there: nobody gets up to them, but the lens did, and saw the room from inside a rib */
const over = (x0: number, x1: number, y0: number, z0: number, z1: number): Solid => ({ x: (x0 + x1) / 2, y: (y0 + HIGH) / 2, z: (z0 + z1) / 2, hx: (x1 - x0) / 2, hy: (HIGH - y0) / 2, hz: (z1 - z0) / 2, tone: 'wall' });
export const OVERHEAD: Solid[] = [...[-1, 1].map((x) => over(x < 0 ? -WALL : WALL - 1.1, x < 0 ? -WALL + 1.1 : WALL, HIGH - 1.4, Z.back, Z.end)), ...Array.from({ length: Math.ceil((Z.end - Z.drain - 1) / 4) }, (_, i) => over(-WALL, WALL, HIGH - 0.45, Z.drain + 1 + i * 4, Z.drain + 1.5 + i * 4))];
/** the grates in the roof that cold light falls through, x and z: one before him when he has come down, one over the channel half way */
export const GRATES = [[1.1, 1.7], [-0.5, 18.2]] as const;
/** a pipe across the drain, under the ribs: at these z */
const ACROSS = [12.3, 26.4], PIPE = HIGH - 1.25;
/** where it drips, x y z: from the two long pipes and from those across */
export const DRIPS: readonly (readonly [number, number, number])[] = [[-1.1, PIPE - 0.12, ACROSS[0]!], [0.8, PIPE - 0.12, ACROSS[0]!], [3.1, PIPE - 0.12, ACROSS[0]!], [-3.2, PIPE - 0.12, ACROSS[1]!], [0.3, PIPE - 0.12, ACROSS[1]!], ...[-1.4, 5.6, 9.6, 17.2, 21.4, 30.4, 35].map((z, i) => [(i % 2 ? 1 : -1) * (WALL - 0.42), PIPE - 0.17, z] as const)];
const any = (n: number): number => { const s = Math.sin(n * 91.7) * 4375.5; return s - Math.floor(s); };

/** `at`, `turn`: where its zero lies in what is drawn into `shape`, and how it is turned (degrees). What is solid stays in its own metres */
export function build(shape = new Shape(), at: V3 = [0, 0, 0], turn = 0): PlaceParts & { lens: Solid[] } {
  const s = new Set4(shape); shape.at(at, turn, () => { rooms(s); });
  return {
    look: { shapes: { all: shape } }, ground: { solids: s.solids }, lens: OVERHEAD, solids: s.light, lamps: shape.lamps, lights: { clock: 23.5, open: 0, faces: 0.5 }, marks: SPOTS,
    // (under its lowest floor: whoever lands on that must still be over the box's foot)
    box: { min: v(CISTERN.x0, DEEP - 0.6, HEAD), max: v(HALL.x1, TOP, CISTERN.z1) },
  };
}
function rooms(s: Set4): void {
  const { shape } = s, { back, drain, sluice, end } = Z;
  // green at the water's edge: a ragged band on the floor beside it, and one up the foot of a wall
  const green = (x: number, z0: number, z1: number, way: number, wall = 0): void => { for (let z = z0, a = any(z0 + x), i = 0; z < z1; z += 0.35, i++) { const to = Math.min(z1, z + 0.35), b = any(to * 3.1 + x), p = (z: number, q: number): [number, number, number] => (wall ? [x + way * 0.006, 0.004 + q * wall, z] : [x - way * (0.05 + q * q * 0.5), 0.006, z]), foot = (z: number): [number, number, number] => (wall ? [x + way * 0.006, 0, z] : [x, 0.006, z]); if (way > 0 === !wall) shape.quad(foot(z), p(z, a), p(to, b), foot(to), SLIME, { normal: wall ? [way, 0, 0] : [0, 1, 0] }); else shape.quad(foot(to), p(to, b), p(z, a), foot(z), SLIME, { normal: wall ? [way, 0, 0] : [0, 1, 0] }); a = b; } };
  // under the hatch, and the platform over the sluice: dry floors as high as the walkways
  s.floor(-WALL, WALL, 0, back, drain, FLOOR, 1.2); s.floor(-WALL, WALL, 0, sluice, end, FLOOR, 0.22);
  // the channel's bed; two steps down to it; and a walkway on each side with its gap, where the pieces lie in the water
  s.floor(-WALL, WALL, DEEP, drain, end, BED);
  for (const side of [-1, 1]) {
    const gap = GAPS.find((g) => g.side === side)!, x = (a: number, b: number): [number, number] => (side < 0 ? [-b, -a] : [a, b]);
    for (const [z0, z1] of [[drain, gap.z0], [gap.z1, sluice]] as const) { s.floor(...x(STEPS, WALL), 0, z0, z1, SLIME, 0.6, { top: FLOOR }); s.floor(...x(CHANNEL, STEPS), STEP, z0, z1, SLIME, 0.3); green(side * STEPS, z0, z1, -side); }
    // steps out of the channel at both ends of the gap
    s.floor(...x(STEPS, WALL), STEP, gap.z0, gap.z0 + 0.55, FLOOR, 0.3); s.floor(...x(STEPS, WALL), STEP, gap.z1 - 0.55, gap.z1, FLOOR, 0.3);
    shape.box([x(3.2, 4.4)[0], DEEP, gap.z0 + 1.5], [x(3.2, 4.4)[1], DEEP + 0.16, gap.z0 + 2.7], FLOOR, { bevel: 0.04 });
  }
  s.floor(-CHANNEL, CHANNEL, STEP, drain, drain + 0.55, FLOOR, 0.3); s.floor(-CHANNEL, CHANNEL, STEP, sluice - 0.55, sluice, FLOOR, 0.3);
  // walls, the side mouth in the east one, and the roof
  s.box(-WALL - T, -WALL, DEEP - T, HIGH, back, end, BRICK); s.box(WALL, WALL + T, DEEP - T, HIGH, back, SHORT.a, BRICK); s.box(WALL, WALL + T, DEEP - T, -0.02, SHORT.a, SHORT.b, BRICK); s.box(WALL, WALL + T, SHORT.high, HIGH, SHORT.a, SHORT.b, BRICK); s.box(WALL, WALL + T, DEEP - T, HIGH, SHORT.b, MOUTH.z0, BRICK); s.box(WALL, WALL + T, DEEP - T, HIGH, MOUTH.z1, end, BRICK); s.box(WALL, WALL + T, MOUTH.ceil, HIGH, MOUTH.z0, MOUTH.z1, BRICK);
  { const w = STAIR.half; s.box(-WALL - T, -w, DEEP - T, HIGH, back - T, back, BRICK); s.box(w, WALL + T, DEEP - T, HIGH, back - T, back, BRICK); s.box(-w, w, 3.35, HIGH, back - T, back, BRICK); } s.box(-WALL - T, OUT.a, DEEP - T, HIGH, end, end + T, BRICK); s.box(OUT.b, WALL + T, DEEP - T, HIGH, end, end + T, BRICK); s.box(OUT.a, OUT.b, DEEP - T, -0.02, end, end + T, BRICK); s.box(OUT.a, OUT.b, OUT.high, HIGH, end, end + T, BRICK); s.floor(OUT.a, OUT.b, 0, end, end + T, FLOOR, 0.02); s.box(-WALL - T, WALL + T, HIGH, HIGH + T, back - T, end + T, BRICK);
  const m = MOUTH; s.floor(m.x0, m.x1, m.floor, m.z0, m.z1, FLOOR, 0.5); s.box(m.x0 + T, m.x1, m.floor - T, m.ceil, m.z0 - T, m.z0, BRICK); s.box(m.x0 + T, m.x1, m.floor - T, m.ceil, m.z1, m.z1 + T, BRICK); s.box(m.x1, m.x1 + T, m.floor - T, m.ceil, m.z0 - T, m.z1 + T, BRICK); s.box(m.x0 + T, m.x1 + T, m.ceil, m.ceil + T, m.z0 - T, m.z1 + T, BRICK);
  // ribs over the drain, the slanted brick between wall and roof, a pipe along each wall
  for (let z = drain + 1; z < end; z += 4) { shape.box([-WALL, HIGH - 0.45, z], [WALL, HIGH, z + 0.5], BRICK); for (const x of [-1, 1]) shape.box([x < 0 ? -WALL : WALL - 0.3, STEP, z], [x < 0 ? -WALL + 0.3 : WALL, HIGH, z + 0.5], BRICK, { bevel: 0.03 }); }
  for (const x of [-1, 1]) { shape.box([x < 0 ? -WALL : WALL - 1.1, HIGH - 0.9, back], [x < 0 ? -WALL + 1.1 : WALL, HIGH, end], BRICK, { bevel: 0.3 }); shape.tube([[x * (WALL - 0.42), HIGH - 1.25, back], [x * (WALL - 0.42), HIGH - 1.25, end]], 0.15, IRON, 10); }
  for (const x of [-1, 1]) green(x * WALL, back, end, -x, 0.55);
  // pipes across the drain that drip into it; and short ones out of the walls, each with what has run out of it for years
  for (const z of ACROSS) { shape.tube([[-WALL, PIPE, z], [WALL, PIPE, z]], 0.11, IRON, 10); for (const x of [-2.1, 0, 2.1]) shape.tube([[x - 0.05, PIPE, z], [x + 0.05, PIPE, z]], 0.15, IRON, 10, true); }
  for (const [side, z] of [[1, 5.9], [-1, 10.6], [1, 18.9], [-1, 25.3], [1, 34.4]] as const) { const x = side * WALL; shape.tube([[x, 1.25, z], [x - side * 0.28, 1.22, z]], 0.13, IRON, 12, true); shape.box([side < 0 ? x : x - 0.008, 0, z - 0.13], [side < 0 ? x + 0.008 : x, 1.15, z + 0.11], SLIME); green(x - side * 0.02, z - 0.7, z + 0.7, side); }
  // the grates: evening above, a frame and bars before it
  for (const [x, z] of GRATES) { const y = HIGH - 0.012, a = 0.6; shape.quad([x - a, y, z - a], [x + a, y, z - a], [x + a, y, z + a], [x - a, y, z + a], { scan: 'plain', tint: [0.5, 0.68, 1], glow: 0.55 }); for (let k = -4; k <= 4; k++) shape.box([x + k * 0.15 - 0.018, HIGH - 0.09, z - a], [x + k * 0.15 + 0.018, HIGH - 0.03, z + a], IRON); for (const k of [-1, 1]) { shape.box([x - a - 0.08, HIGH - 0.13, z + k * a - 0.05], [x + a + 0.08, HIGH, z + k * a + 0.05], IRON); shape.box([x + k * a - 0.05, HIGH - 0.13, z - a], [x + k * a + 0.05, HIGH, z + a], IRON); } shape.lamp({ at: [x, HIGH - 0.8, z], colour: COLD, power: 46, reach: 10, kind: 'lamp' }); }
  // the sluice: bars under the platform where the water comes from, and under the hatch's floor where it goes
  for (const z of [sluice + 0.05, drain - 0.05]) for (let x = -1.8; x <= 1.81; x += 0.36) shape.tube([[x, DEEP, z], [x, -0.05, z]], 0.03, IRON, 6);
  // the wheel that lets it go, on the end wall
  shape.tube(Array.from({ length: 17 }, (_, i): [number, number, number] => [Math.cos(i / 8 * Math.PI) * 0.55, 1.5 + Math.sin(i / 8 * Math.PI) * 0.55, end - 0.35]), 0.045, IRON, 8); shape.tube([[0, 1.5, end], [0, 1.5, end - 0.4]], 0.07, IRON, 8);
  // the red lamps' cages: a plate on the wall, an arm, three bars round the glass
  for (const [x, z] of REDS) { const sx = Math.abs(x) > 1 ? Math.sign(x) : 0, sz = sx ? 0 : Math.sign(z - 10), at = (o: number, y: number): [number, number, number] => [x + sx * o, y, z + sz * o]; shape.tube([at(0.16, 3.16), at(0, 3.16), at(0, 3.08)], 0.022, IRON, 6); shape.tube([at(0.16, 2.96), at(0.16, 3.26)], 0.05, IRON, 6, true); for (const a of [0, 1, 2]) { const c = Math.cos(a * 2.094) * 0.105, d = Math.sin(a * 2.094) * 0.105; shape.tube([[x + c, 2.9, z + d], [x + c, 3.1, z + d]], 0.008, IRON, 5); } }
  // light: evening through the hatch, a works lamp over every second rib, none by the side mouth
  shape.lamp({ at: [-2.6, HIGH - 0.4, -3.6], colour: COLD, power: 24, reach: 11, kind: 'lamp' });
  for (const [x, z] of [[-4.6, 7.4], [4.6, 11.4], [-4.6, 20], [4.6, 21.5], [-4.6, 31.5], [4.6, 38.6], [-4.6, 38.6]] as const) s.lamp([x, 2.7, z], WARM, 15, 10);
  deeper(s);
}

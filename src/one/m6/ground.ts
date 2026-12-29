// The places of mission 6, built from boxes in the city's own surfaces: what one stands on and what is seen come from one list. Red Door from outside with
// its terrace and its roof (`block`), the house as it comes apart (the kit's own, src/kit/bouts/house.ts), the theatre with its tilted floor, and the
// street when it is over.
//
// The block's zero point is the sill of the brick doorway on its roof, which looks +z: so the roof lies at 0 and the terrace 50 m under it.
import { Euler, Group, type Object3D, Quaternion } from 'three/webgpu';
import type { BuildPlace, Mark, PlaceParts } from '../../../pages/one/types';
import type { Anchor } from '../../core/hook';
import type { Solid } from '../../core/place';
import { rooms } from '../../kit/rooms/seats';
import { block, steps } from '../../kit/grey';
import { lantern } from '../../look/parts/parts';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { sign as nameSign } from '../../look/terrace/signs';
import { front as theatreFront, NAME } from '../../look/terrace/stair';
import { dice as rolls } from '../../look/stand/street';
import { can } from '../../look/things/make';
import type { P3 } from '../../look/towers/clothe';
import { EAST, ACROSS, FALLEN, ROUND, airAt, around, carried, dressed, neighbours, sloping } from '../../look/terrace/city';
import { dress, worn } from './dress';
import { BROUGHT, ROOM, SAVED } from './after';
import { furnish, laid, painted, roofThings, supperTable, theatreThings } from '../../look/terrace/furnish';
import { papers } from './paper';
import { POCKET, yard } from './fall';
import { court } from './underpass';
import { FLOORS, type Sign, signs } from './signs';
import { STEEL, steel } from './shutter';

const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
const lo = (b: Solid): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: Solid): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];
const lights = (all: readonly Solid[]): PlaceParts['solids'] => all.map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }));
const dice = (a: number, b: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const WARM = [1, 0.74, 0.42] as const;
const OLD: Paint = { scan: 'concrete-stained', tint: [0.95, 0.8, 0.66], grime: 0.8 }, NEW: Paint = { scan: 'concrete-boards', tint: [1.05, 1, 0.92], grime: 0.7 }, FLAT: Paint = { scan: 'concrete-plain', grime: 0.7 }, DARK: Paint = { scan: 'concrete-dark', grime: 0.9 };
const IRON: Paint = { scan: 'metal-flaking', grime: 0.8 }, BRICK: Paint = { scan: 'tile-brown', tint: [1.1, 0.72, 0.58], grime: 0.8 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.8, 0.6, 0.45], grime: 0.6 }, PAVE: Paint = { scan: 'paving-granite', grime: 0.6 };

// ---------------------------------------------------------------- the block
/** 18 floors of 2.78 m; the terrace; the front wall, which the climb is on; the ends of the block, and the roof's back edge */
export const BLOCK = { floor: 2.78, down: -50, front: 8, side: 12, back: -6 } as const;
/** the washing poles his hook takes hold of, with the balconies under them: from the terrace to the roof. The last one is the roof's own edge */
export const CLIMB: readonly { x: number; y: number }[] = [{ x: -3.4, y: -41.6 }, { x: 3.2, y: -33.2 }, { x: -3.4, y: -24.9 }, { x: 3.2, y: -16.6 }, { x: -3.4, y: -8.2 }, { x: 0.6, y: 0 }];
/** the boards he stands on under them, from and to so far out from the wall (m): before the real front's own cages, which reach 2.3 */
export const DECK = { from: 2.4, to: 4.2 } as const;
/** he stands on another house: in the city one can leap from this roof to the next, and nothing leads back up from there (`h` in the roof's metres) */
export const strayed = (h: { x: number; z: number }, grounded: boolean): boolean => grounded && (h.z > BLOCK.front + 9 || h.z < BLOCK.back - 14 || Math.abs(h.x) > BLOCK.side + 6);
/** how far out from the wall the poles hang: past the boards' edge, or the next ones hide them from under it */
export const POLE = 4.8;
/** where they have eaten, at the foot of the wall */
const TABLE = { x: 6, z: 4.5, high: 0.798 } as const;
/** the platform the theatre lowers its gods on: here on the roof */
export const HOIST = { x: -8.6, z: 5.6, half: 1.1 } as const;

export const red: BuildPlace = async () => {
  const { down, front, side, back } = BLOCK, all: [Solid, Paint][] = [], put = (b: Solid, p: Paint): void => { all.push([b, p]); }, s = new Shape(), city = new Shape();
  // the terrace before the theatre, and the block on it: six old floors, and twelve thin ones on top of them, 0.3 m further back
  put(block(-26, 26, down - 2, down, front, 30, 'floor'), PAVE); put(block(-side, side, down, down + 6 * BLOCK.floor, back, front), OLD); put(block(-side, side, down + 6 * BLOCK.floor, 0, back, front, 'floor'), NEW);
  put(block(-26, 26, down, down + 1.1, 29.6, 30), OLD);
  // the neighbours, four metres off at either end, and the cliff behind
  put(block(-32, -16, down, -9, back - 2, front + 2), { ...OLD, tint: [0.8, 0.86, 0.84] }); put(block(16, 34, down, 7, back - 3, front + 1), { ...NEW, tint: [1, 0.86, 0.76] }); put(block(-40, 40, down, 24, back - 16, back - 9), { scan: 'rock-dark', grime: 0.8 });
  // the roof: a low wall round it with a gap where he comes over, the brick house over the stair with its doorway, the tank house, and the huts
  put(block(-side, -0.9, 0, 0.55, front - 0.25, front), FLAT); put(block(2.1, side, 0, 0.55, front - 0.25, front), FLAT); put(block(-side, -side + 0.25, 0, 0.55, back, front), FLAT);
  for (const [x0, x1] of [[-2.4, -0.75], [0.75, 2.4]] as const) put(block(x0, x1, 0, 2.9, -0.8, -0.3), BRICK); put(block(-0.75, 0.75, 2.3, 2.9, -0.8, -0.3), BRICK);
  put(block(-2.4, -2, 0, 2.9, -5, -0.8), BRICK); put(block(2, 2.4, 0, 2.9, -5, -0.8), BRICK); put(block(-2.4, 2.4, 0, 2.9, -5.4, -5), BRICK); put(block(-2.6, 2.6, 2.9, 3.1, -5.6, -0.1), FLAT);
  put(block(-7.6, -4.2, 0, 4.4, -5.6, -2.6), BRICK); for (const [x0, x1, z0, z1] of [[-11.6, -9.6, -3, 1], [10.2, 11.7, -4, 0.8], [5.2, 8.4, -5.6, -3]] as const) put(block(x0, x1, 0, 2.3, z0, z1), { scan: 'metal-sheet', tint: [0.9, 0.85, 0.75], grime: 0.9 });
  // the hoist's beam over the platform
  for (const x of [-1, 1]) put(block(HOIST.x + x * 1.25 - 0.08, HOIST.x + x * 1.25 + 0.08, 0, 2.9, HOIST.z - 0.08, HOIST.z + 0.08), WOOD); put(block(HOIST.x - 1.4, HOIST.x + 1.4, 2.9, 3.1, HOIST.z - 0.1, HOIST.z + 0.1), WOOD); put(block(HOIST.x - HOIST.half, HOIST.x + HOIST.half, 0, 0.12, HOIST.z - HOIST.half, HOIST.z + HOIST.half, 'floor'), WOOD);
  // the theatre's steps, the red door, and the table with four bowls
  for (const b of steps(0, down, front + 1.9, '-z', 3, 0.16, 0.36, 2.6)) put(b, PAVE); put(block(-2.6, 2.6, down, down + 0.48, front, front + 0.85, 'floor'), PAVE);
  // the balconies he climbs by
  const anchors: Anchor[] = [], climb = CLIMB.slice(0, -1);
  for (const { x, y } of climb) { put(block(x - 1.7, x + 1.7, y - 0.16, y, front, front + DECK.to, 'floor'), FLAT); anchors.push({ id: `pole ${y}`, x, y: y + 1.5, z: front + POLE, land: { x, y, z: front + (DECK.from + DECK.to) / 2 } }); }
  const top = CLIMB[CLIMB.length - 1]; anchors.push({ id: 'roof edge', x: top.x, y: 1.1, z: front + 0.1, land: { x: top.x, y: 0, z: front - 1.1 } });

  for (const [b, p] of all) s.box(lo(b), hi(b), p);
  // the theatre's own front, as it stands on the dressed terrace (terrace.ts) that he comes from: red planks, canopy and name
  s.at([0, down + 0.48, front + 0.12], 0, () => { theatreFront(s, { leaves: 'new' }); s.box([-1.3, 0, -0.1], [1.3, 3, -0.06], DARK); });
  // windows and small balconies on every floor, and what is wrong with the block: at floor 7 the paper over the crack is torn all along
  for (let f = 0; f < 18; f++) for (let i = 0; i < 9; i++) {
    const x = -11.2 + i * 2.66, y = down + f * BLOCK.floor + 0.8, d = dice(i + 3, f); if (f === 0 && Math.abs(x + 0.6) < 2.8) continue; const inWay = climb.some((c) => Math.abs(c.x - x - 0.6) < 2.6 && Math.abs(c.y - y) < 2.2);
    s.pane({ at: [x, y, front + 0.02], wide: 1.25, tall: 1.35, room: Math.floor(d * 97) % 8, lit: d > 0.7 ? 0.7 : 0.05 }); s.box([x - 0.08, y - 0.1, front], [x + 1.33, y, front + 0.12], IRON);
    if (!inWay && d < 0.42) { s.box([x - 0.25, y - 0.9, front], [x + 1.5, y - 0.8, front + 0.75], FLAT); for (let k = 0; k <= 7; k++) s.box([x - 0.25 + k * 0.245, y - 0.8, front + 0.71], [x - 0.21 + k * 0.245, y + 0.15, front + 0.75], IRON); s.box([x - 0.25, y + 0.15, front + 0.7], [x + 1.5, y + 0.2, front + 0.76], IRON); }
    else if (!inWay && d > 0.8) { s.tube([[x, y + 1.5, front + 0.05], [x, y + 1.6, front + 1.5]], 0.025, WOOD, 6, true); }
  }
  const seam = down + 6 * BLOCK.floor; s.box([-side, seam - 0.06, front - 0.01], [side, seam + 0.05, front + 0.03], { scan: 'plain', tint: [0.02, 0.018, 0.015] });
  // the poles, with washing on them, so that he sees where the hook goes
  for (const { x, y } of climb) { s.tube([[x - 1.6, y + 1.5, front + POLE], [x + 1.6, y + 1.5, front + POLE]], 0.035, WOOD, 7, true); for (const k of [-1.55, 1.55]) { s.box([x + k - 0.03, y, front + 4], [x + k + 0.03, y + 1.55, front + 4.1], IRON); s.box([x + k - 0.03, y + 1.47, front + 4], [x + k + 0.03, y + 1.53, front + POLE + 0.05], IRON); } s.box([x - 1.3, y + 0.75, front + POLE - 0.02], [x - 0.6, y + 1.48, front + POLE + 0.02], { scan: 'plain', tint: dice(x, y) > 0.5 ? [0.6, 0.12, 0.08] : [0.1, 0.22, 0.4] }); }
  s.tube([[-0.8, 0.95, front - 0.1], [2, 0.95, front - 0.1]], 0.035, IRON, 7, true);
  // the east side of the roof is gone: broken edge, and rooms open to the air behind a chain
  for (let i = 0; i < 9; i++) s.box([side - 0.5 - 0.7 * dice(i, 5), -0.3 - 0.3 * dice(i, 2), back + 1.55 * i], [side + 0.02, 0.012, back + 1.55 * i + 1.4], DARK); s.tube([[10.4, 1, 0.9], [11, 0.8, 2.4], [11.6, 1, 4]], 0.02, IRON, 5);
  // the neighbours' windows, and the city round them
  for (const [x0, y0, top, z] of [[-32, down, -9, front + 2], [16, down, 7, front + 1]] as const) for (let f = 0; y0 + f * 2.9 + 2.4 < top; f++) for (let i = 0; i < 6; i++) { const y = y0 + f * 2.9 + 0.8, d = dice(i + x0, f + 9); s.pane({ at: [x0 + 0.8 + i * 2.6, y, z + 0.02], wide: 1.3, tall: 1.35, room: Math.floor(d * 89) % 8, lit: d > 0.66 ? 0.7 : 0.05 }); s.box([x0 + 0.7 + i * 2.6, y - 0.1, z], [x0 + 2.2 + i * 2.6, y, z + 0.14], IRON); }
  // (from the roof, from the wall he climbs and from the street at its foot)
  const seen: P3[] = [[-9, 1.7, 3], [0, 1.7, 3], [9, 1.7, 3], [0, down * 0.35, front + 5], [0, down * 0.7, front + 6], [-9, down + 1.7, front + 10], [0, down + 1.7, front + 11], [9, down + 1.7, front + 10]], held = carried(BLOCK.down + 1.5), round = painted() ? [dressed(seen, airAt(17.4), 0, [...held, ...ROUND], { y: down, x: 26, z0: front - 16, z1: front + 30 })] : [];
  around(city, 0, painted() ? sloping(held) : held);
  // four bowls
  for (const [x, z] of [[-0.24, 0.02], [0.02, 0.25], [0.26, 0.04], [0.03, -0.24]] as const) { const at = (y: number): V3 => [TABLE.x + x, down + TABLE.high + y, front + TABLE.z + z]; s.tube([at(0.012), at(0.058)], 0.066, { scan: 'plain', tint: [0.72, 0.75, 0.72], wet: 0.7 }, 18, true); s.tube([at(0.056), at(0.0595)], 0.058, { scan: 'plain', tint: [0.5, 0.34, 0.14], wet: 0.5 }, 18, true); }
  const hang: Sign[] = [{ name: 'plate', at: [3.1, down + 2.3, front + 0.02], size: [1.2, 0.4] }, { name: 'stage', at: [-9.25, down + 1.05, front + 0.02], size: [0.9, 2.1] }, { name: 'notice', at: [1.5, 1.55, -0.285], size: [0.4, 0.6] }];
  for (const f of [7, 9, 12] as const) hang.push({ name: 'floors', cell: FLOORS.indexOf(f), at: [-1.26, down + (f - 1) * BLOCK.floor + 1.45, front + 0.015], size: [0.67, 0.9] });
  // paper over the crack, all along it and all of it torn
  for (let i = 0; i < 30; i++) hang.push({ name: 'strips', cell: 1 + Math.floor(dice(i, 6) * 3), at: [-11.6 + i * 0.8 + 0.3 * dice(i, 1), seam + 0.05 * (dice(i, 2) - 0.5), front + 0.045], size: [0.22, 0.67] });
  const solids = all.map(([b]) => b), name = nameSign('theatre', [NAME[0], down + 0.48 + NAME[1], front + 0.12 + NAME[2]]);
  return {
    look: { shapes: { red: s, city } }, things: [...await signs(hang), ...await roofThings(), ...await supperTable([TABLE.x, down, front + TABLE.z]), name, ...round], ground: { solids: [...solids, block(TABLE.x - 0.55, TABLE.x + 0.55, down, down + TABLE.high, front + TABLE.z - 0.55, front + TABLE.z + 0.55, 'floor'), block(-3.1, 3.1, down + 4.1, down + 5.5, front, front + 2.6)], anchors }, solids: lights(solids.filter((b) => b.hx * b.hy * b.hz > 0.4)), lamps: s.lamps, lights: { clock: 17.4, open: 0.3 },
    marks: {
      start: mark(0, down, front + 11, Math.PI), door: mark(0, down + 0.48, front + 0.75, Math.PI), foot: mark(-1.5, down, front + 5.5, Math.PI), table: mark(4.4, down, front + 6, 2.4), kang: mark(0.9, down + 0.48, front + 0.35, -0.3), yun: mark(2.6, down, front + 4.4, Math.PI),
      edge: mark(0.6, 0, front - 1.2, Math.PI), hoist: mark(HOIST.x, 0.12, HOIST.z, Math.PI), doorway: mark(0, 0, 0, 0), roof: mark(1, 0, 4, Math.PI), supper: mark(6, down, front + 4.5, Math.PI),
    },
    box: { min: { x: -11.4, y: -1, z: -4.8 }, max: { x: 11.4, y: 2.2, z: front - 0.4 } },
  };
};

// ---------------------------------------------------------------- the house as it falls
/** the street at its foot: the terrace it stands on (m) */
const FREE = { x0: -40, x1: 40, z0: -15, z1: 40 } as const;
/** the light of its lamps, where the kit's house hangs them (src/kit/bouts/house.ts, LAMPS): x, y, z and how strong */
const LIT: readonly (readonly [number, number, number, number])[] = [[-3.5, 52.2, -2, 30], [3.5, 52.2, 2, 30], [-3.5, 48.8, 0, 26], ...[0, 1, 2, 3, 4].flatMap((f) => [-9.4, -3].map((x) => [x, 37.2 - f * 3.2, 0, 20] as const)), [0, 21.6, -4, 20], [6, 19.4, -4, 20], ...[4, 14].map((z) => [10, 15, z, 22] as const), ...[0, 1, 2, 3].map((f) => [4, 14.8 - f * 3.2, 26.9, 20] as const)];
/** The house next door, that his own leans on: its roof is what he sees over the torn edge, and where the neighbours get across. Tar with patches, a brick rim that the other house has broken, a tank, aerials and somebody's washing. All of it stands clear of the way over (z -2.4 to -0.4) */
function nextDoor(s: Shape, b: Solid): void {
  const [x0, y0, z0] = lo(b), [x1, y1, z1] = hi(b), r = rolls(85), TAR: Paint = { scan: 'concrete-stained', tint: [0.62, 0.6, 0.58], grime: 0.9 }, PATCH: Paint = { scan: 'metal-flaking', tint: [1.1, 0.8, 0.6], grime: 0.7 }, IRON: Paint = { scan: 'plain', tint: [0.06, 0.055, 0.05], metal: 1 };
  s.box([x0, y0, z0], [x1, y1, z1], { ...OLD, tint: [1.05, 0.98, 0.88] }, { top: TAR }); for (let y = y1 - 3; y > y0 + 1; y -= 3) { s.box([x0 - 0.06, y - 0.12, z0 - 0.06], [x1 + 0.06, y + 0.12, z1 + 0.06], BRICK); for (const z of [-4, -0.2]) s.box([x0 - 0.03, y + 0.9, z - 0.45], [x0 + 0.02, y + 2.1, z + 0.45], r() < 0.4 ? { scan: 'plain', tint: [1, 0.62, 0.3], glow: 0.5 } : IRON); }
  for (const [x, z, w, d] of [[12.6, -3.6, 1.1, 0.8], [14.6, 0, 0.9, 1.1], [14.4, -2.9, 0.7, 0.5]] as const) s.box([x - w / 2, y1, z - d / 2], [x + w / 2, y1 + 0.012, z + d / 2], PATCH);
  const rim = (ax: number, az: number, bx: number, bz: number, gone: number): void => { const long = Math.hypot(bx - ax, bz - az), n = Math.round(long / 0.22); for (let i = 0; i < n; i++) { if (r() < gone) continue; const t0 = i / n, t1 = (i + 1) / n, h = gone > 0.2 ? 0.07 * (1 + Math.floor(3 * r())) : 0.35 + 0.07 * Math.floor(2 * r()), p = [ax + (bx - ax) * t0, az + (bz - az) * t0], q = [ax + (bx - ax) * t1, az + (bz - az) * t1]; s.box([Math.min(p[0], q[0]) - (az === bz ? 0 : 0.11), y1, Math.min(p[1], q[1]) - (az === bz ? 0.11 : 0)], [Math.max(p[0], q[0]) + (az === bz ? 0 : 0.11), y1 + h, Math.max(p[1], q[1]) + (az === bz ? 0.11 : 0)], BRICK); } };
  rim(x0 + 0.11, z0, x0 + 0.11, -2.5, 0.35); rim(x0 + 0.11, -0.3, x0 + 0.11, z1, 0.35); rim(x0, z0 + 0.11, x1, z0 + 0.11, 0.06); rim(x0, z1 - 0.11, x1, z1 - 0.11, 0.06); rim(x1 - 0.11, z0, x1 - 0.11, z1, 0.03);
  // the tank on its feet, the aerials, the vent, and the line with washing between them
  for (const x of [14.6, 15.5]) for (const z of [-4.5, -3.6]) s.box([x - 0.04, y1, z - 0.04], [x + 0.04, y1 + 0.7, z + 0.04], IRON); can(s, [15.05, y1 + 0.7, -4.05], 0.62, 1.15, { scan: 'metal-flaking', tint: [0.8, 1.2, 1.15], grime: 0.6 }, 18); s.tube([[14.5, y1 + 0.75, -4], [14.2, y1 + 0.3, -4], [14.2, y1, -4]], 0.03, IRON, 6);
  for (const [x, z, h] of [[12.2, -4.5, 2.3], [15.6, 0.55, 2.7]] as const) { s.tube([[x, y1, z], [x, y1 + h, z]], 0.02, IRON, 6, true); for (let i = 0; i < 4; i++) s.tube([[x - 0.42 + 0.07 * i, y1 + h - 0.12 * i, z], [x + 0.42 - 0.07 * i, y1 + h - 0.12 * i, z]], 0.009, IRON, 4, true); }
  s.tube([[12.7, y1, 0.4], [12.7, y1 + 0.55, 0.4], [12.55, y1 + 0.68, 0.4]], 0.07, PATCH, 8); s.tube([[12.2, y1 + 1.9, -4.5], [13.4, y1 + 1.74, -4.55], [14.62, y1 + 1.85, -4.6]], 0.006, IRON, 4);
  for (const [x, w, h, tint] of [[12.6, 0.5, 0.8, [1.3, 1.25, 1.1]], [13.2, 0.42, 0.62, [1.1, 0.28, 0.2]], [13.75, 0.55, 0.9, [0.4, 0.6, 0.95]]] as const) s.box([x - w / 2, y1 + 1.78 - h, -4.56], [x + w / 2, y1 + 1.78, -4.54], { scan: 'plain', tint });
}
/** Its sun: the flat stands open to the east, and he falls in the evening. The city's evening sun is behind its back wall; here it comes in low at the open side, from a little south of east (119), for a neighbour stands before the rest */
export const house: BuildPlace = async () => { const p = await fallen(); return { ...p, things: [...(p.things ?? []), ...p.round] }; };
/** `round`: what is seen past its open side, in its own metres, while all its other things go with the floors, in the world's */
export async function fallen(): Promise<Awaited<ReturnType<BuildPlace>> & { round: Object3D[] }> {
  const { solids } = yard(), s = new Shape(), city = new Shape(), { at, wide, deep, tall, door } = POCKET, wall = 0.24;
  // the pocket: a brick niche off the landing, in one place only (fall.ts, POCKET)
  const x1 = at.x + deep, z0 = at.z - wide / 2, z1 = at.z + wide / 2, p: Solid[] = [
    block(at.x, x1 + wall, at.y - 0.28, at.y, z0 - wall, z1 + wall, 'floor'), block(at.x, x1 + wall, at.y + tall, at.y + tall + 0.3, z0 - wall, z1 + wall), block(x1, x1 + wall, at.y, at.y + tall, z0 - wall, z1 + wall), block(at.x, x1, at.y, at.y + tall, z0 - wall, z0), block(at.x, x1, at.y, at.y + tall, z1, z1 + wall),
    block(at.x, at.x + wall, at.y, at.y + tall, z0, at.z - door / 2), block(at.x, at.x + wall, at.y, at.y + tall, at.z + door / 2, z1)];
  for (const b of p) s.box(lo(b), hi(b), BRICK); s.box([FREE.x0, -4, FREE.z0], [FREE.x1, 0, FREE.z1], { scan: 'concrete-dark', grime: 1 });
  for (const b of solids.slice(2)) s.box(lo(b), hi(b), WOOD); nextDoor(s, solids[1]);
  court(s, POCKET, painted() ? EAST : []);
  s.lamp({ at: [at.x + 0.7, at.y + 1.9, at.z], colour: WARM, power: 6, reach: 6, kind: 'lamp' });
  // (the roof of the block in the drawing is where this house has its top floor)
  const drawn = painted(); neighbours(city, 50, FREE, drawn ? sloping(FALLEN) : FALLEN); const round = drawn ? [dressed([[14, 52, 0], [15, 38, 0], [17, 24, 2], [19, 15, 8], [21, 11, 17], [19, 5, 28]], airAt(18.1, 0.45, 0.8, 119), 50, [...FALLEN, ...EAST])] : []; const { movers, sheets, groups } = dress(), paper = papers(sheets), stuff = await furnish(groups); worn.papers = (h) => { paper.follow(h); stuff.follow(h); }; const every = [...solids, ...p];
  return {
    look: { shapes: { ground: s, city }, movers }, things: [...paper.all, ...stuff.all], ground: { solids: every }, solids: lights(every), lamps: [...s.lamps, ...LIT.map(([x, y, z, power]) => ({ at: [x, y, z] as V3, colour: WARM, power, reach: 9, kind: 'lamp' as const }))], lights: { clock: 18.1, bearing: 119, open: 0.45 },
    marks: { start: { at: { x: 1, y: 50.03, z: 0 }, facing: -Math.PI / 2 } }, box: { min: { x: -13, y: 45, z: -7 }, max: { x: 15, y: 53, z: 7 } }, round,
  };
}

// ---------------------------------------------------------------- the theatre
export const theatre: BuildPlace = async () => {
  const { geo } = rooms[0].built(), s = new Shape(), LACQUER: Paint = { scan: 'plaster-pink', tint: [0.8, 0.2, 0.16], grime: 0.6 }; const [floor, ...walls] = geo.solids;
  // (the floor lies aslant: a box about its own middle)
  const m = floor.rot!; s.at([floor.x, floor.y, floor.z], 0, () => s.box([-floor.hx - 0.2, -floor.hy, -floor.hz], [floor.hx + 0.2, floor.hy, floor.hz], { scan: 'wood-planks', tint: [0.7, 0.5, 0.36], grime: 0.8 }), new Quaternion(m.x, m.y, m.z, m.w));
  for (const b of walls) if (b.tone !== 'pass') s.box(b.tone === 'floor' ? [lo(b)[0] - 0.2, lo(b)[1], lo(b)[2]] : lo(b), b.tone === 'floor' ? [hi(b)[0] + 0.2, hi(b)[1], hi(b)[2]] : hi(b), b.tone === 'floor' ? { scan: 'wood-planks', tint: [0.7, 0.5, 0.36], grime: 0.8 } : LACQUER); 
  // the house stands on it: a boarded ceiling on beams, a lintel over the shutter, and dark wood along the foot of the walls
  const roof = STEEL.y + 3.4, BEAM: Paint = { scan: 'wood-planks', tint: [0.3, 0.2, 0.15], grime: 0.9 }; s.box([-3.8, roof, STEEL.z - 0.1], [3.8, roof + 0.3, 5.4], { scan: 'wood-planks', tint: [0.42, 0.24, 0.17], grime: 0.9 }); s.box([-3.8, STEEL.y + 2.02, STEEL.z - 0.36], [3.8, roof + 9, STEEL.z - 0.14], LACQUER);
  // the wall behind the stage up to that ceiling, its plum curtain, and the terrace's stone outside the shutter
  s.box([-3.8, 4, 5], [3.8, roof, 5.4], LACQUER); for (let i = 0; i < 24; i++) s.box([-3.6 + i * 0.3, 0, 4.72 + 0.09 * (i % 2)], [-3.3 + i * 0.3, 8.4, 4.96], { scan: 'plain', tint: i % 2 ? [0.2, 0.05, 0.13] : [0.27, 0.07, 0.17] });
  s.box([-3.6, STEEL.y, STEEL.z - 7], [3.6, STEEL.y + 0.015, STEEL.z - 0.13], PAVE);
  // (inside the side walls: the sun's shadow begins a hand's breadth behind a face, and without a second one in there a bright strip lies along the foot of the wall)
  for (const x of [-3.88, 3.76]) s.box([x, -1, STEEL.z - 6.95], [x + 0.12, STEEL.y + 3.35, 5], BEAM);
  for (let z = 3; z > STEEL.z + 1; z -= 3.1) s.box([-3.6, roof - 0.34, z - 0.13], [3.6, roof, z + 0.13], BEAM);
  // the stage's own frame, gilded, with its curtain tied back on both sides and a fringe over it; the lamps at his feet; the boxes along the walls, between the lanterns; a runner up the aisle, and the iron feet of the rows that have torn loose
  const GOLD: Paint = { scan: 'plain', tint: [0.55, 0.36, 0.1], metal: 0.8 }, PLUSH: Paint = { scan: 'plain', tint: [0.36, 0.03, 0.03] }, FOLD: Paint = { scan: 'plain', tint: [0.24, 0.02, 0.025] }, rise = (z: number): number => Math.max(0, -z * 0.213), HEAD = 4.6;
  for (const side of [-1, 1] as const) {
    const x = (a: number, b: number): [number, number] => [Math.min(side * a, side * b), Math.max(side * a, side * b)], [p0, p1] = x(3.2, 3.6), [q0, q1] = x(3.12, 3.6); s.box([p0, 0, -0.2], [p1, HEAD, 0.16], LACQUER); for (const y of [0, 0.5, HEAD - 0.5]) s.box([q0, y, -0.26], [q1, y + 0.14, 0.22], GOLD); s.box([Math.min(side * 3.2, side * 3.26), 0.6, -0.23], [Math.max(side * 3.2, side * 3.26), HEAD - 0.5, -0.2], GOLD);
    for (let i = 0; i < 7; i++) { const top = 3.5 - i * 0.2, tied = 3.52 - i * 0.055, foot = 3.52 - i * 0.09, d = 0.3 + 0.06 * (i % 2); for (const [a, b, y0, y1] of [[top, tied, 1.5, HEAD], [tied, foot, 0.03, 1.5]] as const) for (let k = 0; k < 5; k++) { const t = (k + 0.5) / 5, u = b + (a - b) * t ** 1.8, [l, h] = x(u - 0.1, u + 0.1); s.box([l, y0 + ((y1 - y0) * k) / 5, d], [h, y0 + ((y1 - y0) * (k + 1)) / 5 + 0.01, d + 0.09], i % 2 ? FOLD : PLUSH); } }
    { const [l, h] = x(3.1, 3.58); s.box([l, 1.44, 0.27], [h, 1.56, 0.48], GOLD); }
  }
  s.box([-3.6, HEAD, -0.2], [3.6, HEAD + 0.7, 0.16], LACQUER); s.box([-3.6, HEAD - 0.04, -0.27], [3.6, HEAD + 0.1, 0.2], GOLD); s.box([-3.6, HEAD + 0.62, -0.27], [3.6, HEAD + 0.74, 0.2], GOLD); for (let i = 0; i < 24; i++) s.box([-3.6 + i * 0.3, HEAD - 0.55 - 0.16 * Math.abs(Math.sin(i * 0.65)), 0.28 + 0.05 * (i % 2)], [-3.3 + i * 0.3, HEAD, 0.36 + 0.05 * (i % 2)], i % 2 ? FOLD : PLUSH);
  for (let i = 0; i < 9; i++) { const x = -2.8 + i * 0.7; s.box([x - 0.12, 0, 0.02], [x + 0.12, 0.11, 0.1], GOLD); s.box([x - 0.08, 0.02, 0.1], [x + 0.08, 0.09, 0.14], { scan: 'plain', tint: [1, 0.72, 0.4], glow: i % 4 === 2 ? 0 : 0.8 }); }
  const boxes: { at: V3; side: 1 | -1 }[] = []; for (const z of [-6.1, -11.5, -16.9, -22.3]) for (const side of [-1, 1] as const) {
    const y = rise(z) + 2.95, x = (a: number, b: number): [number, number] => [Math.min(side * a, side * b), Math.max(side * a, side * b)], [l, h] = x(2.85, 3.6), [f0, f1] = x(2.82, 2.9), [g0, g1] = x(2.78, 2.94); if (z < STEEL.z + 3 || y + 1.2 > roof) continue;
    s.box([l, y - 0.16, z - 1.7], [h, y, z + 1.7], BEAM); s.box([f0, y - 0.2, z - 1.7], [f1, y + 0.72, z + 1.7], LACQUER); for (const v of [-0.22, 0.7]) s.box([g0, y + v, z - 1.75], [g1, y + v + 0.08, z + 1.75], GOLD); for (let i = 0; i < 6; i++) { const u = z - 1.4 + i * 0.56, [a, b] = x(2.79, 2.83); s.box([a, y + 0.02, u - 0.17], [b, y + 0.56, u + 0.17], i % 2 ? PLUSH : GOLD, { bevel: 0.01 }); }
    for (const e of [-1.7, 1.62]) { const [a, b] = x(2.95, 3.6); s.box([a, y, z + e], [b, y + 0.75, z + e + 0.08], LACQUER); } for (const e of [-1.2, 1.2]) s.tube([[side * 2.95, y - 0.16, z + e], [side * 3.3, y - 0.35, z + e], [side * 3.58, y - 0.8, z + e]], 0.045, GOLD, 6); boxes.push({ at: [side * 3.28, y, z], side: side > 0 ? -1 : 1 });
  }
  const tip = new Quaternion().setFromEuler(new Euler(Math.atan(0.213), 0, 0)); for (let z = -0.6; z > STEEL.z + 1; z -= 1.05) { s.at([0, rise(z), z], 0, () => s.box([-0.75, 0, -0.53], [0.75, 0.012, 0.53], PLUSH), tip); for (const x of [-0.82, 0.76]) s.at([x, rise(z), z], 0, () => s.box([0, 0, -0.53], [0.06, 0.014, 0.53], GOLD), tip); if (z < -2) for (let k = 0; k < 5; k++) for (const side of [-1, 1]) if (dice(Math.round(z * 20), k + side * 9) < 0.8) s.at([side * (1.15 + 0.52 * k), rise(z), z], 0, () => { s.box([-0.02, 0, -0.14], [0.02, 0.05, 0.14], IRON); s.box([-0.05, 0, -0.16], [0.05, 0.012, 0.16], IRON); }, tip); }
  for (let i = 0; i < 6; i++) for (const x of [-3.4, 3.4]) { const z = 2 - i * 5.4, y = Math.max(0, -z * 0.213) + 2.5; s.at([x, y, z], 0, () => lantern(s, { size: 0.2, colour: [1, 0.42, 0.14] })); s.lamp({ at: [x * 0.9, y, z], colour: WARM, power: 5, reach: 8, kind: 'lamp' }); }
  return {
    look: { shapes: { theatre: s }, movers: steel() }, things: await theatreThings(boxes), ground: { solids: geo.solids }, solids: lights([...walls.filter((b) => b.tone !== 'pass'), block(-3.6, 3.6, STEEL.y + 3.4, STEEL.y + 3.7, STEEL.z, 5.4)]), lamps: s.lamps, lights: { clock: 18.2 },
    /* (at the footlights: further back the curtain leaves the lens no room, it goes round to the side by itself, and he begins with his face to the curtain) */ marks: { start: { at: { x: 0, y: 0.03, z: 0.7 }, facing: Math.PI } }, box: { min: { x: -3, y: -0.5, z: 0 }, max: { x: 3, y: 2, z: 4.6 } },
  };
};

// ---------------------------------------------------------------- the street, afterwards
/**
 * How the rubble lies on the terrace, as the collapse tester measured it: from the wall outwards (z, m), 5.7 m deep at the wall and 0.4 m at its outer edge,
 * nothing further out than 12 m. Past the house's ends 8 m on the tall neighbour's side (+x) and 11 on the low one's. Nobody stands inside of that.
 */
/** where the front piers went through the terrace (d.terrace.top2 of the drawn city, 22 December): on the tall neighbour's side, in the street's own frame */
export const HOLE = { x0: 4, x1: 12.3, z0: 3, z1: 10.9 } as const;
export const RUBBLE = { out: 12, wall: 5.7, edge: 0.4, low: 11, tall: 8 } as const;
/** the front of what was the house is z = 0 here, and the terrace goes on to z = 22 */
export const street: BuildPlace = async () => {
  const s = new Shape(), city = new Shape(), { side } = BLOCK, { out, wall, edge } = RUBBLE, deep = (z: number): number => wall + ((edge - wall) * z) / out;
  const all: [Solid, Paint][] = [[block(-26, HOLE.x0, -2, 0, -14, 22, 'floor'), PAVE], [block(HOLE.x1, 26, -2, 0, -14, 22, 'floor'), PAVE], [block(HOLE.x0, HOLE.x1, -2, 0, -14, HOLE.z0, 'floor'), PAVE], [block(HOLE.x0, HOLE.x1, -2, 0, HOLE.z1, 22, 'floor'), PAVE], [block(-26, 26, 0, 1.1, 21.6, 22), OLD], [block(-32, -16, 0, 41, -16, 2), { ...OLD, tint: [0.8, 0.86, 0.84] }], [block(16, 34, 0, 57, -17, 1), { ...NEW, tint: [1, 0.86, 0.76] }], [block(-40, 40, 0, 74, -24, -17), { scan: 'rock-dark', grime: 0.8 }]];
  // the hill, four floors high, and what has slid off it on to the terrace: a step a metre, with slabs, bricks and beams over all of it
  all.push([block(-side, side, 0, 10.4, -13, -4), DARK], [block(-side, side, 0, 8, -4, 0), DARK]); const gone = (x: number, z: number): boolean => x > HOLE.x0 && x < HOLE.x1 && z > HOLE.z0 && z < HOLE.z1; for (let z = 0; z < out; z++) for (const [x0, x1] of z + 0.5 > HOLE.z0 && z + 0.5 < HOLE.z1 ? [[-side - 1.5, HOLE.x0], [HOLE.x1, side + 1.5]] : [[-side - 1.5, side + 1.5]]) all.push([block(x0, x1, 0, deep(z + 1) * 0.9, z, z + 1), DARK]);
  for (let i = 0; i < 260; i++) {
    const u = dice(i, 1), v = dice(i, 2), z = -12 + (out + 11) * v, x = (2 * u - 1) * (side + (z > 0 ? 0.6 : 0)), y = gone(x, z) ? -4.6 + 1.6 * dice(i, 11) : z < -4 ? 10.3 : z < 0 ? 8 : deep(z) * 0.9, w = 0.35 + (z > 8 ? 0.5 : 1.7) * dice(i, 4), h = 0.09 + 0.16 * dice(i, 6), d = 0.3 + (z > 8 ? 0.4 : 1) * dice(i, 7);
    const lean = new Quaternion().setFromEuler(new Euler((dice(i, 8) - 0.5) * 1.3, 0, (dice(i, 9) - 0.5) * 1.1)); s.at([x, y, z], 360 * dice(i, 5), () => s.box([-w, -h, -d], [w, h, d], i % 5 === 0 ? BRICK : i % 7 === 0 ? WOOD : i % 3 ? DARK : OLD), lean);
  }
  for (const [b, p] of all) s.box(lo(b), hi(b), p);
  // the hole: the vault under the terrace, two piers that lie in it, iron out of its edge, broken slabs all round it and what is left of the rail
  const { x0, x1, z0, z1 } = HOLE; s.box([x0 - 0.5, -9, z0 - 0.5], [x1 + 0.5, -5, z1 + 0.5], DARK); for (const [a, b] of [[[x0 - 0.5, -6, z0 - 0.5], [x0 - 0.05, -2, z1 + 0.5]], [[x1 + 0.05, -6, z0 - 0.5], [x1 + 0.5, -2, z1 + 0.5]], [[x0, -6, z1 + 0.05], [x1, -2, z1 + 0.5]], [[x0, -6, z0 - 0.5], [x1, -2, z0 - 0.05]]] as [V3, V3][]) s.box(a, b, BRICK);
  for (const [x, z, turn, tip] of [[6.4, 6.6, 20, 0.7], [9.8, 7.8, -35, 0.95]] as const) s.at([x, -3.2, z], turn, () => s.box([-0.45, -3.4, -0.45], [0.45, 3.4, 0.45], OLD), new Quaternion().setFromEuler(new Euler(tip, 0, 0.3)));
  for (let i = 0; i < 46; i++) { const u = dice(i, 21), along = i % 4, x = along === 0 ? x0 : along === 1 ? x1 : x0 + (x1 - x0) * u, z = along === 2 ? z1 : along === 3 ? z0 : z0 + (z1 - z0) * u, w = 0.2 + 0.55 * dice(i, 22), d = 0.18 + 0.4 * dice(i, 23); s.at([x + 0.5 * (dice(i, 24) - 0.5), 0.02, z + 0.5 * (dice(i, 25) - 0.5)], 360 * dice(i, 26), () => s.box([-w, -0.1, -d], [w, 0.12, d], i % 3 ? PAVE : OLD), new Quaternion().setFromEuler(new Euler((dice(i, 27) - 0.5) * 0.8, 0, (dice(i, 28) - 0.5) * 0.8))); if (i % 3 === 0) s.tube([[x, -0.5, z], [x + 0.5 * (dice(i, 29) - 0.5), -0.75 - 0.5 * dice(i, 30), z + (along === 2 ? -0.4 : along === 3 ? 0.4 : 0.2)]], 0.014, IRON, 5, true); }
  for (let i = 0; i <= 5; i++) { const x = x0 - 0.3 + i * 1.78, lean = 0.35 * (dice(i, 31) - 0.35); s.tube([[x, 0, z1 + 0.55], [x + lean, 1.05, z1 + 0.55 - lean]], 0.035, IRON, 7, true); if (i && i !== 3) s.tube([[x - 1.78 + 0.35 * (dice(i - 1, 31) - 0.35), 1.02, z1 + 0.5], [x + lean, 1.05, z1 + 0.55 - lean]], 0.03, IRON, 7, true); }
  for (const x of [-9, 0, 9]) { s.box([x - 0.05, 0, 20.45], [x + 0.05, 3.4, 20.55], IRON); s.box([x - 0.14, 3.3, 20.3], [x + 0.14, 3.55, 20.6], { scan: 'plain', tint: [1, 0.75, 0.45], glow: 0.8 }); s.lamp({ at: [x, 3.2, 20.4], colour: WARM, power: 24, reach: 13, kind: 'lamp' }); }
  const held = carried(BLOCK.down + 1.5), round = new Group(), clock = 18.3, seen = [-10, -4, 0, 5, 10]; city.at([0, 0, -BLOCK.front], 0, () => around(city, -BLOCK.down, painted() ? sloping(held) : held)); if (!painted()) around(city, 0, [...ACROSS]);
  else { const a = airAt(clock, 0.45, 0.8), old = dressed(seen.map((x): P3 => [x, 1.7, 15 + BLOCK.front]), a, -BLOCK.down, held, { y: 0, x: 26, z0: BLOCK.front - 14, z1: BLOCK.front + 22 }); old.position.z = -BLOCK.front; round.add(old, dressed(seen.map((x): P3 => [x, 1.7, 15]), a, 0, [...ACROSS])); }
  const solids = [...all.map(([b]) => b), /* nobody gets in: it stands full of air that cannot be walked through */ block(HOLE.x0 - 0.2, HOLE.x1 + 0.2, -2, 6, HOLE.z0, HOLE.z1 + 0.7, 'pass'), ...ROOM];
  // he and she, ten metres from one another, out of reach of all of it
  return { look: { shapes: { street: s, city } }, ground: { solids }, solids: lights(all.map(([b]) => b)), things: [...await laid(SAVED), round], lamps: [...s.lamps, ...BROUGHT], lights: { clock, open: 0.4 }, marks: { start: mark(-4.6, 0, 14.6, Math.PI / 2), zhen: mark(5.4, 0, 15.6, 2.6), 'zhen-eye': mark(6.75, 0, 14.35, 0) }, box: { min: { x: -14, y: -0.5, z: out }, max: { x: 14, y: 2, z: 21.4 } } };
};

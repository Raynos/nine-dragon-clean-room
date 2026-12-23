// The long gallery in the garden tower, first floor: polished stone, a wall of glass to the gorge, and the servants' stair behind the other one. Three ways through
// that wall, a table against its middle, and nothing else: here Yeung settles things (src/foes/bosses/yeung.ts). City metres; x from the glass to the wall, z from
// north to south. The city's own piece is one solid block there: the card cuts the room out of it (CARVED), and `solidsOfGallery` is what stands in it.
import type { Solid } from '../../core/place';
import type { Paint, Shape } from '../../look/parts/shape';
import type { Box } from '../../zone/city/district';
import { B } from './plan';
import { ALABASTER, BAND, BRONZE, COVE, CRYSTAL, GOLD, JADE, PALE, WALL, WARM } from './stone';

/** the room: the glass, the wall with the doors, its two ends, floor and ceiling */
export const ROOM = { x0: 136.6, x1: 144.2, z0: -164.5, z1: -142.5, y: 340.3, top: 345 } as const;
/** The middles of the three ways through the wall (z), half their width, their height, and how deep they are to the dark of the stair. The table: its middle, half its length, its depth and height */
export const DOORS = [-160.5, -156.1, -147.5] as const, DOOR = { half: 0.6, high: 2.3, deep: 1.1 } as const, TABLE = { z: -153.5 + 1.7, half: 0.95, deep: 0.5, high: 0.86 } as const;
const { x0, x1, z0, z1, y, top } = ROOM, mid = (x0 + x1) / 2, EAST = x1 + DOOR.deep;
/** for the card: his mark in the north, looking down the room, and where one comes in, at the other end. And what his part of the zone needs */
export const YEUNG = { mark: { at: { x: mid, y: y + 0.05, z: -156.5 }, facing: 0 }, in: { at: { x: mid, y: y + 0.05, z: z1 + -1.6 }, facing: Math.PI } };
export const HOUSE = { table: { x: x1 - TABLE.deep / 2, y, z: TABLE.z }, ways: DOORS.map((z) => ({ from: { x: x1 + 0.5, y, z }, to: { x: x0 + 0.7, y, z } })) };
/** the city's block it lies in, and what is cut out of that (Card.carved): the room, open to the front where the glass is, and the depth of the doors */
const [bx, deep, wide, b0, b1] = B.bodies[0], BLOCK = { x0: bx - deep, x1: bx + deep, y0: b0, y1: b1, z0: B.z - wide, z1: B.z + wide } as const;
export const CARVED: Box = { min: { x: BLOCK.x0, y, z: z0 }, max: { x: EAST, y: top, z: z1 } };

const PANEL: Paint = { scan: 'wood-dark', tint: [0.2, 0.115, 0.07], wet: 0.45, grime: 0.05 }, DARK: Paint = { scan: 'plain', tint: [0.02, 0.018, 0.016], grime: 0.4 }, CLOTH: Paint = { scan: 'plain', tint: [0.05, 0.075, 0.07], grime: 0.1 };
/** the wall's lengths between the ways, from north to south */
const LENGTHS: readonly (readonly [number, number])[] = [z0, ...DOORS.flatMap((z) => [z - DOOR.half, z + DOOR.half]), z1].reduce<[number, number][]>((out, z, i, all) => { if (i % 2) out.push([all[i - 1]!, z]); return out; }, []);
export function gallery(s: Shape): void {
  // the floor: pale slabs 1.1 m wide, a band of green stone round them, rubbed until the lamps stand in it
  const edge = 0.55, nx = 6, nz = 18, w = (x1 - x0 - edge * 2) / nx, l = (z1 - z0 - edge * 2) / nz; s.box([x0 - 0.3, y - 0.2, z0], [x1, y - 0.012, z1], BAND, { skip: 'yxXzZ' });
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = x0 + edge + w * i, b = z0 + edge + l * k; s.box([a + 0.003, y - 0.03, b + 0.003], [a + w - 0.003, y, b + l - 0.003], { ...PALE, tint: (i + k) % 2 ? [1.3, 1.25, 1.15] : [1.18, 1.14, 1.05], wet: 1 }, { skip: 'yxXzZ' }); }
  for (const [a, b, c, d] of [[x0, x0 + edge, z0, z1], [x1 - edge, x1, z0, z1], [x0 + edge, x1 - edge, z0, z0 + edge], [x0 + edge, x1 - edge, z1 - edge, z1]] as const) s.box([a, y - 0.03, c], [b, y, d], JADE, { skip: 'y' });
  // the glass: so clean that one sees only its posts, a rail to hold on to, and the evening
  for (let i = 0; i <= 10; i++) { const z = z0 + ((z1 - z0) * i) / 10; s.box([x0 - 0.1, y, z - 0.05], [x0 + 0.08, top - 0.35, z + 0.05], BRONZE, { bevel: 0.008, skip: 'yY' }); }
  s.box([x0 - 0.12, y, z0], [x0 + 0.12, y + 0.16, z1], JADE, { bevel: 0.01, skip: 'yzZ' }); s.box([x0 - 0.08, y + 3.1, z0], [x0 + 0.05, y + 3.17, z1], BRONZE, { skip: 'zZ' }); s.box([x0 - 0.12, top - 0.35, z0], [x0 + 0.16, top, z1], WALL, { bevel: 0.01, skip: 'YzZ' });
  s.tube([[x0 + 0.17, y + 1, z0 + 0.1], [x0 + 0.17, y + 1, z1 - 0.1]], 0.022, GOLD, 8); for (let i = 1; i < 10; i++) { const z = z0 + ((z1 - z0) * i) / 10; s.tube([[x0 + 0.05, y + 1, z], [x0 + 0.17, y + 1, z]], 0.012, GOLD, 6); }
  // the long wall: dark panels to over the doors, pale stone above, a line of light between them
  const over = y + 2.75;
  for (const [a, b] of LENGTHS) {
    s.box([x1, y, a], [x1 + 0.08, over, b], PANEL, { skip: 'yX' }); s.box([x1 - 0.03, y, a], [x1 + 0.01, y + 0.22, b], JADE, { skip: 'yX' });
    const n = Math.max(1, Math.round((b - a) / 1.15)), step = (b - a) / n; for (let i = 0; i < n; i++) { const p = a + step * i + 0.12, q = a + step * (i + 1) - 0.12; for (const [u, v] of [[0.36, 0.95], [1.05, 2.6]] as const) { s.box([x1 - 0.022, y + u, p], [x1 + 0.01, y + u + 0.03, q], BRONZE, { skip: 'X' }); s.box([x1 - 0.022, y + v - 0.03, p], [x1 + 0.01, y + v, q], BRONZE, { skip: 'X' }); for (const z of [p, q - 0.03]) s.box([x1 - 0.022, y + u, z], [x1 + 0.01, y + v, z + 0.03], BRONZE, { skip: 'X' }); } }
  }
  for (const z of DOORS) {
    const a = z - DOOR.half, b = z + DOOR.half, h = y + DOOR.high; s.box([x1, h, a], [x1 + 0.08, over, b], PANEL, { skip: 'X' }); for (const q of [a, b]) s.box([x1 - 0.05, y, q - 0.05], [x1 + 0.12, h + 0.06, q + 0.05], BRONZE, { bevel: 0.008, skip: 'yX' }); s.box([x1 - 0.05, h, a], [x1 + 0.12, h + 0.08, b], BRONZE, { bevel: 0.008, skip: 'X' });
    // behind it the servants' side: a dark step, plaster nobody paints, and a cloth drawn halfway
    s.box([x1, y - 0.02, a], [EAST, y, b], DARK, { skip: 'yx' }); s.quad([x1, y, a], [EAST, y, a], [EAST, h, a], [x1, h, a], DARK, { normal: [0, 0, 1] }); s.quad([EAST, y, b], [x1, y, b], [x1, h, b], [EAST, h, b], DARK, { normal: [0, 0, -1] }); s.quad([EAST, y, a], [EAST, y, b], [EAST, h, b], [EAST, h, a], DARK, { normal: [-1, 0, 0] }); s.quad([x1, h, b], [x1, h, a], [EAST, h, a], [EAST, h, b], DARK, { normal: [0, -1, 0] });
    for (let i = 0; i < 5; i++) s.tube([[EAST - 0.2 + Math.sin(i * 2) * 0.03, y + 0.05, a + 0.07 + i * 0.1], [EAST - 0.2, h, a + 0.06 + i * 0.075]], 0.055, CLOTH, 7);
  }
  s.box([x1, over, z0], [x1 + 0.08, top, z1], WALL, { skip: 'XY' }); s.box([x1 - 0.1, over - 0.02, z0], [x1 + 0.01, over + 0.05, z1], GOLD, { bevel: 0.008, skip: 'X' }); s.box([x1 - 0.07, over + 0.05, z0], [x1 - 0.02, over + 0.075, z1], COVE, { skip: 'yX' });
  // its two ends: alabaster between green stone, lit from behind
  for (const [z, to] of [[z0, 1], [z1, -1]] as const) {
    const back = z - to * 0.08, box = (a: number, b: number, lo: number, hi: number, out: number, p: Paint, bevel = 0.006): void => s.box([a, lo, Math.min(back, z + to * out)], [b, hi, Math.max(back, z + to * out)], p, { bevel, skip: to > 0 ? 'z' : 'Z' });
    box(x0, x1, y, top, 0, WALL); if (to > 0) { box(mid - 1.7, mid + 1.7, y + 0.5, y + 3.9, 0.03, JADE); for (let i = 0; i < 3; i++) box(mid - 1.5 + i * 1.02, mid - 0.54 + i * 1.02, y + 0.7, y + 3.7, 0.05, ALABASTER); }
    // (in the south it is the lift's: two leaves of gold in a frame of green stone, and a line of light over them)
    else { box(mid - 1.45, mid + 1.45, y, y + 2.85, 0.05, JADE, 0.012); for (const e of [0, 1]) { box(mid - 1.1 + e * 1.105, mid - 0.005 + e * 1.105, y + 0.02, y + 2.5, 0.075, GOLD, 0.008); for (let i = 0; i < 5; i++) box(mid - 1 + e * 1.105 + i * 0.2, mid - 0.96 + e * 1.105 + i * 0.2, y + 0.12, y + 2.4, 0.085, BRONZE, 0.004); } box(mid - 1.1, mid + 1.1, y + 2.62, y + 2.68, 0.07, COVE); } box(x0, x1, y, y + 0.22, 0.04, JADE); box(x0, x1, over - 0.02, over + 0.02, 0.02, GOLD);
  }
  // the ceiling: deep fields between beams, a lamp of crystal rods in every second one
  s.quad([x0, top, z0], [x1, top, z0], [x1, top, z1], [x0, top, z1], { ...WALL, tint: [0.6, 0.55, 0.47] }, { normal: [0, -1, 0] });
  for (let i = 0; i <= 8; i++) { const z = z0 + ((z1 - z0) * i) / 8; s.box([x0, top - 0.28, z - 0.11], [x1, top, z + 0.11], PANEL, { bevel: 0.012, skip: 'YxX' }); } for (const x of [x0 + 0.13, mid, x1 - 0.13]) s.box([x - 0.11, top - 0.24, z0], [x + 0.11, top, z1], PANEL, { bevel: 0.012, skip: 'YzZ' });
  for (const z of LAMPS) for (const x of [mid - 1.9, mid + 1.9]) { s.tube([[x, top, z], [x, top - 0.55, z]], 0.012, GOLD, 6); s.box([x - 0.19, top - 0.6, z - 0.19], [x + 0.19, top - 0.55, z + 0.19], GOLD, { bevel: 0.01 }); for (let i = 0; i < 9; i++) { const u = x + ((i % 3) - 1) * 0.12, v = z + (Math.floor(i / 3) - 1) * 0.12; s.box([u - 0.023, top - (i === 4 ? 1.05 : 0.9), v - 0.023], [u + 0.023, top - 0.6, v + 0.023], CRYSTAL, { skip: 'Y' }); } }
  for (const z of LIT) s.lamp({ at: [mid, top - 1.1, z], colour: WARM, power: 95, reach: 14, kind: 'room', inside: true });
  // the hall table: his cup goes down on the left of it, and there is room for a second one
  const { z: tz, half, deep: td, high } = TABLE, t = x1 - td; s.box([t, y + high - 0.045, tz - half], [x1 - 0.02, y + high, tz + half], JADE, { bevel: 0.008 }); s.box([t + 0.04, y + high - 0.17, tz - half + 0.06], [x1 - 0.03, y + high - 0.045, tz + half - 0.06], PANEL); for (const q of [tz - half + 0.1, tz + half - 0.1]) for (const x of [t + 0.08, x1 - 0.08]) s.tube([[x, y, q], [x, y + high - 0.16, q]], 0.024, PANEL, 8); s.box([t + 0.05, y + 0.16, tz - half + 0.08], [x1 - 0.05, y + 0.185, tz + half - 0.08], PANEL);
}
const LAMPS = [1, 3, 5, 7].map((i) => z0 + ((z1 - z0) * i) / 8);
/** What lights it: two for the whole length. The district may have no more than sixty, and the crystal only glows */
const LIT = [z0 + 6, z1 - 6];

const solid = (a: number, b: number, lo: number, hi: number, c: number, d: number, more: Partial<Solid> = {}): Solid => ({ tone: 'wall', x: (a + b) / 2, y: (lo + hi) / 2, z: (c + d) / 2, hx: (b - a) / 2, hy: (hi - lo) / 2, hz: (d - c) / 2, ...more });
/** nobody sees it, but it holds: him, a rope, a shot */
const GLASS_WALL = solid(BLOCK.x0, x0, y, top, z0, z1);
/** the block round the room, as the city has it once the room is cut out: for the light, and for tests */
const block = (): Solid[] => { const q = BLOCK; return [
    solid(q.x0, q.x1, q.y0, y, q.z0, q.z1, { tone: 'floor', floor: 'tile' }), solid(q.x0, q.x1, top, q.y1, q.z0, q.z1), solid(q.x0, EAST, y, top, q.z0, z0), solid(q.x0, EAST, y, top, z1, q.z1), solid(EAST, q.x1, y, top, q.z0, q.z1),
  ]; };
/** what stands in it: the long wall, the three ways, the glass and the table */
export function solidsInGallery(): Solid[] {
  const wallTop = y + DOOR.high; return [
    ...LENGTHS.map(([a, b]) => solid(x1, EAST, y, wallTop, a, b)), solid(x1, EAST, wallTop, top, z0, z1),
    // (through the open ways go those of the house, and nobody else)
    ...DOORS.map((z): Solid => ({ ...solid(x1 + 0.1, x1 + 0.2, y, wallTop, z - DOOR.half, z + DOOR.half), hx: DOOR.half, hz: 0.05, rot: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, edge: 1 })), GLASS_WALL, solid(x1 - TABLE.deep, x1, y, y + TABLE.high, TABLE.z - TABLE.half, TABLE.z + TABLE.half),
  ];
}
export const solidsOfGallery = (): Solid[] => [...block(), ...solidsInGallery()];
/** what keeps the day out: all of it but the glass */
export const shadeOfGallery = (): Solid[] => solidsOfGallery().filter((s) => !s.edge && s !== GLASS_WALL);

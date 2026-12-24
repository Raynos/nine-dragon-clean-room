// The great floor of the Night Market: the whole storey round mission 1's hall, 62 x 62 m between two rows of columns, 21 m high. In its middle a square under
// the opening of Dragon Gate Square, with the sky over it; west of it the wide street along the gorge, east the kitchens' street, south the long hall. Nothing
// in it is a wall but the shops and the stair's house: the stalls stand along the sides, and one sees from end to end. All in the hall's own metres.
import type { Solid } from '../core/place';
import type { Ask, Block, PartName } from '../look/kit/block';
import { hangSign, neonSign } from '../look/parts/parts';
import type { Paint, Shape, V3 } from '../look/parts/shape';
import { dice } from '../look/stand/street';
import { facade } from '../look/street/dress';
import { turned } from '../look/things/make';
import { GAP, STANDS } from '../districts/dyers-hall/stands';
import { CORD, edge, EDGE, GOLD, IRON, paper, RAW, RED, rgb, SHAFT, solid, TILE, WOOD, X, Z, type RGB } from './parts';
import { MIDDLE, STALLS } from './life';
import { loud } from './loud-look';
import { openSquare } from './square';
import { stages } from './stages';

/** the light well that was in the middle, and what was missing in the south: both bear him now */
const NEW: readonly (readonly [x0: number, x1: number, z0: number, z1: number])[] = [[-9, 11, 104, 124], [-19, 21, 134, 145.2]];
/** the columns: x, z */
const COLUMNS: readonly (readonly [number, number])[] = [[-19, 94], [-19, 114], [-19, 134], [1, 134], [21, 114], [21, 134]], RIM: readonly (readonly [number, number])[] = [[-9, 114], [11, 114], [1, 124]], EDGES: readonly (readonly [number, number])[] = [...[-29, 31].flatMap((x) => [84, 94, 114, 134, 144].map((z) => [x, z] as const)), [-19, 84], [-19, 144], [1, 144], [21, 144]];
/** the porch in the south, where the opera plays */
const PORCH = { x0: -8.1, x1: 0.1, z: 148 } as const;
const STONE: Paint = { scan: 'paving-slabs', tint: [1.12, 1.05, 1], wet: 0.8, grime: 0.45 }, DARK: Paint = { scan: 'paving-slabs', tint: [0.62, 0.52, 0.52], wet: 0.85, grime: 0.5 };
const WARM: RGB = [1, 0.66, 0.34], ROSE: RGB = [1, 0.2, 0.06], JADE: RGB = [0.05, 0.85, 0.5], PINK: RGB = [1, 0.12, 0.42], CYAN: RGB = [0.1, 0.8, 0.95], SUN: RGB = [1, 0.5, 0.08], CLOTHS = ['teal', 'red', 'rose', 'red', 'teal'] as const, GLASS = [WARM, JADE, WARM, PINK, CYAN] as const;
/** signs that glow, high on the columns: x, z, which way they reach out, what they say */
const SIGNS: readonly (readonly [x: number, z: number, turn: number, text: string, colour: RGB])[] = [[-19, 94, 90, '夜市', PINK], [-19, 114, -90, '茶', JADE], [-19, 134, 0, '海鮮', CYAN], [1, 134, 0, '麵', SUN], [21, 114, -90, '夜市', CYAN], [21, 134, 180, '茶', PINK], [-29, 114, 90, '冰', CYAN], [31, 114, -90, '麵', SUN]];
/** strings of lanterns from column to column */
const STRINGS: readonly (readonly [x0: number, z0: number, x1: number, z1: number])[] = [[-28.4, 94, -19.6, 94], [-18.4, 94, -9.7, 94], [-28.4, 114, -19.6, 114], [-18.4, 114, -9.7, 114], [-28.4, 134, -19.6, 134], [-18.4, 134, 0.3, 134], [1.7, 134, 20.3, 134], [21.7, 134, 30.4, 134], [11.7, 114, 20.3, 114], [21.7, 114, 30.4, 114], [-19, 95, -19, 113.2], [-19, 114.8, -19, 133.2], [21, 114.8, 21, 133.2]];
/** green between the groups along the gorge and at the columns' feet */
const POTS: readonly (readonly [number, number])[] = [[-29.2, 96.3], [-29.2, 111], [-29.2, 117], [-29.2, 131.4], [-20.4, 114.9], [-17.6, 113.2], [-20.4, 95], [31.2, 96.4], [31.2, 111], [31.2, 131.6], [22.4, 113.2], [19.7, 134.9], [-0.4, 134.8]];
const AMBER: RGB = [1, 0.5, 0.2], BLUE: RGB = [0.45, 0.72, 1];
/** light for the ways themselves, under the strings */
const OVER: readonly (readonly [x: number, z: number, colour: RGB])[] = [[-24, 90, WARM], [-15, 97, AMBER], [-24, 110, WARM], [-14, 112, AMBER], [-23, 130, AMBER], [-16, 124, WARM], [-5, 131, WARM], [11, 134, AMBER], [26, 133, WARM], [16, 114, AMBER], [26, 113, WARM], [-19, 104, WARM], [-17, 139, WARM], [2, 140, WARM], [21, 126, WARM], [19, 100, WARM], [27, 90, BLUE], [27, 141, AMBER], [-5, 124.5, AMBER], [6.5, 126.5, WARM], [-6, 105, WARM], [7.5, 107, AMBER]];


/** Draws it into `b`, its damp paving into `wet`. `phone`: the small setting, with half of what hangs far over the heads. `feet` stops him, `shade` the light, `lens` only the lens */
export function greatFloor(b: Block, wet: Shape, phone = false): { feet: Solid[]; shade: Solid[]; lens: Solid[] } {
  const s = b.walls, r = dice(226), feet: Solid[] = [], shade: Solid[] = [], lens: Solid[] = [], put = (part: PartName, x: number, z: number, turn = 0, o: Partial<Ask> = {}, y = 0): void => b.draw(part, [X(x), y, Z(z)], turn, { seed: Math.round(Math.abs(x * 31 + z * 57)) + 1, ...o });
  // the paving, over the city's plain slabs; round the middle a ring of dark stone
  for (const [x0, x1, z0, z1] of [[EDGE.west, -8.4, EDGE.north - 0.4, EDGE.south], [-8.4, EDGE.east, 104.4, EDGE.south], [10.4, EDGE.east, 94.2, 104.4], [21, EDGE.east, EDGE.north - 0.4, 94.2], [PORCH.x0, PORCH.x1, EDGE.south, PORCH.z]] as const) {
    const nx = Math.max(1, Math.round((x1 - x0) / 3.1)), nz = Math.max(1, Math.round((z1 - z0) / 3.1)), dx = (x1 - x0) / nx, dz = (z1 - z0) / nz;
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const a = X(x0 + dx * i), c = X(x0 + dx * (i + 1)), d = Z(z0 + dz * k), e = Z(z0 + dz * (k + 1)), off = Math.hypot((a + c) / 2 - X(MIDDLE.x), (d + e) / 2 - Z(MIDDLE.z)); wet.quad([a, 0.012, e], [c, 0.012, e], [c, 0.012, d], [a, 0.012, d], off > 7.4 && off < 10.6 ? DARK : STONE); }
  }
  for (const [x0, x1, z0, z1] of NEW) { s.box([X(x0), -0.9, Z(z0)], [X(x1), -0.01, Z(z1)], RAW, { skip: 'y' }); const q = solid(x0, x1, -1, 0, z0, z1, 'floor'); feet.push(q); shade.push(q); }
  feet.push(solid(PORCH.x0, PORCH.x1, -1, 0, EDGE.south, PORCH.z, 'floor'));
  // its edges: a wall to the hip and an iron rail on it, and nothing over that. The northern one is the square's (square.ts)
  const low = (x0: number, z0: number, x1: number, z1: number): void => { feet.push(edge(s, x0, z0, x1, z1)); };
  const { west, east, north, south } = EDGE; low(west, north, west, south); for (const [a, c] of STANDS ? [[north, GAP[0]], [GAP[1], south]] : [[north, south]]) low(east, a!, east, c!); const open = openSquare(b, wet); feet.push(...open.feet); shade.push(...open.shade); low(PORCH.x0, south, PORCH.x0, PORCH.z); low(PORCH.x1, south, PORCH.x1, PORCH.z);
  feet.push(solid(PORCH.x0, PORCH.x1, 0, 4.4, PORCH.z - 0.1, PORCH.z + 0.1));
  // the stair's house from the street behind it: kitchens and homes over them, as high as the storey
  facade(b, { left: [X(11.6), Z(94.6)], right: [X(21), Z(94.6)], from: 0, top: 20.6, seed: 447, reach: 0.55, bare: true, clear: [4.5, 10] }); s.box([X(20.9), 0, Z(82.8)], [X(21.1), 22.9, Z(94.6)], RAW);
  for (const q of [solid(11.6, 21.1, 0, 21, 94.2, 94.6), solid(20.9, 21.1, 0, 21, 82.8, 94.6)]) { feet.push(q); shade.push(q); }
  // the flanks of mission 1's hall, bare as they were: homes over its doors, to the gorge and to the kitchens
  facade(b, { left: [X(-9.66), Z(83)], right: [X(-9.66), Z(103.7)], from: 5, top: 20.6, seed: 613, reach: 0.4, bare: true, clear: [4.9, 10.4] }); facade(b, { left: [X(11.66), Z(103.7)], right: [X(11.66), Z(94.7)], from: 5, top: 20.6, seed: 631, reach: 0.4, bare: true });
  // south, before the cut rock: two rows of houses, the tunnel's mouth between them
  for (const [i, [x0, x1]] of ([[west, PORCH.x0 - 0.3], [PORCH.x1 + 0.3, 16.4], [16.4, east]] as const).entries()) { facade(b, { left: [X(x1), Z(south + 0.1)], right: [X(x0), Z(south + 0.1)], from: 0, top: [20.6, 17.4, 20.6][i]!, seed: 521 + i * 37, reach: 0.55, bare: true, clear: [4.2, 9.8] }); const q = solid(x0, x1, 0, 21, south + 0.1, south + 0.5); feet.push(q); shade.push(q); }
  // the columns: those round the square red as the ones above them, the others tiled, with bills over bills
  for (const [x, z] of RIM) { s.box([X(x) - 0.74, 0, Z(z) - 0.74], [X(x) + 0.74, 6.3, Z(z) + 0.74], RED, { bevel: 0.05, skip: 'yY' }); for (const y of [0, 5.9]) s.box([X(x) - 0.8, y, Z(z) - 0.8], [X(x) + 0.8, y + 0.4, Z(z) + 0.8], GOLD, { bevel: 0.04 }); feet.push(solid(x - 0.74, x + 0.74, 0, 6.3, z - 0.74, z + 0.74)); }
  for (const [list, wide] of [[COLUMNS, 0.8], [EDGES, 0.66]] as const) for (const [x, z] of list) {
    s.box([X(x) - wide + 0.03, 1.5, Z(z) - wide + 0.03], [X(x) + wide - 0.03, 20.9, Z(z) + wide - 0.03], SHAFT, { bevel: 0.03, skip: 'yY' }); s.box([X(x) - wide, 6.7, Z(z) - wide], [X(x) + wide, 7.1, Z(z) + wide], GOLD, { bevel: 0.03 }); s.box([X(x) - wide, 0, Z(z) - wide], [X(x) + wide, 1.5, Z(z) + wide], TILE, { bevel: 0.02, skip: 'y' }); s.box([X(x) - wide - 0.03, 1.5, Z(z) - wide - 0.03], [X(x) + wide + 0.03, 1.6, Z(z) + wide + 0.03], GOLD, { bevel: 0.02 }); feet.push(solid(x - wide, x + wide, 0, 21, z - wide, z + wide));
    for (const turn of [0, 90, 180, 270]) s.at([X(x), 0, Z(z)], turn, () => { for (let k = 0; k < 4; k++) s.bill(Math.floor(r() * 12), [(r() - 0.5) * wide, 1.85 + r() * 0.7, wide - 0.026 + k * 0.0015], 0.34 + r() * 0.2); });
  }
  for (const [x, z, turn, text, colour] of SIGNS) s.at([X(x), 4.4, Z(z)], turn, () => { s.at([0, 0, 0.78], 0, () => { hangSign(s, text, { size: 1.15, colour: rgb(colour), edge: rgb(ROSE), power: 42, off: 0.9, turn: 90 }); }); });
  for (const [i, [x0, z0, x1, z1]] of STRINGS.entries()) b.draw('lanterns', [X(x0), 6.5, Z(z0)], 0, { seed: 31 + i, open: true, to: [x1 - x0, 0.1, z1 - z0] });
  // the great sign over the way into the mountain, on a frame of its own: one sees it from everywhere on this floor
  { const x = X((PORCH.x0 + PORCH.x1) / 2), z = Z(EDGE.south + 0.1); for (const e of [-1, 1]) s.box([x + e * 4.3 - 0.14, 0, z - 0.14], [x + e * 4.3 + 0.14, 11.6, z + 0.14], RED, { bevel: 0.03 }); for (const y of [6.6, 11.3]) s.box([x - 4.9, y, z - 0.1], [x + 4.9, y + 0.28, z + 0.1], RED, { bevel: 0.03 }); s.at([x, 7.1, z - 0.2], 180, () => { neonSign(s, '夜市', { size: 3.4, colour: rgb(PINK), edge: rgb(CYAN), power: 160, glow: 0.62, round: true, board: { scan: 'wood-planks', tint: [0.12, 0.05, 0.05], wet: 0.8, grime: 0.9 }, stand: 0.12 }); });
    for (const e of [-1, 1]) feet.push(solid((PORCH.x0 + PORCH.x1) / 2 + e * 4.3 - 0.14, (PORCH.x0 + PORCH.x1) / 2 + e * 4.3 + 0.14, 0, 11.6, EDGE.south - 0.04, EDGE.south + 0.24)); for (const e of [-1.6, 1.6]) s.lamp({ at: [x + e, 6.2, z - 1.4], colour: rgb(PINK), power: 190, reach: 13, kind: 'sign' }); }
  // the stalls, two of three with a cloth on two sticks, a lit lantern over every second one, and what is left standing beside it
  for (const [i, [x, z, turn]] of STALLS.entries()) {
    const side = Math.abs(turn) === 90, dir = turn * Math.PI / 180, ox = Math.round(Math.sin(dir)), oz = Math.round(Math.cos(dir)), seed = 300 + i * 13, roofed = i % 3 !== 2, about = (out: number, along: number, deep: number, y0: number, y1: number): Solid => solid(x + ox * out - (side ? deep : along), x + ox * out + (side ? deep : along), y0, y1, z + oz * out - (side ? along : deep), z + oz * out + (side ? along : deep));
    put('stall', x, z, turn, { seed, wide: 2.4, out: 1.05 }); feet.push(about(0.5, 1.2, 0.5, 0, 1));
    if (roofed) { put('awning', x - ox * 0.35, z - oz * 0.35, turn, { seed, wide: 3, high: 3.1, cloth: CLOTHS[i % CLOTHS.length] }, 3.1); lens.push(about(1.05, 1.55, 1.4, 1.9, 3.25)); }
    s.at([X(x), 0, Z(z)], turn, () => {
      for (const e of roofed ? [-1.4, 1.4] : [0.9]) s.tube([[e, 0, -0.3], [e, roofed ? 3.14 : 2.75, -0.3]], 0.035, WOOD, 6); s.tube([[roofed ? 0 : 0.9, 2.75, -0.3], [0, 2.7, 0.7], [0, 2.56, 0.7]], 0.012, CORD, 4);
      paper(s, [0, 2.12, 0.7], 0.5, i % 4 === 1 ? SUN : ROSE); if (i % 2 === 0) s.lamp({ at: [0, 2.1, 1.25], colour: rgb(GLASS[(i / 2) % GLASS.length]!), power: 74, reach: 7.5, kind: 'lamp' });
    });
    if (i % 3 === 1) put(i % 2 ? 'crates' : 'basket', x - ox * 0.6 + oz * 1.7, z - oz * 0.6 - ox * 1.7, turn);
  }
  // the two stages, and the islands between the lanes (stages.ts)
  feet.push(...stages(b));
  // the other half of it: kitchens, galleries, neon, lanterns and the dragon
  feet.push(...loud(b, phone));
  for (const [x, z] of POTS) put('pot', x, z, x * 40, { high: 0.9, seed: Math.round(z) * 4 + 1 });
  for (const [x, z, colour] of OVER) s.lamp({ at: [X(x), 5.7, Z(z)], colour: rgb(colour), power: 430, reach: 15, kind: 'lamp' });
  return { feet, shade, lens };
}

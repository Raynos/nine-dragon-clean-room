// The shapes of the Dyers' Hall, for a worker (src/zone/city/shapes.ts): vats with their colour in them, channels of dyed water in the floor, a hundred cloths from the beams, the stair outside.
import { Block } from '../../look/kit/block';
import { hangSign, rail } from '../../look/parts/parts';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import { facade } from '../../look/street/dress';
import { turned } from '../../look/things/make';
import type { Shapes } from '../../zone/city/shapes';
import { CORD, DARK, GOLD, IRON, RAW, RED, ROSE, SUN, WARM, WOOD, flat, hung, paper, paved } from '../market-parts';
import { BEAM, CLIMB, CLOTHS, COLUMNS, FRONTS, GREAT, HALL, NEW, STAIR, TABLES, UPPER, VAT, VATS, WELL, WHEEL, Y, rails, solids, type Dye } from './plan';

/** the cloth, and the bath it comes out of */
const CLOTH: Readonly<Record<Dye, V3>> = { red: [0.72, 0.05, 0.03], blue: [0.05, 0.15, 0.42], gold: [0.9, 0.5, 0.08], green: [0.05, 0.36, 0.24], plum: [0.4, 0.07, 0.3] }, BATH: Readonly<Record<Dye, V3>> = { red: [0.55, 0.02, 0.02], blue: [0.02, 0.09, 0.4], gold: [0.75, 0.33, 0.02], green: [0.01, 0.3, 0.18], plum: [0.3, 0.02, 0.24] };
const FLOOR: Paint = { scan: 'tile-brown', tint: [1.15, 0.82, 0.62], wet: 0.85, grime: 0.55 }, OLD: Paint = { scan: 'paving-slabs', tint: [0.72, 0.6, 0.54], wet: 0.85, grime: 0.6 }, BRICK: Paint = { scan: 'tile-brown', tint: [0.8, 0.46, 0.34], wet: 0.6, grime: 0.7 }, CANE: Paint = { scan: 'wood-planks', tint: [0.75, 0.58, 0.34], wet: 0.4, grime: 0.4 }, TILE: Paint = { scan: 'tile-white', tint: [0.42, 0.66, 0.56], wet: 0.7, grime: 0.6 };
const bath = (d: Dye): Paint => ({ scan: 'plain', tint: BATH[d], wet: 1, glow: 0.045 });

function floor(s: Shape, wet: Shape): void {
  const { x0, x1, z0, z1 } = HALL; for (const [a, b, c, d] of [[x0, x1, z0, 103.6], [x0, -9.4, 103.6, 124.4], [-9.4, 11.4, 103.6, 124.4], [11.4, x1, 103.6, 124.4], [x0, x1, 124.4, 134.6], [x0, WELL[0], 134.6, 143.4], [WELL[1], x1, 134.6, 143.4], [WELL[0], WELL[1], WELL[3], 143.4], [x0, x1, 143.4, z1]] as const) paved(wet, a, b, c, d, Y, (b - a) > 50 ? OLD : FLOOR); for (const [a, b, c, d] of NEW) s.box([a, Y - 0.5, c], [b, Y, d], RAW, { skip: 'Y' });
  // the channels: from each vat to the great one, a hand wide, in the vat's own colour
  for (const [x, z, dye] of VATS) { const dx = GREAT.x - x, dz = GREAT.z - z, m = Math.hypot(dx, dz), nx = dx / m, nz = dz / m, a: V3 = [x + nx * VAT.r, Y + 0.022, z + nz * VAT.r], e: V3 = [GREAT.x - nx * (GREAT.r - 0.1), Y + 0.022, GREAT.z - nz * (GREAT.r - 0.1)]; for (const [w, y, p] of [[0.3, 0, DARK], [0.17, 0.006, bath(dye)]] as const) { const q = (o: V3, k: number): V3 => [o[0] - nz * w * k, o[1] + y, o[2] + nx * w * k]; s.quad(q(a, 1), q(e, 1), q(e, -1), q(a, -1), p, { normal: [0, 1, 0] }); } }
  // the way that leads through it, a band of darker stone from the stair to the west
  for (let x = x0 + 0.4; x < x1 - 1; x += 1.9) if (Math.abs(x - GREAT.x) > 7) wet.quad([x, Y + 0.018, 127.9], [x + 1.8, Y + 0.018, 127.9], [x + 1.8, Y + 0.018, 126.3], [x, Y + 0.018, 126.3], OLD);
}
/** a round vat of brick with a rim of wood, and its bath */
function vat(s: Shape, x: number, z: number, dye: Dye, r: number, high: number): void {
  turned(s, [x, Y, z], [[r, 0], [r + 0.04, high * 0.5], [r, high - 0.12], [r + 0.07, high - 0.1], [r + 0.07, high], [r - 0.16, high], [r - 0.18, high - 0.16], [0, high - 0.16]], BRICK, 24, { paints: [BRICK, BRICK, WOOD, WOOD, WOOD, WOOD, bath(dye)] });
  s.tube([[x - r * 0.4, Y + high - 0.3, z + r * 0.3], [x + r * 0.5, Y + high + 1.1, z - r * 0.5]], 0.035, CANE, 6);
}
function great(s: Shape): void {
  const { x, z, r, high } = GREAT, DYES = ['red', 'gold', 'blue', 'green'] as const; turned(s, [x, Y, z], [[r, 0], [r + 0.06, 0.55], [r, high - 0.14], [r + 0.1, high - 0.12], [r + 0.1, high], [r - 0.24, high], [r - 0.26, high - 0.2]], TILE, 48, { paints: [TILE, TILE, GOLD, GOLD, GOLD, RED] });
  // (four baths, with walls of brick between them)
  for (let q = 0; q < 4; q++) for (let i = 0; i < 10; i++) { const a = (q + i / 10) * Math.PI / 2, b = (q + (i + 1) / 10) * Math.PI / 2, o: V3 = [x, Y + high - 0.2, z], p = (t: number): V3 => [x + Math.sin(t) * (r - 0.2), Y + high - 0.2, z + Math.cos(t) * (r - 0.2)]; s.quad(o, p(a), p(b), o, bath(DYES[q]!)); }
  for (const [hx, hz] of [[r - 0.2, 0.11], [0.11, r - 0.2]] as const) s.box([x - hx, Y + 0.2, z - hz], [x + hx, Y + high + 0.04, z + hz], RED, { bevel: 0.02 });
  // the wheel: a mast, a ring under the beams, spokes, and the cloths all round it
  s.tube([[x, Y + high, z], [x, BEAM, z]], 0.17, RED, 10); for (const [q, y] of [[WHEEL.r, 0], [WHEEL.r * 0.55, 0.5]] as const) s.tube(Array.from({ length: 33 }, (_, i): V3 => [x + Math.sin(i / 16 * Math.PI) * q, BEAM - 0.6 + y, z + Math.cos(i / 16 * Math.PI) * q]), 0.07, CANE, 6);
  for (let i = 0; i < WHEEL.many; i++) { const a = i / WHEEL.many * Math.PI * 2, px = x + Math.sin(a) * WHEEL.r, pz = z + Math.cos(a) * WHEEL.r; s.tube([[x, BEAM - 0.2, z], [px, BEAM - 0.6, pz]], 0.045, CANE, 5); const dyes = ['red', 'gold', 'red', 'plum', 'blue', 'green'] as const; hung(s, [px, BEAM - 0.62, pz], a * 180 / Math.PI, 1.55, Y + WHEEL.low + (i % 3) * 0.55, CLOTH[dyes[i % 6]!], i * 1.7 + 3); }
  for (const a of [0.8, 2.4, 3.9, 5.5]) paper(s, [x + Math.sin(a) * (r + 0.9), BEAM - 7.4, z + Math.cos(a) * (r + 0.9)], 0.95, ROSE);
}
function stair(s: Shape, wet: Shape): void {
  const { x0, x1, gap, from, to, end, steps } = STAIR, up = (UPPER - Y) / steps, long = (to - from) / steps; paved(wet, x0, x1, gap[0], from, UPPER, OLD); s.box([x0, UPPER - 0.5, gap[0]], [x1, UPPER, from], RAW, { skip: 'Y' }); paved(wet, x0 - 0.2, x1, to, end, Y, OLD); s.box([x0 - 0.2, Y - 0.5, to], [x1, Y, end], RAW, { skip: 'Y' });
  for (let k = 0; k < steps; k++) { const y = UPPER - up * k, z = from + long * k; s.box([x0, y - up - 0.14, z - 0.02], [x1, y - up * 0, z + 0.001], RAW, { skip: 'zZ' }); s.box([x0, y - up - 0.12, z], [x1, y - up, z + long + 0.02], RAW, { skip: 'z' }); s.box([x0, y - up - 0.03, z + long - 0.02], [x1, y - up + 0.004, z + long + 0.03], GOLD, { skip: 'z' }); }
  for (const x of [x0 + 0.25, x1 - 0.25]) s.tube([[x, UPPER - 0.7, from], [x, Y - 0.6, to]], 0.2, IRON, 6); for (const t of [0.25, 0.6]) { const y = UPPER - (UPPER - Y) * t, z = from + (to - from) * t; s.box([x0 - 0.4, y - 1.2, z - 0.16], [x1, y - 0.85, z + 0.16], DARK); }
  for (const z of [gap[0] + 0.2, from - 0.1]) { for (const x of [x1 - 0.1]) { s.tube([[x, UPPER, z], [x, UPPER + 3.2, z]], 0.06, RED, 7); paper(s, [x - 0.4, UPPER + 2.1, z], 0.5, ROSE); } } s.lamp({ at: [34.4, UPPER + 2.4, 98.8], colour: WARM, power: 120, reach: 9, kind: 'lamp' });
  for (const t of [0.3, 0.68]) { const y = UPPER - (UPPER - Y) * t, z = from + (to - from) * t; paper(s, [x1 - 0.35, y + 2.3, z], 0.5, SUN); s.tube([[x1 - 0.05, y, z], [x1 - 0.05, y + 3, z], [x1 - 0.35, y + 2.85, z]], 0.04, RED, 6); s.lamp({ at: [x1 - 0.8, y + 2.2, z], colour: WARM, power: 95, reach: 9, kind: 'lamp' }); }
  s.at([34.3, UPPER + 3.5, gap[1] - 0.1], 0, () => { hangSign(s, '染', { size: 1.3, colour: ROSE, edge: SUN, power: 55, off: 0.2, turn: 0 }); });
}
export const shapes: Shapes = () => {
  const b = new Block(), s = b.walls, wet = new Shape(), r = dice(211); floor(s, wet); great(s); stair(s, wet); for (const [x, z, dye] of VATS) vat(s, x, z, dye, VAT.r, VAT.high);
  for (const [x, z, turn, wide, low, dye] of CLOTHS) hung(s, [x, BEAM - 1.4 - r() * 1.6, z], turn, wide, Y + low, CLOTH[dye], x + z * 1.3);
  // bamboo from column to column, on which all of it hangs
  for (const [x, z0, z1] of [[-28.6, 96, 144], [-24.8, 96, 144], [-20.8, 96, 144], [-18.9, 104, 124], [21.1, 104, 124]] as const) s.tube([[x, BEAM - 1.1, z0], [x, BEAM - 1.1, z1]], 0.06, CANE, 6); for (const z of [98, 101, 106.6, 109.4, 116.6, 119.4, 126.6, 129.4, 136.6, 139.6]) s.tube([[-29.4, BEAM - 1.2, z], [-20.6, BEAM - 1.2, z + 0.3]], 0.05, CANE, 5); s.tube([[-9, BEAM - 1.2, 134.2], [11, BEAM - 1.2, 134.2]], 0.06, CANE, 6);
  // the columns: tiles to the hip, the city's concrete over them, a band of gold and a sign on some
  for (const [i, [x, z]] of COLUMNS.entries()) { s.box([x - 0.82, Y, z - 0.82], [x + 0.82, Y + 1.5, z + 0.82], TILE, { bevel: 0.02, skip: 'y' }); s.box([x - 0.79, Y + 1.5, z - 0.79], [x + 0.79, UPPER - 0.6, z + 0.79], DARK, { skip: 'yY', bevel: 0.03 }); s.box([x - 0.85, Y + 1.5, z - 0.85], [x + 0.85, Y + 1.62, z + 0.85], GOLD, { bevel: 0.02 }); if (i % 4 === 1) s.at([x, Y + 4.6, z], x < 0 ? 90 : -90, () => { s.at([0, 0, 0.82], 0, () => { hangSign(s, i % 8 === 1 ? '布' : '染', { size: 1.1, colour: i % 8 === 1 ? SUN : ROSE, edge: ROSE, power: 40, off: 0.8, turn: 90 }); }); }); }
  // the shops in the north, homes over them up to the beams
  facade(b, { left: [HALL.x0, HALL.z0], right: [HALL.x1, HALL.z0], from: Y + 3.3, top: UPPER - 0.8, seed: 877, reach: 0.5, bare: true }); let last = HALL.x0 as number; for (const [x, wide, trade, buys] of FRONTS) { s.box([last, Y, HALL.z0 - 0.3], [x - wide / 2, Y + 3.3, HALL.z0], RAW, { skip: 'z' }); last = x + wide / 2; b.draw('shop', [x, Y, HALL.z0], 0, { seed: Math.round(x * 7) + 300, wide, high: 2.8, trade, open: true }); s.box([x - wide / 2, Y + 2.8, HALL.z0 - 0.3], [x + wide / 2, Y + 3.3, HALL.z0 + 0.05], RED, { bevel: 0.02 }); s.lamp({ at: [x, Y + 2.5, HALL.z0 + 1.2], colour: buys ? SUN : WARM, power: 80, reach: 8, kind: 'lamp' }); if (Math.abs(x) > 20 || buys) b.draw('awning', [x, Y + 3.2, HALL.z0 + 0.05], 0, { seed: Math.round(x) + 60, wide: Math.min(5, wide), cloth: buys ? 'red' : 'teal', high: 3.2 }); } s.box([last, Y, HALL.z0 - 0.3], [HALL.x1, Y + 3.3, HALL.z0], RAW, { skip: 'z' });
  // the wash tables, bales of cloth, and the scaffold up to the catwalk
  for (const [x, z] of TABLES) { s.box([x - 1, Y + 0.75, z - 0.5], [x + 1, Y + 0.85, z + 0.5], WOOD, { bevel: 0.02 }); for (const [a, c] of [[-0.85, -0.38], [0.85, -0.38], [-0.85, 0.38], [0.85, 0.38]] as const) s.box([x + a - 0.05, Y, z + c - 0.05], [x + a + 0.05, Y + 0.75, z + c + 0.05], WOOD, { skip: 'yY' }); for (let i = 0; i < 5; i++) { const d = Object.values(CLOTH)[i]!; s.box([x - 0.9 + i * 0.36, Y + 0.85, z - 0.3], [x - 0.62 + i * 0.36, Y + 1.02 + (i % 3) * 0.07, z + 0.3], flat([d[0] * 0.9, d[1] * 0.9, d[2] * 0.9]), { bevel: 0.03, skip: 'y' }); } }
  s.box([10.2, Y, 100.8], [11.8, Y + 1.1, 102.4], flat(CLOTH.blue), { bevel: 0.08, skip: 'y' }); s.box([10.18, Y + 0.5, 100.78], [11.82, Y + 0.6, 102.42], CORD);
  for (const [x, z, up] of CLIMB) { for (const [a, c] of [[-1.2, -0.9], [1.2, -0.9], [-1.2, 0.9], [1.2, 0.9]] as const) s.tube([[x + a, Y, z + c], [x + a, Y + up + 0.5, z + c]], 0.05, CANE, 6); for (let i = 0; i < 6; i++) s.box([x - 1.3 + i * 0.44, Y + up - 0.1, z - 1], [x - 0.9 + i * 0.44, Y + up, z + 1], WOOD, { bevel: 0.01 }); } for (let i = 0; i < 20; i++) s.box([-9 + i * 0.48, Y + 9.22, 100.6], [-8.55 + i * 0.48, Y + 9.35, 102.2], WOOD, { bevel: 0.01 }); for (const x of [-8.8, -4.2, 0.4]) for (const z of [100.7, 102.1]) s.tube([[x, Y + 9.2, z], [x, UPPER - 0.6, z]], 0.03, CORD, 5);
  for (const run of rails()) rail(s, run.map(([x, y, z]): V3 => [x, y, z]), { high: 1.05, every: 1.8, paint: IRON });
  for (const [part, x, z, turn, seed] of [['cart', -7, 97.6, 80, 4], ['crates', 29.4, 103, -90, 7], ['crates', 29.6, 132.8, -90, 9], ['basket', 23.6, 110.6, 0, 5], ['basket', 23.4, 117, 30, 8], ['carton', 27.4, 134.4, 20, 3], ['pot', -29, 125.4, 0, 14], ['pot', -29, 112.6, 0, 19], ['pot', 30.8, 131, 0, 24], ['gas', 28.4, 96.2, 0, 2], ['basket', -12.6, 130.8, 0, 6], ['basket', 18, 121, 0, 9]] as const) b.draw(part, [x, Y, z], turn, { seed });
  // light: warm pools over the ways, the colour of its bath over each vat, a strong one under the wheel; and strings of lanterns that lead from the stair to the middle
  for (const [x, z, dye] of VATS) s.lamp({ at: [x, Y + 2.1, z], colour: dye === 'blue' ? [0.25, 0.5, 1] : dye === 'green' ? [0.2, 0.95, 0.55] : dye === 'plum' ? [1, 0.25, 0.75] : dye === 'red' ? ROSE : SUN, power: 65, reach: 7, kind: 'lamp' });
  for (const [x, z, power] of [[GREAT.x - 7, GREAT.z, 190], [GREAT.x + 7, GREAT.z, 190], [GREAT.x, GREAT.z - 7, 170], [GREAT.x, GREAT.z + 7, 170], [26, 127, 200], [26, 115, 150], [26, 105, 150], [20, 138, 150], [-15, 113.8, 130], [-13.6, 138.4, 150], [-24.6, 104, 130], [-24.6, 122.8, 130], [-24.6, 133, 130], [-4, 99.6, 140], [16, 100, 120], [1, 126.6, 130]] as const) s.lamp({ at: [x, Y + 4.6, z], colour: WARM, power, reach: 12, kind: 'lamp' });
  for (const [i, [a, c, d, e]] of ([[30.2, 124, 21.8, 124], [20.2, 124, 11.8, 124], [30.2, 104, 21.8, 104], [20.2, 104, 11.8, 104], [-9.8, 104, -18.2, 104], [-9.8, 124, -18.2, 124], [-9.8, 134, -18.2, 134], [11.8, 134, 20.2, 134]] as const).entries()) b.draw('lanterns', [a, Y + 6.2, c], 0, { seed: 611 + i, open: true, to: [d - a, 0, e - c] });
  return { look: { shapes: { 'dyers-hall': s }, green: b.leaves, cloth: b.washing, awnings: b.awnings, goods: b.goods, wet, lens: [] }, prints: [], lamps: s.lamps, solids: [], ground: { solids: solids() } };
};

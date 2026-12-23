// The furnishing of the flooded hall, for the city and for mission 4 alike, in the hall's metres. What must stay free, for the fight and the
// talks there: 10.6 m round the middle but for the lamps, the walk x -2..2 from z 19.4 to the ring, and the sight on to the noodle bar and its
// sign. The fight's lens looks over the ring of counters: what is tall stands on their outer half.
import type * as THREE from 'three/webgpu';
import { turn } from '../../core/physics';
import { hash2 } from '../../core/rng';
import { DROWNED_MARKET, openDrownedMarket, type DrownedMarketName } from '../../look/catalogue/drowned-market';
import { openWestMarket, type WestMarketName } from '../../look/catalogue/west-market';
import { Green } from '../../look/green/green';
import { COLD, GOLD, TEAL, WARM, awning, lantern, neonSign } from '../../look/parts/parts';
import type { Set4 } from '../../look/hall/build';
import { stall } from '../../look/hall/drum';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { prints } from '../../look/hall/prints';
import { stock } from '../../look/hall/stock';
import { hanging, hungThings } from './hanging';
import { round } from './where';

const RAD = Math.PI / 180, Z = 15, BULB: Paint = { scan: 'plain', tint: WARM, glow: 0.7 };
const GLASS: Paint = { scan: 'plain', tint: [0.03, 0.2, 0.19], wet: 1, glow: 0.12 }, EEL: Paint = { scan: 'plain', tint: [0.02, 0.025, 0.02], wet: 1 };
const MOSS: Paint = { scan: 'tile-white', tint: [0.3, 0.38, 0.26], grime: 1, wet: 0.9 };
/** a counter of the ring: 5.4 m by 4 m, its top at 1.3 m */
const TOP = 1.3, LONG = 5.4, DEEP = 4;
export interface Table { x: number; z: number; a: number }
/** a thing of the West Market's set or of this market's own: hall metres, degrees */
interface Load { name: WestMarketName | DrownedMarketName; at: V3; turn: number }
export interface Left { tables: Table[]; loads: Load[] }

/** the tables as they were left, and all that is a thing of its own and stands or hangs somewhere (`loose`) */
export function left(): Left {
  const tables: Table[] = [], loads: Load[] = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2 + 0.02, [x, z] = round(a / RAD, 20.2); if (Math.abs(x) >= 4.5) tables.push({ x, z, a }); }
  for (let k = 0; k < 12; k++) if (k % 6) loads.push(...laid(k));
  loads.push(...afloat(), ...sold(), ...hungThings()); return { tables, loads };
}
/** the noodle bar and its sign, the lamps, the tables, and what lies on the counters of the ring */
export function furnish(s: Set4): Left {
  const { shape } = s;
  s.box(-3, 3, 0, 0.95, -Z + 0.9, -Z + 1.9, P.counter, { bevel: 0.03 }); for (const x of [-2.2, -0.6]) shape.tube([[x, 0, -Z + 0.05], [x, 3.9, -Z + 0.05]], 0.04, P.iron); shape.box([-2.3, 2.1, -Z], [-0.5, 3.9, -Z + 0.1], P.iron, { bevel: 0.02 });
  for (const [x, z] of [[-9.4, -6], [9.6, -5.4], [-9.8, 3.4], [9.4, 6.2]] as const) s.box(x - 0.9, x + 0.9, 0, 0.85, z - 0.5, z + 0.5, P.counter, { bevel: 0.02 });
  // (the sign is teal, and pink where it is broken, as in picture 11: the only colours in here, on the pillars and in the water)
  shape.lamp({ at: [-2.5, 2.9, -Z + 0.7], colour: TEAL, power: 18, reach: 15, kind: 'sign' }); shape.lamp({ at: [-0.3, 3, -Z + 0.6], colour: [1, 0.14, 0.38], power: 13, reach: 13, kind: 'sign' });
  // (and a warm one before the counter: whoever sits there has a face, and the sign only an edge of her)
  shape.lamp({ at: [0.7, 1.8, -Z + 3.6], colour: [1, 0.86, 0.88], power: 8, reach: 4.5, kind: 'room' });
  // lamps at the height of a knee, under black shades: the water is lit, and nothing above a belt
  for (const [x, z] of [[-6.6, -7], [6.6, -7], [-7.6, 0], [7.6, 0.4], [-6, 6.8], [6, 6.6], [0, -10.6], [-2.4, 11.6], [2.6, 17]] as const) knee(s, x, z);
  const all = left(); for (const { x, z, a } of all.tables) {
    shape.at([x, 0, z], a / RAD, () => { shape.box([-1, 0.7, -0.45], [1, 0.76, 0.45], P.wood, { bevel: 0.02 }); for (const q of [-0.85, 0.85]) shape.box([q - 0.04, 0, -0.35], [q + 0.04, 0.7, 0.35], P.iron); });
    s.solids.push({ x, y: 0.4, z, hx: 1, hy: 0.4, hz: 0.45, rot: turn('y', a), tone: 'wall' });
  }
  for (let k = 0; k < 12; k++) if (k % 6) { const deg = k * 30, [x, z] = round(deg, 14); shape.at([x, TOP, z], deg + 180, () => goods(s, k)); }
  return all;
}
/** what is a thing and no box: stools, the painted sign, her poster */
export const loose = async ({ tables, loads }: Left): Promise<THREE.Object3D[]> => [
  ...await things(loads),
  ...await stock((put) => { for (const [x, z] of [[-2.3, 2.45], [-1.5, 2.6], [1.9, 2.4], [2.7, 2.7]] as const) put('red-stool', [x, 0, z - Z], x * 40); for (const { x, z, a } of tables) for (const q of [-0.6, 0, 0.6]) put('red-stool', [x + Math.cos(a) * q, 1.2, z - Math.sin(a) * q], a * 57 + q * 50, undefined, true); }),
  ...await prints([{ name: 'm4-noodles', at: [-1.4, 3, -Z + 0.115], turn: 0, wide: 1.6, high: 1.6, glow: { by: 4, mask: 'm4-noodles-tubes' }, pale: 0.3 }, { name: 'm4-rain', at: [2.2, 1.6, -Z + 0.13], turn: 0, wide: 0.54, high: 0.81 }]),
];

/** what the last traders left on a counter: baskets one in the other, a hamper or a crate, ropes. On its outer half */
function laid(k: number): Load[] {
  const r = (i: number): number => hash2(k, i), out: Load[] = [], deg = k * 30, a = (deg + 180) * RAD, [mx, mz] = round(deg, 14), side = k % 2 ? 1 : -1;
  // (x along the counter, z towards the water's middle, as in `goods`)
  const put = (name: Load['name'], x: number, y: number, z: number, turned: number): void => { out.push({ name, at: [mx + x * Math.cos(a) + z * Math.sin(a), TOP + 0.03 + y, mz - x * Math.sin(a) + z * Math.cos(a)], turn: deg + 180 + turned }); };
  const x = side * 1.45; for (let i = 0; i < 1 + Math.floor(r(1) * 3); i++) put('fish-basket', x, i * 0.13, -1.05, r(i + 2) * 24 - 12);
  put(k % 3 ? 'hamper' : 'citrus-crate', x - side * 0.8, 0, -1.15, r(6) * 50 - 25); if (r(7) < 0.6) put('rope-coils', side * 0.1, 0, -0.45, r(8) * 360); if (r(9) < 0.5) put('rice-tub', x + side * 0.55, 0, -0.4, 0);
  if (r(10) < 0.6) put('fish-slab', -side * 0.7, 0, 0.7, r(11) * 30 - 15); for (let i = 0; i < Math.floor(r(12) * 4); i++) put('eel-trap', side * 2.1, 0.29 * i, -1.2 + i * 0.04, 90 + r(i + 13) * 16 - 8);
  return out;
}
/** two more boats, tied up where the stairs are high over the water */
const BOATS = [{ deg: 100, name: 'goods-boat' }, { deg: 262, name: 'noodle-boat' }] as const;
/** the boat between two pillars with its pole, and what stands in the water by the counters and the stalls along the wall */
function afloat(): Load[] {
  const out: Load[] = [], stand = (name: Load['name'], deg: number, r: number, y: number, turned: number): void => { const [x, z] = round(deg, r); out.push({ name, at: [x, y, z], turn: turned }); };
  stand('market-boat', 30, 24.2, -0.1, 120); stand('boat-pole', 29, 24.4, 0.36, 34); stand('eel-trap', 33, 24.1, -0.02, 118); stand('buckets', 27, 24.3, -0.02, 40);
  for (const { deg, name } of BOATS) { stand(name, deg, 24.2, -0.1, deg + 90); stand('boat-pole', deg - 1, 24.4, 0.36, deg + 4); stand('buckets', deg + 3, 24.3, -0.02, deg); }
  for (const [i, deg] of [46, 98, 131, 164, 205, 254, 287, 312].entries()) { stand('buckets', deg, 17, 0, i * 70); if (i % 2) stand('eel-trap', deg + 2.4, 16.8, 0, deg + 80); }
  stand('diving-gear', 60.5, 20.2, 0.76, 151); stand('diving-gear', 240.8, 20.2, 0.76, 330); stand('lifebuoy', 45, 17.02, 1.5, 225);
  return out;
}
async function things(loads: readonly Load[]): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try {
    const [west, own] = await Promise.all([openWestMarket(), openDrownedMarket()]), a = new Green(), b = new Green();
    for (const { name, at, turn: deg } of loads) if (name in DROWNED_MARKET) b.at([...at], deg, () => own.put(b, name as DrownedMarketName, { dirt: 0.7 })); else a.at([...at], deg, () => west.put(a, name as WestMarketName, { dirt: 0.8 }));
    return [west.mesh(a), own.mesh(b)];
  } catch (e) { console.warn('the counters stand empty:', e); return []; }
}
/** a lamp at the height of a knee, under a black shade */
export function knee(s: Set4, x: number, z: number, power = 7): void {
  const { shape } = s; shape.tube([[x, 0, z], [x, 0.82, z]], 0.022, P.iron); shape.box([x - 0.24, 0.72, z - 0.24], [x + 0.24, 0.76, z + 0.24], P.black, { bevel: 0.012 });
  shape.box([x - 0.07, 0.6, z - 0.07], [x + 0.07, 0.71, z + 0.07], BULB, { bevel: 0.03 }); shape.lamp({ at: [x, 0.52, z], colour: WARM, power, reach: 6.5, kind: 'lamp' });
}
/** On one counter's top, +z towards the water's middle: a tank of eels, baskets, crates, bowls. All behind its middle line; before it only what is low */
function goods({ shape }: Set4, seed: number): void {
  const r = (k: number): number => hash2(seed, k), W = DEEP / 2, L = LONG / 2, side = seed % 2 ? -1 : 1;
  if (seed % 3 !== 1) {
    // a long tank, lit from within: the only thing up here that shines
    const x0 = side < 0 ? -L + 0.5 : 0.4, x1 = x0 + 1.7, z0 = -W + 0.5, z1 = z0 + 0.75; shape.box([x0, 0.16, z0], [x1, 0.66, z1], GLASS);
    for (const x of [x0, x1]) for (const z of [z0, z1]) shape.box([x - 0.025, 0, z - 0.025], [x + 0.025, 0.76, z + 0.025], P.iron); shape.box([x0 - 0.03, 0.1, z0 - 0.03], [x1 + 0.03, 0.16, z1 + 0.03], P.iron);
    for (let k = 0; k < 6; k++) { const x = x0 + 0.2 + r(k) * 1.1, y = 0.24 + r(k + 9) * 0.32; shape.tube([[x, y, z1 + 0.004], [x + 0.12, y + 0.05, z1 + 0.006], [x + 0.26, y - 0.03, z1 + 0.006], [x + 0.4, y + 0.02, z1 + 0.004]], 0.02, EEL, 5); }
    shape.lamp({ at: [(x0 + x1) / 2, 0.5, z1 + 0.5], colour: TEAL, power: 4, reach: 5, kind: 'sign' });
  }
  // canvas over the pipe rail, torn at its foot
  if (r(31) < 0.7) for (let k = 0; k < 4; k++) { const x = (side < 0 ? 0.2 : -2.4) + k * 0.52; shape.box([x, 0.5 + r(k + 32) * 0.35, -W + 0.05], [x + 0.51, 1.27, -W + 0.075], P.cloth); }
  // bowls that nobody took along, on the inner half
  for (let k = 0; k < 5; k++) { const x = -2 + r(k + 40) * 4, z = 0.3 + r(k + 50) * 1.2; for (let q = 0; q < 1 + Math.floor(r(k + 60) * 4); q++) shape.box([x - 0.075, 0.03 + q * 0.035, z - 0.075], [x + 0.075, 0.06 + q * 0.035, z + 0.075], P.counter, { bevel: 0.02 }); }
}

/** Four signs that still burn, far back on the piers of the wall: by them one sees how big the hall is. Gold and cold white, for teal and pink
 *  are Madam Rain's, and none in the noodle bar's sector. They go out with the lamps */
function signs({ shape }: Set4): void {
  for (const [deg, text, size, colour, y] of [[146.25, '海鮮', 1.5, GOLD, 4.6], [202.5, '冰', 1.9, COLD, 5.4], [281.25, '酒', 1.6, GOLD, 5], [67.5, '冰', 1.5, COLD, 5.2]] as const) { const [x, z] = round(deg, 30.2); shape.at([x, y, z], deg + 180, () => { neonSign(shape, text, { size, colour, upright: true, power: 13, glow: colour === COLD ? 0.3 : 0.5, board: P.iron }); }); }
}
const CANVAS: readonly (readonly [number, number, number])[] = [[0.26, 0.28, 0.18], [0.42, 0.22, 0.13], [0.42, 0.36, 0.22], [0.2, 0.22, 0.24], [0.3, 0.2, 0.14]];
/** has this bay of the wall a stall? (free: where he comes in from the two stairs and through the three arches; every third is a shop's) */
const kept = (k: number): boolean => k % 3 !== 2 && ![0, 180, 61.9, -118.1, -129.4].some((a) => Math.abs(((k * 11.25 + 5.6 - a + 540) % 360) - 180) < 11);
/** what is sold on the stalls along the wall: fish and shellfish on ice, dried things on a bar, crates beside them, turn about */
function sold(): Load[] {
  const out: Load[] = []; let n = 0;
  for (let k = 0; k < 32; k++) {
    if (!kept(k)) continue; const deg = k * 11.25 + 5.6, a = (deg + 180) * RAD, [mx, mz] = round(deg, 29.6), put = (name: Load['name'], x: number, y: number, z: number, turned = 0): void => { out.push({ name, at: [mx + x * Math.cos(a) + z * Math.sin(a), y, mz - x * Math.sin(a) + z * Math.cos(a)], turn: deg + 180 + turned }); };
    const kinds = (['ice-fish', 'dried-stall', 'ice-shells', 'ice-fish', 'ice-shells'] as const), first = kinds[n % 5]!, side = n % 2 ? 1 : -1; put(first, side * -0.8, 0.91, 0.2);
    if (n % 3 === 0) put(first === 'ice-fish' ? 'ice-shells' : 'ice-fish', side * 0.82, 0.91, 0.2); else { put('fish-crate', side * 0.6, 0.91, 0.1, 6); put('fish-crate', side * 1.2, 0.91, 0.15, -9); if (n % 2) put('fish-crate', side * 0.9, 1.22, 0.1, 14); }
    n++;
  }
  for (const deg of [22, 38, 94, 106, 256, 268]) { const [x, z] = round(deg, 25.4); out.push({ name: 'mooring-post', at: [x, 0, z], turn: deg * 3 }); }
  return out;
}
/** In the dark along the wall: more of the same blocks, smaller, each with a low lamp before it and an awning over it;
 *  and flat boats, tied up between the pillars. `open`: the market is held, and a paper lantern burns under every awning. In mission 4 it is not */
export function market(s: Set4, open = false): void {
  const { shape } = s; signs(s); hanging(s, open);
  if (open) shape.at([-1.4, 2.1, -Z - 0.01], 180, () => {
    for (let k = 0; k < 4; k++) shape.box([-0.9 + k * 0.45, 0, 0], [-0.47 + k * 0.45, 1.8, 0.05], { ...P.planks, tint: [0.62, 0.42, 0.28] }, { bevel: 0.015 });
    shape.at([0, 0.95, 0.07], 0, () => neonSign(shape, '麵', { size: 1.1, colour: GOLD, upright: true, power: 9, glow: 0.5, board: P.black }));
  });
  for (let k = 0; k < 32; k++) {
    // (free: where he comes in from the two stairs and through the three arches)
    const deg = k * 11.25 + 5.6; if (!kept(k)) continue;
    const [x, z] = round(deg, 29.6), [a, b] = round(deg + 3, 27); stall(s, x, 0.45, z, 3.4, 0.9, 1.5, deg + 180);
    shape.at([x, 0.45, z], deg + 180, () => shape.box([-1.7, -0.45, -0.75], [1.7, 0.45, 0.75], P.counter, { bevel: 0.03 })); s.solids.push({ x, y: 0.45, z, hx: 1.75, hy: 0.45, hz: 0.8, rot: turn('y', deg * RAD), tone: 'wall' });
    knee(s, a, b, open ? 9 : 11);
    shape.at([x, 0, z], deg + 180, () => {
      const tint = CANVAS[k % CANVAS.length]!; shape.at([0, 2.75, -0.7], 0, () => awning(shape, { wide: 3.5, out: 1.9, drop: 0.45, tin: k % 4 === 0, tint: k % 4 ? tint : undefined })); for (const u of [-1.7, 1.7]) shape.tube([[u, 0, 1.1], [u, 2.3, 1.1]], 0.03, P.iron, 5);
      shape.box([-1.75, 0.9, -0.82], [1.75, 2.75, -0.78], { ...P.cloth, tint: [tint[0] * 0.6, tint[1] * 0.6, tint[2] * 0.6] });
      if (open) { const u = k % 2 ? 0.8 : -0.8; shape.at([u, 1.86, 0.3], 0, () => lantern(shape, { size: 0.3 })); shape.lamp({ at: [u, 1.8, 0.7], colour: WARM, power: 9, reach: 9, kind: 'lamp' }); }
    });
  }
  for (const { deg } of BOATS) { const [u, v] = round(deg, 24.2); if (open) shape.at([u, 0, v], deg + 90, () => boat(s)); s.solids.push({ x: u, y: 0.24, z: v, hx: 0.76, hy: 0.24, hz: 2.6, rot: turn('y', (deg + 90) * RAD), tone: 'wall' }); }
  const [x, z] = round(30, 24.2); shape.at([x, 0, z], 120, () => boat(s)); s.solids.push({ x, y: 0.24, z, hx: 0.76, hy: 0.24, hz: 2.6, rot: turn('y', 120 * RAD), tone: 'wall' });
  const [a, b] = round(45, 19.6), [c, d] = round(35.5, 24); shape.tube([[a, 1.1, b], [(a + c) / 2, 0.5, (b + d) / 2], [c, 0.46, d]], 0.014, P.cloth, 5);
}
/** the twelve pillars (2.6 m square, 18.4 m out): the line where the water once stood, pipes up one side, a box with a dead gauge */
export function pillars({ shape }: Set4): void {
  for (let k = 0; k < 12; k++) {
    const deg = k * 30 + 15, [x, z] = round(deg, 18.4), r = (i: number): number => hash2(k + 70, i), high = 0.75 + r(1) * 0.3; shape.at([x, 0, z], deg, () => {
      shape.box([-1.33, 0, -1.33], [1.33, high, 1.33], MOSS, { skip: 'yY' }); shape.box([-1.345, high - 0.03, -1.345], [1.345, high + 0.02, 1.345], { ...P.black, tint: [0.12, 0.12, 0.1] });
      for (let i = 0; i < 2 + Math.floor(r(2) * 3); i++) { const u = -0.9 + i * 0.24; shape.tube([[u, 0, -1.4], [u, 11 + r(i + 3) * 4, -1.4]], 0.05 + r(i + 8) * 0.03, P.iron); for (const y of [2.6, 5.2, 7.8]) shape.box([u - 0.1, y, -1.46], [u + 0.1, y + 0.06, -1.3], P.black); }
      if (r(12) < 0.5) shape.box([0.35, 1.5, -1.52], [0.85, 2.15, -1.3], P.iron, { bevel: 0.02 });
    });
  }
}
/** the lamp at the boat's stern: it lies 5 m along z (the boat itself is a thing of the set) */
function boat({ shape }: Set4): void { shape.tube([[-0.5, 0.3, -2.1], [-0.5, 1.25, -2.2]], 0.018, P.iron); shape.box([-0.58, 1.02, -2.28], [-0.42, 1.24, -2.12], BULB, { bevel: 0.03 }); shape.lamp({ at: [-0.5, 0.96, -2.2], colour: WARM, power: 9, reach: 6, kind: 'lamp' }); }

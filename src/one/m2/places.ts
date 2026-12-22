// The places of the second mission that stand still: the wall Yun climbs with him, the station with its footbridge, and car nine inside.
// All are built here from boxes in the city's own surfaces: `solid` is what one stands on and hits, `shape` what is seen, and both come from one list.
import { layLuggage, LUGGAGE } from '../../look/catalogue/luggage';
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark, PlaceParts } from '../../../pages/one/types';
import type { Solid } from '../../core/place';
import { block, steps } from '../../kit/grey';
import { rooms } from '../../kit/rooms/climb';
import { type Paint, Shape, type V3 } from '../../look/parts/shape';
import { lampPost } from '../../look/kit/wreck';
import { dice as rolls } from '../../look/stand/street';
import { turned } from '../../look/things/make';
import { basket, carton, handcart, stack } from '../../look/things/market';
import { CAR, CARS, PITCH } from '../../rides/train';
import { TrainView } from '../../rides/train-view';
import { type Sign, signs } from './prints';
import { valley } from './valley';

const mark = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y: y + 0.05, z }, facing });
const lo = (b: Solid): V3 => [b.x - b.hx, b.y - b.hy, b.z - b.hz], hi = (b: Solid): V3 => [b.x + b.hx, b.y + b.hy, b.z + b.hz];
const lights = (all: readonly Solid[]): PlaceParts['solids'] => all.map(({ x, y, z, hx, hy, hz }) => ({ x, y, z, hx, hy, hz }));
/** the same number for the same place, 0 to 1 */
const dice = (a: number, b: number): number => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
const CONCRETE: Paint = { scan: 'concrete-stained', tint: [1.05, 1.02, 0.98], grime: 0.8, wet: 0.3 }, IRON: Paint = { scan: 'metal-flaking', grime: 0.8, wet: 0.2 }, WARM: V3 = [1, 0.74, 0.44];

/** an enamel lamp on an iron arm, on a wall that faces +z */
function wallLamp(s: Shape, x: number, y: number, z: number): void {
  const at: V3 = [x, y, z + 0.62], SHADE: Paint = { scan: 'plain', tint: [0.035, 0.11, 0.075], wet: 0.8, grime: 0.8 }; s.box([x - 0.06, y - 0.02, z], [x + 0.06, y + 0.24, z + 0.03], IRON);
  s.tube([[x, y + 0.1, z + 0.02], [x, y + 0.32, z + 0.2], [x, y + 0.36, z + 0.45], [x, y + 0.24, z + 0.62]], 0.016, IRON, 7, true);
  turned(s, at, [[0.2, 0], [0.21, 0.008], [0.17, 0.06], [0.06, 0.14], [0.04, 0.22], [0, 0.24]], SHADE, 16); turned(s, at, [[0, 0.13], [0.06, 0.12], [0.165, 0.05], [0.198, 0.004]], { scan: 'plain', tint: [0.95, 0.72, 0.46], glow: 0.012 }, 16);
  turned(s, [x, y - 0.03, z + 0.62], [[0, 0], [0.03, 0.008], [0.045, 0.04], [0.035, 0.08], [0.018, 0.12]], { scan: 'plain', tint: [1, 0.72, 0.4], glow: 0.6 }, 10); s.lamp({ at: [x, y - 0.18, z + 0.66], colour: WARM, power: 13, reach: 11, kind: 'lamp' });
}

// ---------------------------------------------------------------- the wall
/** The kit's own climbing room (kit/rooms/climb.ts), to the centimetre, as a house wall before dawn */
export const wall: BuildPlace = () => {
  const { geo, catches } = rooms[0].built(), s = new Shape(), PLASTER: Paint[] = [CONCRETE, { scan: 'plaster-teal', grime: 0.8, wet: 0.25 }, { scan: 'plaster-pink', grime: 0.85, wet: 0.25 }];
  geo.solids.forEach((b, i) => { const wide = b.hx > 10; s.box(lo(b), hi(b), wide ? (b.hy > 2 ? PLASTER[i % 3] : { scan: 'concrete-plain', grime: 0.7, wet: 0.4 }) : IRON); });
  // windows, four storeys to a wall, and a few of them lit so early: never where the holds are
  const holds = catches!.holds!, faces = [[0, 20, 0], [20, 31, -3], [31, 40, -6], [40, 46, -9]] as const;
  for (const [y0, y1, z] of faces) for (let y = y0 + 1; y + 1.5 < y1; y += 3.1) for (let x = -13; x < 13; x += 2.6) {
    if (holds.some((h) => Math.abs(h.x - x - 0.65) < h.half + 1 && y < h.y1 && y + 1.5 > h.y0 && Math.abs(h.z - z) < 1)) continue;
    const d = dice(x + 40, y), on = d > 0.72; s.box([x - 0.1, y - 0.1, z], [x + 1.4, y, z + 0.14], IRON); s.pane({ at: [x, y, z + 0.02], wide: 1.3, tall: 1.4, room: Math.floor(d * 97) % 8, lit: on ? 0.9 : 0.02 });
    if (on && d > 0.86) s.lamp({ at: [x + 0.65, y + 0.8, z + 0.6], colour: WARM, power: 5, reach: 7, kind: 'room' });
  }
  // what one climbs by: pipes with their brackets, and rungs over them
  for (const h of holds) for (const k of [-0.7, 0.1, 0.8]) {
    const x = h.x + k * h.half; s.tube([[x, h.y0, h.z + 0.09], [x, h.y1, h.z + 0.09]], 0.055, IRON, 8, true);
    for (let y = h.y0 + 0.5; y < h.y1; y += 0.9) s.box([x - 0.32, y, h.z + 0.02], [x + 0.32, y + 0.05, h.z + 0.15], IRON);
  }
  for (const [x, y, z] of [[-5, 4, 0], [5.5, 10, 0], [-3, 22.6, -3], [3.4, 33.2, -6], [-2.4, 42.4, -9]] as const) wallLamp(s, x, y, z);
  s.at([3.6, 0, 1.4], 0, () => lampPost(s, { seed: 4, lit: true }));
  // his hook's iron
  s.box([1.9, 31.1, -3], [2.1, 31.3, -2.7], { scan: 'metal-flaking', tint: [1.6, 1.1, 0.5] });
  return {
    look: { shapes: { wall: s, valley: valley() } }, ground: { solids: geo.solids, anchors: geo.anchors, catches }, solids: lights(geo.solids.slice(0, 7)), lamps: s.lamps, lights: { clock: 5.7, view: 'dawn' },
    marks: { foot: mark(0, 0, 3, Math.PI), first: mark(1.4, 20, -1.2, Math.PI), second: mark(0, 31, -4.4, Math.PI), ledge: mark(-1, 40, -7.4, Math.PI), top: mark(0, 46, -11, Math.PI) },
    box: { min: { x: -3, y: 39.5, z: -8.8 }, max: { x: 3, y: 42, z: -6.2 } },
  };
};

// ---------------------------------------------------------------- the station
/** m from the platform's edge to the middle of the track; the track's floor; the footbridge's floor; and where the train goes by */
export const TRACK = -1.95, DEEP = -1.1, BRIDGE = 4.4;
/** the floor of a car on it, and so its roof */
export const FLOOR = DEEP + 0.14 + CAR.rails, ROOF = FLOOR + CAR.roof;
/** every so often (s) the 6:10 comes, at this pace (m/s): it is under the bridge for eight seconds */
export const TRAIN = { every: 13, pace: 21, /** where its first car is at 0 (m) */ from: -60 };
const HALF = (CARS * PITCH) / 2;
/** how far the train is, by its time (s): the middle of the first car, and of the last */
export const trainAt = (t: number): { first: number; last: number } => { const first = TRAIN.from + (t % TRAIN.every) * TRAIN.pace; return { first, last: first - (CARS - 1) * PITCH }; };
/** is there a roof under the gap in the rail (x) now, and for `left` seconds more? */
export const roofUnder = (t: number, x: number, left = 0): boolean => { const { first, last } = trainAt(t); return first + CAR.hz > x && last - CAR.hz + left * TRAIN.pace < x; };
export const clock = { t: 0 };

/** Shing's face on every post and along the back wall; the station's own boards */
const SIGNS: readonly Sign[] = [
  ...[-9, -3, 3, 9].flatMap((x): Sign[] => [{ name: 'poster', at: [x, 1.9, 7.38], turn: 180, size: [0.78, 1.17] }, { name: 'poster', at: [x + 0.42, 1.9, 7.8], turn: 90, size: [0.78, 1.17] }, { name: 'poster', at: [x - 0.42, 1.9, 7.8], turn: -90, size: [0.78, 1.17] }]),
  ...[-11, -8, -3, 2, 4, 9.5].map((x): Sign => ({ name: 'poster', at: [x, 2, 11.98], turn: 180, size: [0.8, 1.2] })), { name: 'poster', at: [12.98, 1.9, 4.4], turn: -90, size: [0.8, 1.2] },
  { name: 'station', at: [-1, 3.2, 11.97], turn: 180, size: [2, 0.5] }, { name: 'station', at: [12.97, 3.2, 6], turn: -90, size: [2, 0.5] }, { name: 'departures', at: [2, 3.4, 7.36], turn: 180, size: [1.5, 1] }, { name: 'platform', at: [9, 3.1, 7.37], turn: 180, size: [0.5, 0.5] }, { name: 'soup', at: [6.2, 2.4, 11.97], turn: 180, size: [0.6, 0.4] },
  ...[-9, 9].map((x): Sign => ({ name: 'line', at: [x, 1.7, 1.18], turn: 180, size: [0.6, 0.3] })), ...[-9, 9].map((x): Sign => ({ name: 'line', at: [x, 1.7, 2.02], turn: 0, size: [0.6, 0.3] })),
];
export const station: BuildPlace = async () => {
  const LACQUER: Paint = { scan: 'plaster-pink', tint: [0.95, 0.4, 0.34], grime: 0.7 }, POST: Paint = { scan: 'wood-dark', tint: [1.5, 0.5, 0.4], grime: 0.6 }, PAVE: Paint = { scan: 'paving-granite', grime: 0.6, wet: 0.35 }, STONE: Paint = { scan: 'rock-dark', grime: 0.8, wet: 0.5 }, HIGH = 7.2;
  const flights = steps(-3.18, 0, 2.6, 'x', 24, BRIDGE / 24, 0.32, 0.95), floors: [Solid, Paint][] = [
    [block(-13, 13, -1.6, 0, 0, 12, 'floor'), PAVE], [block(-34, 34, DEEP - 1, DEEP, -4.4, 0, 'floor'), { scan: 'concrete-dark', grime: 1, wet: 0.5 }],
    [block(-13, 13, 0, HIGH, 12, 12.6), LACQUER], [block(-13.6, -13, 0, HIGH, 0, 12.6), LACQUER], [block(13, 13.6, 0, HIGH, 0, 12.6), LACQUER], [block(-13.6, 13.6, HIGH, HIGH + 0.4, -0.4, 12.6), { scan: 'wood-dark', grime: 0.8 }],
    [block(-34, 34, DEEP, 11, -5, -4.4), STONE], [block(-34, -13.6, DEEP, 11, 0, 0.6), STONE], [block(13.6, 34, DEEP, 11, 0, 0.6), STONE],
    // the bridge: a landing over the platform, and out across the track to the rock. Its rail has a gap on the side the train goes to
    [block(4.5, 7, BRIDGE - 0.2, BRIDGE, -4.4, 3.6, 'floor'), { scan: 'wood-planks', grime: 0.8, wet: 0.3 }], [block(4.5, 4.58, BRIDGE, BRIDGE + 1.05, -4.4, 1.6), IRON], [block(6.92, 7, BRIDGE, BRIDGE + 1.05, -0.8, 3.6), IRON], [block(6.92, 7, BRIDGE, BRIDGE + 1.05, -4.4, -3.1), IRON], [block(4.5, 7, BRIDGE, BRIDGE + 1.05, 3.52, 3.6), IRON],
    ...[-9, 9].map((x): [Solid, Paint] => [block(x - 0.4, x + 0.4, 0, HIGH, 1.2, 2), POST]), ...[-9, -3, 3, 9].map((x): [Solid, Paint] => [block(x - 0.4, x + 0.4, 0, HIGH, 7.4, 8.2), POST]),
    ...flights.map((b): [Solid, Paint] => [b, PAVE]),
  ];
  // the benches, and Mrs Fong's table
  const TABLE = { x: -9.4, z: 5 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.8, 0.6, 0.45], grime: 0.6 };
  floors.push([block(TABLE.x - 0.5, TABLE.x + 0.5, 0.68, 0.74, TABLE.z - 0.5, TABLE.z + 0.5), WOOD], ...[-6, 0, 6].map((x): [Solid, Paint] => [block(x - 1.1, x + 1.1, 0, 0.44, 11, 11.5), WOOD]));
  const s = new Shape(); for (const [b, paint] of floors) s.box(lo(b), hi(b), paint, b.hx < 0.6 && b.hy > 2 ? { bevel: 0.05 } : {});
  s.box([TABLE.x - 0.06, 0, TABLE.z - 0.06], [TABLE.x + 0.06, 0.68, TABLE.z + 0.06], WOOD); s.box([TABLE.x - 0.12, 0.74, TABLE.z - 0.1], [TABLE.x + 0.08, 0.92, TABLE.z + 0.08], { scan: 'plain', tint: [0.75, 0.78, 0.74], wet: 0.7 }, { bevel: 0.06 });
  // the platform's yellow edge, the rails, and lamps along both
  s.box([-13, 0, 0.02], [13, 0.012, 0.3], { scan: 'paving-slabs', tint: [1.7, 1.2, 0.3], grime: 0.7 }); for (const z of [TRACK - 0.72, TRACK + 0.72]) s.box([-34, DEEP, z - 0.04], [34, DEEP + 0.14, z + 0.04], { scan: 'plain', tint: [0.4, 0.38, 0.36], metal: 0.9, wet: 0.6 });
  for (const x of [-10.5, -5.5, -0.5, 5, 10.5]) for (const z of [4.4, 9.6]) { s.box([x - 0.5, 5.6, z - 0.09], [x + 0.5, 5.72, z + 0.09], { scan: 'plain', tint: [1, 0.86, 0.62], glow: 0.9 }); s.lamp({ at: [x, 5.4, z], colour: [1, 0.8, 0.55], power: 19, reach: 10, kind: 'lamp' }); }
  for (const x of [-28, -20, 20, 28]) { s.box([x - 0.1, 3, -4.4], [x + 0.1, 3.3, -4.25], { scan: 'plain', tint: [1, 0.7, 0.4], glow: 0.7 }); s.lamp({ at: [x, 3.1, -4], colour: WARM, power: 8, reach: 9, kind: 'lamp' }); }
  // people's packed bags
  [[2.4, 10.4], [-2, 9.8], [8.2, 10.6], [11.6, 5], [-6.8, 9.6], [11, 2.4]].forEach(([x, z], i) => s.at([x, 0, z], i * 67, () => { if (i % 3 === 0) stack(s, 'cartons', { seed: 60 + i }); else if (i % 3 === 1) handcart(s, { seed: 70 + i, load: 'sacks' }); else { carton(s, { seed: 80 + i }); s.at([0.7, 0, 0.1], 20, () => basket(s, { seed: 81 + i })); } }));
  const train = new TrainView(), m = CAR_AT.map(() => new THREE.Matrix4()), turn = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  const solids = floors.map(([b]) => b);
  return {
    things: [train.group, ...await signs(SIGNS)], look: { shapes: { station: s } }, ground: { solids }, solids: lights(solids.filter((b) => b.hy > 0.08 && b.hx > 0.3)), lamps: s.lamps, lights: { clock: 5.9 },
    // (its cars stand on their own rails' height: train.ts, CAR.rails)
    tick(dt) { clock.t += dt; }, draw() { const { first } = trainAt(clock.t); m.forEach((x, i) => { x.copy(turn).setPosition(first - i * PITCH, FLOOR, TRACK); }); train.group.visible = first < HALF * 2 + 60; train.draw(m); },
    marks: { start: mark(11.8, 0, 9.4, -Math.PI / 2), fong: mark(TABLE.x - 0.9, 0, TABLE.z, Math.PI / 2), tea: mark(TABLE.x + 1.4, 0, TABLE.z, -Math.PI / 2), soup: mark(5.4, 0, 6, Math.PI / 2), stair: mark(-4, 0, 2.6, Math.PI / 2), fei: mark(5.1, BRIDGE, -3.7, 0), bridge: mark(5.7, BRIDGE, 0.2, Math.PI), gap: mark(6.4, BRIDGE, TRACK, Math.PI / 2) },
    box: { min: { x: -12, y: -0.5, z: 0.4 }, max: { x: 12, y: 1.5, z: 11.6 } },
  };
};
const CAR_AT = Array.from({ length: CARS }, (_, i) => i);
/** the gap in the footbridge's rail (x) */
export const GAP = 7;

// ---------------------------------------------------------------- car nine
export const NINE_IN = { hx: 1.62, hz: 8.9, high: 2.55, /** where the brown bag's rack is */ rack: { x: -1.2, z: 6.2 } };
/** the bag on its rack is open, and what was in it lies before it */
export const opened = { on: false };
type Lays = Parameters<typeof layLuggage>[0][number];
/** What people left behind, side by side on one board from za to zb: flat ones two high where there is room, and a gap here and there */
const packed = (r: () => number, x: number, turn: number, za: number, zb: number, y: number, to: number): Lays[] => {
  const out: Lays[] = [], names = Object.keys(LUGGAGE) as (keyof typeof LUGGAGE)[], lie = (name: Lays['name'], at: readonly [number, number, number]): void => { const { paints } = LUGGAGE[name], own = r() < 0.55 || !paints.length; out.push({ name, at: [...at], turn: turn + (r() - 0.5) * 9, paint: own ? 'own' : paints[Math.floor(r() * paints.length)], dirt: 0.35 + r() * 0.5 } as Lays); };
  for (let z = za + r() * 0.06, last = ''; ;) {
    const fits = names.filter((n) => n !== last && z + LUGGAGE[n].size[0] <= zb + 0.02 && LUGGAGE[n].size[1] <= to - y); if (!fits.length) return out;
    // (cases oftener than the rest: it is the luggage van)
    const flat = fits.filter((n) => LUGGAGE[n].sort === 'lies'), from = flat.length && r() < 0.4 ? flat : fits, name = from[Math.floor(r() * from.length)], { size, sort } = LUGGAGE[name], mid = z + size[0] / 2; last = name; lie(name, [x, y, mid]);
    if (sort === 'lies' && y + size[1] * 2 + 0.03 < to && r() < 0.75) { const up = names.filter((n) => LUGGAGE[n].sort === 'lies'); lie(up[Math.floor(r() * up.length)], [x, y + size[1], mid]); }
    z += size[0] + 0.02 + r() * 0.07;
  }
};
export const nine: BuildPlace = async () => {
  const { hx, hz, high, rack } = NINE_IN, GREEN: Paint = { scan: 'metal-green', grime: 0.7 }, BOARD: Paint = { scan: 'wood-planks', tint: [0.75, 0.6, 0.45], grime: 0.8 }, WOOD: Paint = { scan: 'wood-dark', grime: 0.7 };
  const wide = hx + 0.12, solids = [block(-wide, wide, -0.4, 0, -hz - 0.2, hz + 0.2, 'floor'), block(-wide, wide, high, high + 0.2, -hz - 0.2, hz + 0.2), block(-wide, -hx, 0, high, -hz, hz), block(hx, wide, 0, high, -hz, hz), block(-wide, wide, 0, high, -hz - 0.2, -hz), block(-wide, wide, 0, high, hz, hz + 0.2)], shelves: Solid[] = [], labels: Sign[] = [];
  const s = new Shape(); s.box(lo(solids[0]), hi(solids[0]), BOARD); s.box(lo(solids[1]), hi(solids[1]), { scan: 'metal-sheet', tint: [0.8, 0.75, 0.62], grime: 0.8 });
  // the sides: boards to the waist, windows with posts between them, and a row of shelves on each
  for (const k of [-1, 1]) {
    const a = k * hx, b = k * wide, side = (y0: number, y1: number, z0: number, z1: number): void => s.box([Math.min(a, b), y0, z0], [Math.max(a, b), y1, z1], GREEN); side(0, 1.15, -hz, hz); side(2.05, high, -hz, hz);
    for (let z = -hz; z <= hz; z += hz / 6) side(1.15, 2.05, Math.max(-hz, z - 0.16), Math.min(hz, z + 0.16));
    s.box([Math.min(a, b), 0, k > 0 ? hz : -hz - 0.2], [Math.max(a, b), high, k > 0 ? hz + 0.2 : -hz], GREEN);
  }
  for (const z of [-hz - 0.1, hz + 0.1]) { s.box([-wide, 0, z - 0.1], [wide, high, z + 0.1], GREEN); s.box([-0.45, 0, z - 0.13], [0.45, 2, z + 0.13], WOOD); }
  // racks: on the left all the way, on the right with room before the ladder
  const bags: Lays[] = []; const rackAt = (x: number, z0: number, z1: number): void => { const d = 0.44, [x0, x1] = x < 0 ? [-hx, -hx + d] : [hx - d, hx]; shelves.push(block(x0, x1, 0, 1.95, z0, z1)); for (const y of [0.12, 0.85, 1.5]) s.box([x0, y, z0], [x1, y + 0.04, z1], WOOD); for (const z of [z0, (z0 + z1) / 2, z1]) s.box([x < 0 ? x1 - 0.05 : x0, 0, z - 0.03], [x < 0 ? x1 : x0 + 0.05, 1.95, z + 0.03], WOOD);
    // what people left behind, piled up on every board, and a label on its edge. The place of the bag is left free
    const mid = (z0 + z1) / 2, turn = x < 0 ? 90 : -90, front = x < 0 ? x1 + 0.006 : x0 - 0.006, puts = (za: number, zb: number, y: number, to: number): void => { if (zb - za > 0.3) bags.push(...packed(rolls(Math.round(za * 31 + y * 97 + x * 13) + 900), x < 0 ? -hx + 0.215 : hx - 0.215, turn, za, zb, y - 0.005, to)); };
    for (const [y, to] of [[0.165, 0.8], [0.895, 1.44], [1.545, Math.min(2.15, high - 0.08)]] as const) for (const [za, zb] of [[z0 + 0.05, mid - 0.04], [mid + 0.04, z1 - 0.05]] as const) {
      if (x < 0 && y > 0.8 && y < 1 && za < rack.z + 0.5 && zb > rack.z - 0.5) { puts(za, Math.min(zb, rack.z - 0.5), y, to); puts(Math.max(za, rack.z + 0.5), zb, y, to); } else puts(za, zb, y, to);
      labels.push({ name: 'label', at: [front, y - 0.02, (za + zb) / 2 + 0.2 * dice(za, y)], turn, size: [0.12, 0.06] });
    } };
  for (const z of [-7.9, -4.6, -1.3, 2, 5.3]) rackAt(-1, z, z + 2.9); for (const z of [-7.9, -4.6, -1.3, 2]) rackAt(1, z, z + 2.9);
  for (const x of [hx - 0.62, hx - 0.14]) s.tube([[x, 0, 7.6], [x, high, 7.6]], 0.03, IRON, 8); for (let y = 0.3; y < high; y += 0.32) s.tube([[hx - 0.62, y, 7.6], [hx - 0.14, y, 7.6]], 0.02, IRON, 6);
  for (const z of [-6.6, -2.2, 2.2, 6.6]) { s.box([-0.12, high - 0.1, z - 0.3], [0.12, high, z + 0.3], { scan: 'plain', tint: [1, 0.78, 0.5], glow: 0.9 }); s.lamp({ at: [0, high - 0.2, z], colour: [1, 0.76, 0.48], power: 9, reach: 7, kind: 'lamp' }); }
  // the bag
  const bag = new Shape(), BROWN: Paint = { scan: 'plain', tint: [0.26, 0.13, 0.06], wet: 0.35, grime: 0.6 }; bag.box([-0.16, 0, -0.24], [0.16, 0.27, 0.24], BROWN, { bevel: 0.03 });
  // (a bevelled box is open at its corners: one inside it closes them) two belts with buckles, a seam where it opens, and the handle
  bag.box([-0.149, 0.011, -0.229], [0.149, 0.259, 0.229], BROWN); const BELT: Paint = { scan: 'plain', tint: [0.09, 0.045, 0.025], wet: 0.4, grime: 0.5 }, BUCKLE: Paint = { scan: 'plain', tint: [0.62, 0.4, 0.14], metal: 1, wet: 0.6 };
  for (const z of [-0.13, 0.13]) { bag.box([-0.164, 0.004, z - 0.018], [0.164, 0.274, z + 0.018], BELT); bag.box([0.162, 0.15, z - 0.024], [0.17, 0.2, z + 0.024], BUCKLE); } bag.box([-0.162, 0.186, -0.242], [0.162, 0.192, 0.242], BELT);
  bag.tube([[0.16, 0.215, -0.07], [0.2, 0.225, -0.06], [0.21, 0.225, 0], [0.2, 0.225, 0.06], [0.16, 0.215, 0.07]], 0.011, BELT, 8, true);
  // what was in it: a good shirt folded in paper, slippers, scissors in a cloth, a kettle in a towel; and the envelope, with a coin on its front
  const things = new Shape(), PAPER: Paint = { scan: 'plain', tint: [0.62, 0.55, 0.42] }, CLOTH: Paint = { scan: 'plain', tint: [0.5, 0.56, 0.62] }, STEEL: Paint = { scan: 'plain', tint: [0.6, 0.6, 0.58], metal: 0.9, wet: 0.7 };
  things.box([-0.13, 0, -0.52], [0.13, 0.02, -0.26], PAPER); things.box([-0.11, 0.02, -0.5], [0.11, 0.06, -0.28], CLOTH, { bevel: 0.015 }); for (const z of [0.3, 0.42]) things.box([-0.1, 0, z], [0.14, 0.05, z + 0.09], { scan: 'plain', tint: [0.3, 0.06, 0.05] }, { bevel: 0.02 }); things.box([0.02, 0.27, -0.12], [0.14, 0.28, 0.1], PAPER); things.tube([[0.08, 0.281, 0], [0.08, 0.287, 0]], 0.014, { scan: 'plain', tint: [0.75, 0.55, 0.2], metal: 0.9, wet: 0.8 }, 14, true);
  things.tube([[0, 0.02, 0.62], [0, 0.14, 0.62]], 0.075, STEEL, 16, true); things.tube([[0, 0.15, 0.55], [0, 0.23, 0.62], [0, 0.15, 0.69]], 0.008, STEEL, 6); things.box([-0.06, 0.06, -0.42], [0.08, 0.075, -0.36], STEEL);
  // the tunnel's lamps, going by outside
  const by = new Shape(); by.box([-0.05, 0, -0.5], [0.05, 0.16, 0.5], { scan: 'plain', tint: [1, 0.66, 0.34], glow: 1 }); const rock = new Shape(); rock.box([-3.2, -1, -14], [-2.6, 4, 14], { scan: 'rock-dark', grime: 1 }); rock.box([2.6, -1, -14], [3.2, 4, 14], { scan: 'rock-dark', grime: 1 });
  const all = [...solids, ...shelves], lost = await signs([...labels, ...[-hz + 0.04, hz - 0.04].map((z): Sign => ({ name: 'lost', at: [0, 1.62, z], turn: z < 0 ? 0 : 180, size: [0.7, 0.46] }))]);
  return {
    things: [...lost, (await layLuggage(bags)).mesh],
    look: { shapes: { car: s, rock }, movers: [{ shape: bag, at: (_t: number, m: THREE.Matrix4) => { m.makeTranslation(-hx + 0.22, 0.89, rack.z); } }, { shape: things, at: (_t: number, m: THREE.Matrix4) => { m.makeTranslation(-hx + 0.22, opened.on ? 0.89 : -9, rack.z); } }, ...[-1, 1].map((k) => ({ shape: by, at: (t: number, m: THREE.Matrix4) => { m.makeTranslation(k * 2.5, 1.7, 13 - ((t * TRAIN.pace + k * 5) % 26)); } }))] },
    ground: { solids: all }, solids: lights(all), lamps: s.lamps, lights: { clock: 5.9 },
    marks: { start: mark(0.1, 0, -7.6, 0), first: mark(0, 0, -2.4, Math.PI), second: mark(0.2, 0, 0.6, Math.PI), third: mark(-0.3, 0, 2, Math.PI), runner: mark(0.3, 0, 3.2, Math.PI), king: mark(0, 0, 7.2, Math.PI), talk: mark(0, 0, 4.4, 0), bag: mark(-0.35, 0, rack.z - 0.9, 0), by: mark(0.75, 0, rack.z + 0.7, Math.PI * 0.9) },
    box: { min: { x: -hx, y: -0.3, z: -hz }, max: { x: hx, y: 1.4, z: hz } },
  };
};

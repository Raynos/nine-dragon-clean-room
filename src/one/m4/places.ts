// The four places of the fourth mission. The flooded hall is the drawn city's own (drum.ts). The three footbridges and the ward's square, the red
// door with the house behind it, and the store behind the stage are no cut of it yet: they are built here, for this page only.
//
// Metres, y up. In `roofs` he goes along +z, down from 30 m; in `hall` he comes in at +z; at `door` the street is at +z and the house at -z.
import type { BuildPlace, Mark, PlaceParts } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import type { Shape } from '../../look/parts/shape';
import { TAKEN, household, stock } from './stock';
import { sign } from '../m3/signs';
import { NAME, front } from '../m3/stair';
import { COLD, GOLD, TEAL, WARM, lantern, neonSign, rail, window as pane } from '../../look/parts/parts';
import { turn } from '../../core/physics';
import { streetLook } from '../../look/street/look';
import { wardRoofs } from '../../look/street/m4';
import { cityBehind } from '../../look/street/m4-city';
import { Set4 } from './build';
import { drum } from './drum';
import { P, type Paint, type RGB } from './paints';
import { LIFT, prints } from './prints';
import { roofLook } from './roof';
import { BACK, BRIDGES, DEEP, LANE, STREET as PLAN, WARD } from './ward';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const mark = (x: number, y: number, z: number, facing = 0): Mark => ({ at: V(x, y, z), facing });
const parts = (s: Set4, more: Omit<PlaceParts, 'ground' | 'solids' | 'lamps' | 'look'>): PlaceParts => ({ look: { shapes: { all: s.shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: s.shape.lamps, ...more });

// ---------------------------------------------------------------- the roof, three bridges, the ward
export const ROOF = 30, HALF = 14;
/** the covered stair into the hall */
export const STAIR = { z: 134, n: 14, rise: 0.17, run: 0.42, half: 2.6, top: 14 * 0.17, end: 134 + 14 * 0.42 } as const;
/** by day, the sun behind him and a little to one side, so that it falls down the length of the street as far as the hall's stair; and air one sees through */
const DAY = { clock: 14.5, bearing: 20, open: 0.5 } as const;
export const roofs: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(44), street = streetLook(PLAN, wardRoofs), far = HALF + 13;
  // the theatre, and its roof with the table
  s.box(-HALF, HALF, 0, ROOF - 0.4, -24, 0, P.plaster); s.floor(-HALF, HALF, ROOF, -24, 0, P.paving, 0.4);
  // the empty flat on the top landing, with a window for the lamp
  s.box(6, 13, ROOF, ROOF + 3, -9, -3, P.teal); s.box(5.6, 13.2, ROOF + 3, ROOF + 3.15, -9.4, -2.6, P.roof);
  shape.at([5.82, ROOF, -6], -90, () => pane(shape, { at: [0, 1], wide: 1.4, tall: 1.2, lit: 0.9, room: 3, sill: true }));
  shape.lamp({ at: [5.6, ROOF + 1.5, -6], colour: WARM, power: 5, reach: 5, kind: 'room' });
  // the street under it all, and the houses on both sides: the kit's (ward.ts), and he stands on them where it draws them
  s.box(-far, far, -0.6, 0, -0.5, 152, P.paving, { tone: 'floor', unseen: true }); s.light.push(...street.solids, { x: 0, y: -0.3, z: 75, hx: far, hy: 0.3, hz: 77 });
  for (const q of street.solids) if (q.hx > 1.4 && q.hy > 3 && q.hz > 4.9) { const top = q.y + q.hy; s.box(q.x - q.hz, q.x + q.hz, -0.6, top, q.z - q.hx, q.z + q.hx, P.cast, { unseen: true, clear: true }); }
  // (behind the houses stands the city, only to be seen: he stays on this side of it)
  for (const [half, z0, z1] of [[HALF + 0.1, -24, 0.3], [LANE + BACK, 0.3, WARD.from], [WARD.half + BACK, WARD.from, 152]] as const) for (const side of [-1, 1]) s.box(Math.min(side * half, side * (half + 1.5)), Math.max(side * half, side * (half + 1.5)), -0.6, 60, z0, z1, P.plaster, { unseen: true, clear: true });
  // the bridges: open in the middle, so that he can land on them and run off the other side
  for (const { y, z } of BRIDGES) {
    s.floor(-LANE, LANE, y, z - DEEP, z + DEEP, P.planks, 0.35); for (const x of [-2.9, 0, 2.9]) s.box(x - 0.2, x + 0.2, y - 0.8, y - 0.35, z - DEEP, z + DEEP, P.iron);
    for (const e of [-DEEP + 0.08, DEEP - 0.08]) for (const [a, b] of [[-LANE, -2.4], [2.4, LANE]]) { rail(shape, [[a, y, z + e], [b, y, z + e]]); s.box(a, b, y, y + 1.05, z + e - 0.05, z + e + 0.05, P.iron, { unseen: true, clear: true }); }
  }
  // the ward's end: the hall's front, and a covered stair in it
  const { half, end, top } = STAIR;
  for (const [a, b] of [[-far, -half], [half, far]]) s.box(a, b, -0.6, 15, STAIR.z + 1, 151, P.plaster);
  s.box(-half, half, 5.2, 15, STAIR.z + 1, 151, P.plaster); s.box(-half - 0.6, half + 0.6, 4.9, 5.05, STAIR.z - 1.2, STAIR.z + 1, P.roof, { tone: 'pass' });
  // (an old market's front: tall windows between its pillars, a ledge under them, a heavy cornice, and rain pipes. Its lower part has the sign and the letters)
  const BAYS = [-11.5, -6.6, -2.6, 0, 2.6, 6.6, 11.5]; shape.at([0, 0, STAIR.z + 1], 180, () => {
    const trim: Paint = { ...P.stone, tint: [1.15, 1.1, 1], wet: 0.1 };
    for (const x of [-14, -9, -4.15, 4.15, 9, 14]) shape.box([x - 0.32, 5.3, 0], [x + 0.32, 14.4, 0.24], P.plaster, { bevel: 0.02 });
    shape.box([-16, 6.75, 0], [16, 7, 0.3], trim, { bevel: 0.03 }); shape.box([-16, 14.3, 0], [16, 14.62, 0.42], trim, { bevel: 0.03 }); shape.box([-16, 14.62, 0], [16, 14.95, 0.62], trim, { bevel: 0.03 }); shape.box([-3.4, 14.9, -0.6], [3.4, 16.3, 0.1], P.plaster); shape.box([-3.6, 16.3, -0.65], [3.6, 16.55, 0.25], trim, { bevel: 0.03 });
    for (const x of BAYS) for (const y of [7.6, 11]) shape.box([x - 0.95, y + 2.34, 0], [x + 0.95, y + 2.6, 0.26], trim, { bevel: 0.02 });
    for (const x of [-3.6, 3.65]) { shape.tube([[x, 5.4, 0.14], [x, 14.3, 0.14]], 0.07, P.iron); for (const y of [6.3, 9.2, 12.4]) shape.box([x - 0.12, y, 0], [x + 0.12, y + 0.06, 0.24], P.iron); }
  });
  shape.at([0, 0, STAIR.z + 0.82], 180, () => { let n = 0; for (const x of BAYS) for (const y of [7.6, 11]) pane(shape, { at: [x - 0.75, y], wide: 1.5, tall: 2.3, lit: ++n % 5 === 2 ? 0.5 : 0, room: n % 8, panes: 3, sill: true }); });
  // (steps, ledge and walls go into one another: where they only met, the sun came through as a white line)
  // (a stone ledge on both sides of its foot, for bags: without it whoever came along the wall stood in a corner beside the steps)
  for (const side of [-1, 1]) s.box(Math.min(side * half, side * WARD.half), Math.max(side * half, side * WARD.half), -0.6, 0.9, STAIR.z, STAIR.z + 1.1, P.stone);
  s.stair(-half - 0.1, half + 0.1, 0, STAIR.z, 1, STAIR.n, STAIR.rise, STAIR.run, P.stone); s.floor(-half - 0.1, half + 0.1, top, end, 147, P.stone, 1); s.box(-half, half, top, 5.2, 146.6, 147, P.dark);
  shape.at([0, top, 146.58], 180, () => shape.box([-0.9, 0, 0], [0.9, 2.3, 0.04], P.black)); for (const z of [STAIR.z + 2, end + 2]) s.lamp([-half + 0.25, 4.3, z], WARM, 9, 8);
  // (where nobody can run out of it)
  s.box(-far, far, 0, 40, 151, 152, P.plaster, { unseen: true });
  // what the ward has carried out into its street: name, where, turn (degrees), half its floor and its height
  const wall = WARD.half, ward = [['camp-bed', 0.45 - wall, 108.5, 90, 0.4, 1, 0.4], ['camp-bed', 0.45 - wall, 111.2, 84, 0.4, 1, 0.4], ['cabinet', 0.45 - wall, 113.5, 90, 0.35, 0.75, 1], ['square-table', 0.65 - wall, 115.6, 5, 0.6, 0.6, 0.8], ['house-chest', 0.4 - wall, 117.5, 80, 0.35, 0.45, 0.6], ['bunk-bed', wall - 0.6, 108.2, 0, 0.55, 1.1, 1.9], ['cart', wall - 0.65, 110.7, -80, 0.6, 0.5, 0.9], ['wardrobe', wall - 0.35, 112.6, -90, 0.3, 0.6, 1.6], ['camp-bed', wall - 0.45, 114.8, 96, 0.4, 1, 0.4], ['water-tank', wall - 0.65, 117.6, 90, 0.6, 1.1, 1.5]] as const;
  for (const [, x, z, , hx, hz, h] of ward) s.box(x - hx, x + hx, 0, h, z - hz, z + hz, P.wood, { unseen: true, clear: true });
  const kept = [...await roofLook(s, street.look), ...await household((put) => { for (const [name, x, z, t] of ward) put(name, [x, 0, z], t); for (const [x, z, t] of [[0.45 - wall, 108.1, 90], [0.45 - wall, 111.5, 80], [wall - 0.45, 114.4, 90]] as const) put('quilt', [x, 0.42, z], t); for (const [x, z, t] of [[0.4 - wall, 114.7, 30], [0.5 - wall, 116.5, 100]] as const) put('wood-stool', [x, 0, z], t); })];
  const plain = parts(s, {
    things: [...street.things, ...cityBehind(DAY.clock, DAY.bearing), ...kept, ...await prints([{ name: 'm4-ward', at: [0, 5.9, STAIR.z + 0.96], turn: 180, wide: 2.7, high: 0.89 }, { name: 'm4-letters', at: [-3.7, 1.75, STAIR.z + 0.96], turn: 180, wide: 0.6, high: 0.9 }, { name: 'm4-letter', at: [-half + 0.03, 2.2, STAIR.z + 2.4], turn: 90, wide: 0.2, high: 0.3 }])],
    lights: DAY,
    marks: { table: mark(0, ROOF, -14.4), start: mark(0, ROOF, -10), lamp: mark(4.4, ROOF, -6, PI / 2), edge: mark(0, ROOF, -1), ward: mark(0, 0, 118), stair: mark(0, 0, STAIR.z - 3), in: mark(0, top, 145), ...Object.fromEntries(BRIDGES.map((b, i) => [`bridge ${i + 1}`, mark(0, b.y, b.z)])) },
    box: { min: V(-WARD.half, -1, 107), max: V(WARD.half, top + 1.5, 146.5) },
  });
  return { ...plain, look: { ...street.look, shapes: { ...street.look.shapes, all: s.shape } }, lamps: [...s.shape.lamps, ...street.lamps], lens: street.lens.map((b) => ({ ...b, tone: 'wall' as const })) };
};

// ---------------------------------------------------------------- the hall
/** half of the open floor, how far (m) from its middle a fight goes, and half of all the water */
export const HALL = { x: 11.2, z: 15, round: 10.6, water: 26, /** the noodle sign */ sign: V(-1.4, 3, -14.9) } as const;
export const hall: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, { z: Z, water: W } = HALL, landings = drum(s);
  s.floor(-W, W, 0, -W, W, P.tile, 0.6, { wet: true });
  // (round about, where the walls leave gaps: nobody gets out of the light)
  for (let k = 0; k < 24; k++) { const a = (k / 24) * PI * 2, r = 25; s.solids.push({ x: Math.sin(a) * r, y: 5, z: Math.cos(a) * r, hx: 3.4, hy: 6, hz: 0.3, rot: turn('y', a), tone: 'wall' }); }
  // the noodle bar that she sits on, in a gap of the duckboards, its sign on posts behind it, and stalls that nobody has used for years
  s.box(-3, 3, 0, 0.95, -Z + 0.9, -Z + 1.9, P.counter, { bevel: 0.03 }); for (const x of [-2.2, -0.6]) shape.tube([[x, 0, -Z + 0.05], [x, 3.9, -Z + 0.05]], 0.04, P.iron); shape.box([-2.3, 2.1, -Z], [-0.5, 3.9, -Z + 0.1], P.iron, { bevel: 0.02 });
  for (const [x, z] of [[-9.4, -6], [9.6, -5.4], [-9.8, 3.4], [9.4, 6.2]]) s.box(x - 0.9, x + 0.9, 0, 0.85, z - 0.5, z + 0.5, P.counter, { bevel: 0.02 });
  // (the sign is teal, and pink where it is broken, as in picture 11: the only colours in here, on the pillars and in the water)
  shape.lamp({ at: [-2.5, 2.9, -Z + 0.7], colour: TEAL, power: 18, reach: 15, kind: 'sign' }); shape.lamp({ at: [-0.3, 3, -Z + 0.6], colour: [1, 0.14, 0.38], power: 13, reach: 13, kind: 'sign' });
  // (and a warm one before the counter: whoever sits there has a face, and the sign only an edge of her)
  shape.lamp({ at: [-0.5, 1.75, -Z + 3.5], colour: [1, 0.66, 0.42], power: 7, reach: 4.5, kind: 'room' });
  // lamps at the height of a knee, under black shades: the water is lit, and nothing above a belt
  for (const [x, z] of [[-6.6, -7], [6.6, -7], [-7.6, 0], [7.6, 0.4], [-6, 6.8], [6, 6.6], [0, -10.6], [-2.4, 11.6], [2.6, 17]]) {
    shape.tube([[x, 0, z], [x, 0.82, z]], 0.022, P.iron); shape.box([x - 0.24, 0.72, z - 0.24], [x + 0.24, 0.76, z + 0.24], P.black, { bevel: 0.012 }); shape.box([x - 0.07, 0.6, z - 0.07], [x + 0.07, 0.71, z + 0.07], { scan: 'plain', tint: WARM, glow: 0.7 }, { bevel: 0.03 }); shape.lamp({ at: [x, 0.52, z], colour: WARM, power: 7, reach: 6.5, kind: 'lamp' });
  }
  // what one can guess at round about: tables with their stools on them, as they were left; a lamp at each landing of the two stairs; and the wall behind it all
  const tables: { x: number; z: number; a: number }[] = [];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * PI * 2 + 0.02, r = 20.2, x = Math.sin(a) * r, z = Math.cos(a) * r; if (Math.abs(x) < 4.5) continue;
    shape.at([x, 0, z], (a * 180) / PI, () => { shape.box([-1, 0.7, -0.45], [1, 0.76, 0.45], P.wood, { bevel: 0.02 }); for (const q of [-0.85, 0.85]) shape.box([q - 0.04, 0, -0.35], [q + 0.04, 0.7, 0.35], P.iron); });
    s.solids.push({ x, y: 0.4, z, hx: 1, hy: 0.4, hz: 0.45, rot: turn('y', a), tone: 'wall' }); tables.push({ x, z, a });
  }
  for (const [i, at] of landings.entries()) s.lamp([at[0], at[1] + 2.3, at[2]], i % 3 ? [1, 0.6, 0.3] : [0.6, 0.8, 1], 9, 9);
  // (and low light on the walls behind the ring, so that pillars, tables and stairs stand before something)
  for (let k = 0; k < 9; k++) { const a = (k / 9) * PI * 2 + 0.35; s.lamp([Math.sin(a) * 30, 2.4, Math.cos(a) * 30], k % 3 === 1 ? [0.2, 0.9, 0.82] : k % 3 === 2 ? [1, 0.2, 0.42] : [1, 0.55, 0.28], 13, 13); }
  for (let k = 0; k < 36; k++) { const a = (k / 36) * 360; shape.at([Math.sin((a * PI) / 180) * 47, 0, Math.cos((a * PI) / 180) * 47], a, () => shape.box([-4.3, -1, 0], [4.3, 56, 0.4], P.dark)); } shape.box([-47, 56, -47], [47, 56.4, 47], P.dark);
  // far above, on the ring street, lamps of people who have not looked down for a long time
  for (let k = 0; k < 10; k++) { const a = (k / 10) * PI * 2 + 0.2; s.lamp([Math.sin(a) * 27, 40.6, Math.cos(a) * 27], k % 3 ? WARM : COLD, 14, 12); } for (const [x, z] of [[1.6, 21.2], [-3.2, 20.4]]) s.lamp([x, 3.6, z], [0.72, 0.86, 1], 8, 9);
  const stools = await stock((put) => { for (const [x, z] of [[-2.3, 2.45], [-1.5, 2.6], [1.9, 2.4], [2.7, 2.7]]) put('red-stool', [x, 0, z - Z], x * 40); for (const { x, z, a } of tables) for (const q of [-0.6, 0, 0.6]) put('red-stool', [x + Math.cos(a) * q, 1.2, z - Math.sin(a) * q], a * 57 + q * 50, undefined, true); });
  return parts(s, { things: [...stools, ...await prints([{ name: 'm4-noodles', at: [-1.4, 3, -Z + 0.115], turn: 0, wide: 1.6, high: 1.6, glow: { by: 4, mask: 'm4-noodles-tubes' }, pale: 0.3 }, { name: 'm4-rain', at: [2.2, 1.6, -Z + 0.13], turn: 0, wide: 0.54, high: 0.81 }])], wet: 0.02, lights: { clock: 22 }, marks: { start: mark(0, 0, 18.6, PI), mid: mark(0, 0, 9.4, PI), counter: mark(0, 0, -Z + 3.4, PI), out: mark(0, 0, 19.4) }, box: { min: V(-14, -0.5, -Z - 1), max: V(14, 4.5, 22) } });
};

// ---------------------------------------------------------------- the red door
const STREET = -0.51, ROW = 1.15, FRONT = -14.2;
export const DOOR = { mat: V(0, 0, 0.75), /** where he stands beside it */ stands: V(-1.5, 0, 0.8), street: STREET, /** row F, and the seat of the old man */ seat: V(2, 0, FRONT + 5 * ROW + 0.1), rack: V(-4.2, 0, 0.5), grille: V(9.6, 0, -6.3) } as const;
/** an old theatre's seat, worn velvet in an iron side with a wooden arm; `up`: nobody sat in it last, and it has folded up by itself */
const arm = (s: Shape, x: number, z: number): void => { s.box([x - 0.022, 0, z - 0.06], [x + 0.022, 0.6, z + 0.12], P.iron, { skip: 'yY' }); s.box([x - 0.035, 0.6, z - 0.24], [x + 0.035, 0.64, z + 0.2], P.wood, { bevel: 0.012 }); };
function chair(s: Shape, x: number, z: number, up: boolean): void {
  arm(s, x - 0.33, z); for (const [u, d] of [[-0.18, 0], [0, 0.03], [0.18, 0]] as const) s.box([x + u - 0.095, 0.42, z + 0.17 + d], [x + u + 0.095, 0.92, z + 0.24 + d], P.seat, { bevel: 0.03 });
  s.box([x - 0.29, 0.36, z + 0.25], [x + 0.29, 0.98, z + 0.285], P.wood, { bevel: 0.01 }); if (up) s.box([x - 0.27, 0.4, z + 0.05], [x + 0.27, 0.8, z + 0.15], P.seat, { bevel: 0.035 }); else s.box([x - 0.27, 0.36, z - 0.26], [x + 0.27, 0.47, z + 0.17], P.seat, { bevel: 0.035 });
}
export const door: BuildPlace = async () => {
  const s = new Set4(), { shape } = s;
  s.wet.quad([-16, STREET, 16], [16, STREET, 16], [16, STREET, 3], [-16, STREET, 3], P.wetPaving); s.box(-16, 16, STREET - 0.5, STREET - 0.02, 0, 16, P.wetPaving, { tone: 'floor', wet: true }); s.box(-16, 16, STREET - 0.5, STREET, 0, 16, P.wetPaving, { tone: 'floor', wet: true, unseen: true, clear: true });
  s.floor(-9, 10.8, 0, 0, 2, P.stone, 0.6, { wet: true }); s.stair(-3, 3, 0, 2, 1, 3, STREET / 3, 0.35, P.stone, 0.05);
  // the front, the red door open into the house, and the brass sill
  // (the front is mission 3's own, an hour later: the new leaves they hung that night, open. What stops people, and the inside of its wall, are drawn here)
  const { wide, high } = front(shape, { leaves: 'new', open: true, wall: true }), HALF = wide / 2;
  for (const [a, b, y0] of [[-4.4, -HALF, 0], [HALF, 4.4, 0], [-HALF, HALF, high]] as const) { shape.box([a, y0, -0.4], [b, 7, -0.31], P.plaster); s.box(a, b, y0, 7, -0.4, 0, P.plaster, { unseen: true }); }
  s.box(-12, -4.4, 0, 9.5, -0.4, 0, P.plaster); s.box(4.4, 8.4, 0, 9.5, -0.4, 0, P.plaster); s.box(-12, -9, STREET - 0.5, 0, -0.4, 0, P.plaster); s.box(-16, -12, STREET, 19, -0.4, 3, P.plaster); s.box(10.8, 16, STREET, 8, -8, 3, P.teal);
  s.box(-1.1, 1.1, 0, 0.02, 0.24, 1.4, P.seat, { ghost: true });
  for (const x of [-7, 6]) shape.at([x, 3.2, 1.2], 0, () => lantern(shape, { size: 0.5, colour: GOLD }));
  // the coats and the umbrellas of the house
  const r = dice(88), { rack } = DOOR;
  s.box(rack.x - 1.5, rack.x + 1.5, 0, 1.6, rack.z - 0.2, rack.z + 0.2, P.wood, { unseen: true, clear: true });
  // the side passage, with the company's grille over the other stair
  s.floor(8.4, 10.8, 0, -8, 0, P.stone, 0.6); s.box(8.2, 8.4, 0, 7, -8, 0, P.dark); s.box(8.2, 11, 0, 4, -8.4, -8, P.dark); for (let x = 8.5; x < 10.8; x += 0.16) shape.tube([[x, 0, -7], [x, 2.6, -7]], 0.014, P.iron); s.box(8.4, 10.8, 0, 2.7, -7.06, -6.94, P.iron, { unseen: true, clear: true }); s.lamp([10.5, 2.6, -4], COLD, 9, 7);
  // (and one at its mouth: from the street it was a black hole)
  s.lamp([10.6, 3, -0.5], COLD, 11, 8); s.lamp([10.62, 2.9, 2.2], WARM, 7, 7);
  // the house: rows from A at the stage, one aisle, one bare stage with one lamp
  const X = 8; s.floor(-X, X, 0, -22, 0, P.planks, 0.5); s.box(-X - 0.3, -X, 0, 6, -22, -0.4, P.brick); s.box(X, X + 0.2, 0, 6, -22, -8, P.brick); s.box(-X, X, 0, 6, -22.4, -22, P.brick); s.box(-X, X, 6, 6.3, -22, -0.4, P.wood);
  s.box(-X, X, 0, 0.9, -22, -16.4, P.planks, { tone: 'floor' }); for (const x of [-7.4, 6.2]) s.box(x, x + 1.2, 0.9, 6, -17.4, -16.8, P.seat, { bevel: 0.08 });
  for (const [a, b] of [[-X, -1.15], [1.15, X]]) s.box(a, b, 0, 3.2, -3.1, -2.95, P.seat);
  for (let row = 0; row < 9; row++) for (const side of [-1, 1]) for (let k = 0; k < 9; k++) { const x = side * (1.05 + 0.66 * k), z = FRONT + row * ROW; chair(shape, x, z, r() < 0.7); if (k === 8) arm(shape, x + side * 0.33, z); }
  for (let row = 0; row < 9; row++) for (const side of [-1, 1]) { const z = FRONT + row * ROW; s.box(Math.min(side * 0.78, side * 6.6), Math.max(side * 0.78, side * 6.6), 0, 0.95, z + 0.18, z + 0.3, P.seat, { unseen: true, clear: true }); }
  s.lamp([-1.6, 2.7, -1.7], [1, 0.45, 0.25], 8, 6); s.lamp([0, 4.4, -18.6], WARM, 26, 14); s.lamp([-7.7, 2.6, -6], GOLD, 5, 6); s.lamp([7.7, 2.6, -9], GOLD, 5, 6);
  // across the street: the screen, and lit houses
  s.box(-17, 17, STREET, 19, 16, 17, P.plaster); s.box(-3.4, 3.4, 2.3, 6.3, 15.6, 16, P.black, { ghost: true }); shape.box([-3.2, 2.5, 15.55], [3.2, 6.1, 15.6], { scan: 'plain', tint: [0.1, 0.1, 0.11] }); shape.lamp({ at: [0, 4.2, 14.4], colour: [1, 0.42, 0.24], power: 20, reach: 14, kind: 'sign' });
  for (const [x, y] of [[-12, 0.6], [-7, 0.6], [7, 0.6], [12, 0.6], [-10, 4], [-6, 4], [6, 4], [10, 4], [-10, 7.4], [0, 7.4], [10, 7.4]]) shape.at([x, y, 15.82], 180, () => pane(shape, { at: [0, 0], wide: 1.5, tall: 1.4, lit: 0.7, room: Math.abs(x) % 8, sill: true })); shape.at([9.4, 2.4, 15.95], 180, () => neonSign(shape, '茶', { size: 1, colour: TEAL, edge: WARM, power: 10, glow: 0.8 }));
  for (const x of [-16.4, 16]) s.box(x, x + 0.4, STREET, 19, 0, 16, P.plaster);
  return parts(s, {
    things: await prints([{ name: LIFT, at: [0, 4.3, 15.53], turn: 180, wide: 6.4, high: 3.6, glow: { by: 0.9 } }, { name: 'm3-tonight', at: [2.45, 1.65, 0.02], turn: 0, wide: 0.6, high: 0.9 }, { name: 'm3-cloakroom', at: [rack.x, 2.2, 0.02], turn: 0, wide: 1.1, high: 0.4 }, { name: 'm4-coats', at: [rack.x + 0.9, 1.93, 0.02], turn: 0, wide: 0.4, high: 0.13 }]).then(async (all) => [...all, sign('theatre', NAME), ...await stock((put, apart) => {
      for (const x of [-0.765, 0.765]) put('coat-rail', [rack.x + x, 0, rack.z]); put('umbrella-stand', [rack.x - 1.85, 0, rack.z - 0.1], 30); put('umbrella-stand', [rack.x - 2.3, 0, rack.z - 0.05], 160);
      // (dark ones close together, and one of another brown: that is the one he takes)
      for (let i = 0; i < 17; i++) { const at = [rack.x - 1.38 + i * 0.17, 1.82, rack.z] as const, lie = 90 + 14 * (r() - 0.5); if (i === 13) apart(TAKEN, (one) => one('coat', at, 90, 'grey-brown')); else if (r() < 0.3) put('jacket', at, lie); else put('coat', at, lie, ['own', 'blue', 'own', 'brown'][i % 4]); }
    })]),
    wet: STREET, lights: { clock: 21 },
    marks: { start: mark(0.6, STREET, 7, PI), steps: mark(0, 0, 1.6, PI), mat: { at: { ...DOOR.mat }, facing: 0 }, /** he looks at the door, across the mat: the lens stands over the street, clear of the wall and the coats */ beside: { at: { ...DOOR.stands }, facing: 2.25 }, grille: mark(9.6, 0, -5.6, PI), aisle: mark(0, 0, -1.2, PI), seat: mark(0.35, 0, DOOR.seat.z, PI / 2) },
    box: { min: V(-9, STREET - 0.6, -15.5), max: V(10.8, 1.6, 15.5) },
  });
};

// ---------------------------------------------------------------- behind the stage
export const WALK = 4.4;
export const store: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, X = 6.4, A = -4, B = 18;
  s.floor(-X, X, 0, A, B, P.planks, 0.6); s.box(-X, X, 7.4, 7.7, A, B, P.wood); for (const [a, b, c, d] of [[-X - 0.4, -X, A, B], [X, X + 0.4, A, B], [-X, X, B, B + 0.4]]) s.box(a, b, 0, 7.4, c, d, P.brick);
  s.box(2.2, X, WALK - 0.2, WALK, A, -0.6, P.planks, { tone: 'floor' }); rail(shape, [[2.2, WALK, -0.65], [X, WALK, -0.65]]); s.box(-5.8, -5.6, 0, 2.2, 2.1, 2.3, P.wood);
  // the lit cloth of the stage: nobody goes through it
  s.box(-X, X, 0, 7.4, A - 0.4, A, P.dark, { unseen: true }); shape.box([-X, 0.1, A - 0.06], [X, 5.4, A], { scan: 'plain', tint: [0.75, 0.46, 0.2], glow: 0.22 }); shape.lamp({ at: [0, 2.6, A + 0.5], colour: [1, 0.62, 0.32], power: 30, reach: 13, kind: 'room' });
  // painted streets on their battens, up in the dark, and rolled ones along the walls
  const r = dice(7); for (const z of [1.2, 7.6, 9.4, 11.2, 13, 15]) { shape.box([-4.4, 7.05, z - 0.04], [4.2, 7.13, z + 0.04], P.wood); shape.box([-4.2, 4.7 + 0.8 * r(), z - 0.012], [4, 7.05, z + 0.012], { scan: 'plain', tint: [0.14 + 0.1 * r(), 0.12 + 0.08 * r(), 0.12 + 0.06 * r()] }); }
  for (const x of [-6.1, 6.1]) for (let z = 3; z < 16; z += 1.7) if (r() < 0.75) shape.tube([[x, 0.02, z], [x * 0.985, 4 + 2 * r(), z + 0.1]], 0.1, P.cloth, 9, true);
  for (let i = 0; i < 9; i++) { const x = -5 + 10 * r(), z = 1 + 15 * r(); shape.tube([[x, 7.3, z], [x, 4.6 + 2 * r(), z]], 0.012, P.cloth); }
  s.lamp([-6.1, 3, 6], WARM, 14, 10); s.lamp([6.1, 3.1, 10], COLD, 10, 10); for (const [x, z] of [[6.1, 3.2], [-6.1, 11.5], [6.1, 15.2]] as const) s.lamp([x, 2.6, z], WARM, 13, 9); s.lamp([0, 3.9, 7.6], [1, 0.72, 0.46], 11, 9); s.lamp([-1.6, 3.2, B - 0.2], COLD, 12, 9); shape.at([-1.6, 0, B - 0.02], 180, () => shape.box([-0.9, 0, 0], [0.9, 2.4, 0.04], P.black));
  // what the theatre keeps here, all of it against the walls: name, where, turn (degrees), and how much floor it takes
  const kept = [['costume-rail', -5.2, 4.6, 90, 0.6, 0.95], ['costume-chest', 5.7, 4.4, -90, 0.35, 0.45], ['make-up-mirror', 5.75, 7.4, -90, 0.35, 0.75], ['folding-screen', -5.7, 8.4, 75, 0.2, 0.6], ['drum', 5.6, 10.6, -70, 0.45, 0.45], ['shadow-screen', -5.6, 11.8, 90, 0.3, 1.05], ['rope-wheel', 5.75, 13, -90, 0.3, 0.5], ['spotlight', -5.4, 14.6, 130, 0.4, 0.4], ['crowns', 5.8, 14.6, -90, 0.2, 0.4], ['ropes', 4.6, 16.9, 10, 0.6, 0.4]] as const;
  for (const [, x, z, , hx, hz] of kept) s.box(x - hx, x + hx, 0, 1.2, z - hz, z + hz, P.wood, { unseen: true, clear: true });
  const things = await stock((put) => { for (const [name, x, z, turned] of kept) put(name, [x, 0, z], turned); put('red-robe', [-5.2, 0.72, 4.2], 0); put('blue-robe', [-5.2, 0.72, 4.75], 15); put('red-robe', [-5.2, 0.72, 5.2], -10); put('red-curtain', [-3.4, 0, B - 0.15], 180); put('erhus', [2.4, 0, B - 0.4], 180); put('pipa', [1.4, 0, B - 0.4], 170); });
  return parts(s, { things, lights: { clock: 21 }, marks: { start: mark(0, 0, 0), out: mark(-1.6, 0, B - 1.4) }, box: { min: V(-X, -1, A), max: V(X, WALK + 1.2, B) } });
};

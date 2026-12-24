// The night market of mission 1, complete: what is seen, what one stands on, what blocks light, and the marks of its beats (row L14g).
//
//   const m = market();                       // what pages/one/types.ts calls PlaceParts, and:
//   m.states.show('stall 4', 'broken');       // stall 1 to 11 in the order of HALL.stalls: whole, broken. The first three lie broken
//   m.states.show('roof west', 'down');       // and 'roof east': up, down. It falls in .42 s; with `true` behind it, and back up, at once
//   m.states.show('tank', 'broken');          // whole, broken
//   m.grille(true);                           // the steel grille comes down before the stair
//
// The walls and shops come from the street kit, by the list in hall.ts; stalls, awnings, lamp post and sign from the parts kit.
import { atOnce, between } from '../../core/breath';
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { stall } from '../things/market';
import { HALL } from '../../kit/wreck-hall';
import { Block, type Ask, type PartName } from '../kit/block';
import { LAMP_POST, signFaces } from '../kit/wreck';
import { hangSign, rail, wallWith } from '../parts/parts';
import { Shape, type Lamp, type Paint, type V3 } from '../parts/shape';
import { farTower } from '../stand/canyon';
import { dice, type RGB } from '../stand/street';
import { turned } from '../things/make';
import { build, dress } from '../street/dress';
import { PILLARS, PLAN, ROOM, STAIR, TABLE, WELL } from './hall';
import type { Print, PrintName } from './prints';
import { Kept, States, type Moving } from './states';

interface Box { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }
interface Point { x: number; y: number; z: number }
export interface MarketPlace {
  look: { shapes: Record<string, Shape>; green: Block['leaves']; cloth: Block['washing']; awnings: Kept; goods: Kept; movers: Moving[]; wet: Shape };
  ground: { solids: Solid[] }; solids: Box[]; lamps: Lamp[]; wet: number; bulb: V3; marks: Readonly<Record<string, { at: Point; facing: number }>>; lens: Solid[]; box: { min: Point; max: Point };
  /** the painted signs: `printed(prints, power)` of prints.ts makes them one mesh */ prints: Print[];
  states: States; /** down in a little over a second; `at once` for a retry */ grille(down: boolean, atOnce?: boolean): void; tick(dt: number): void;
}

const WARM: RGB = [1, .66, .34], COLD: RGB = [.75, .95, 1], RED: RGB = [1, .12, .07];
const STONE: Paint = { scan: 'paving-slabs', tint: [.58, .56, .55], wet: .82, grime: .6 }, RAW: Paint = { scan: 'concrete-stained', tint: [.95, .93, .9], wet: .6, grime: .9 }, DARK: Paint = { scan: 'concrete-dark', tint: [.95, .95, .95], wet: .6, grime: .9 }, IRON: Paint = { scan: 'metal-flaking', tint: [.8, .74, .7], wet: .8, grime: .9 }, PALE: Paint = { scan: 'tile-white', tint: [.95, 1, .95], wet: .5, grime: .8 }, TILE: Paint = { scan: 'tile-worn', tint: [1.2, 1.16, 1.05], wet: .7, grime: .9 };
/** the post with the key box: Mrs Fong's. It looks at the pillar he leans on */
export const POST = { x: 8.6, z: 5.3, turn: -90 } as const;
const GRILLE = { x: 14.35, turn: -90, high: 3.95 } as const;

/** a bulb under an enamel shade, `at` its lower edge. All lamps of the hall that are not the kit's */
function shade(s: Shape, [x, y, z]: V3, o: { size?: number; cold?: boolean; power: number; reach: number }): void {
  const k = o.size ?? .16, tint: RGB = o.cold ? [.8, .95, 1] : [1, .74, .42]; turned(s, [x, y, z], [[k, 0], [k * 1.04, .01], [k * .8, k * .38], [k * .3, k * .78], [k * .22, k * 1.25], [0, k * 1.3]], { scan: 'plain', tint: [.03, .1, .07], wet: .9 }, 12); turned(s, [x, y + .002, z], [[0, k * .5], [k * .75, k * .3], [k * .97, .004]].reverse() as [number, number][], { scan: 'plain', tint: [.95, .8, .6], glow: .03 }, 12);
  turned(s, [x, y - .03, z], [[0, 0], [.03, .01], [.042, .04], [.03, .075], [.015, .1]], { scan: 'plain', tint, glow: .7 }, 8); s.lamp({ at: [x, y - .14, z], colour: o.cold ? COLD : WARM, power: o.power, reach: o.reach, kind: 'lamp' });
}
/** the inside of a box, without its ends: what one sees through a doorway */
function inside(s: Shape, w: number, h: number, z0: number, z1: number, wall: Paint, floor: Paint | null, roof: Paint): void {
  if (floor) s.quad([-w, 0, z0], [w, 0, z0], [w, 0, z1], [-w, 0, z1], floor); s.quad([-w, h, z1], [w, h, z1], [w, h, z0], [-w, h, z0], roof);
  s.quad([-w, 0, z0], [-w, 0, z1], [-w, h, z1], [-w, h, z0], wall); s.quad([w, 0, z1], [w, 0, z0], [w, h, z0], [w, h, z1], wall);
}
/** a doorway of the hall, its origin the middle of the sill: jambs and a lintel of its own, and behind it so many metres of passage */
function doorway(s: Shape, deep: number, seed: number, wet: Shape | null = null): void {
  const w = ROOM.door.wide / 2, h = ROOM.door.high; inside(s, w, h, 0, -deep, TILE, wet ? null : STONE, RAW); wet?.quad([-w, 0, 0], [w, 0, 0], [w, 0, -deep], [-w, 0, -deep], STONE);
  for (const a of [-1, 1]) s.box([Math.min(a * w, a * (w + .3)), 0, 0], [Math.max(a * w, a * (w + .3)), h, .1], DARK, { bevel: .02, skip: 'z' }); s.box([-w - .42, h, 0], [w + .42, h + .4, .2], DARK, { bevel: .03, skip: 'z' });
  if (deep < 4) return; const r = dice(seed);
  // the passage bends away at its end: there a lit shop, and on the way a lamp under the ceiling, pipes and a wire
  s.quad([-w, 0, -deep], [w, 0, -deep], [w, h, -deep], [-w, h, -deep], RAW); s.pane({ at: [-1.25, .5, -deep + .03], wide: 2.5, tall: 2.1, room: Math.floor(r() * 4), lit: 1.1, colour: [1.5, .95, .5] }); s.box([-1.4, 2.6, -deep], [1.4, 3.15, -deep + .18], { scan: 'plain', tint: [.5, .06, .04], glow: .05 }, { skip: 'z' });
  for (const z of [-deep * .35, -deep * .8]) { s.tube([[0, h, z], [0, h - .74, z]], .008, IRON, 4); shade(s, [0, h - 1, z], { size: .2, cold: z > -deep / 2 && seed % 2 === 1, power: 30, reach: 8 }); }
  for (let i = 0; i < 3; i++) s.tube([[-w + .12 + i * .16, h - .15, 0], [-w + .12 + i * .16, h - .15, -deep]], .035 + r() * .03, IRON, 6);
}
/** the stair to the square behind the east wall, as far up as the door lets one see */
function stairs(s: Shape): void {
  const { x0, x1, half, wide, steps, flights } = STAIR, top = 14, d = ROOM.door;
  s.at([x0, 0, 0], 90, () => wallWith(s, [-half, 0, half, top], [[-d.wide / 2, 0, d.wide / 2, d.high]], TILE, .02));
  s.quad([x1, 0, -half], [x1, 0, half], [x1, top, half], [x1, top, -half], PALE); s.quad([x0, top, -half], [x1, top, -half], [x1, top, half], [x0, top, half], RAW); s.quad([x0, 0, -half], [x1, 0, -half], [x1, top, -half], [x0, top, -half], PALE); s.quad([x1, 0, half], [x0, 0, half], [x0, top, half], [x1, top, half], PALE); s.quad([x0, 0, half], [x1, 0, half], [x1, 0, -half], [x0, 0, -half], STONE);
  flights.forEach(([a, b], k) => {
    const up = (b[1] - a[1]) / steps, on = (b[0] - a[0]) / steps, z = a[2], w = wide / 2;
    for (let i = 0; i < steps; i++) { const X = a[0] + on * i, y = a[1] + up * (i + 1); s.box([Math.min(X, X + on), y - up - (k || i ? .16 : 0), z - w], [Math.max(X, X + on), y, z + w], STONE, { skip: i ? '' : 'y' }); }
    rail(s, [[a[0], a[1], z + (z < 0 ? w : -w)], [b[0], b[1], z + (z < 0 ? w : -w)]], { every: 1.4, paint: IRON }); const X0 = k % 2 ? x0 : 21.3, X1 = k % 2 ? 16.95 : x1; s.box([X0, b[1] - .4, -half], [X1, b[1], half], RAW);
    s.lamp({ at: [k % 2 ? 16.2 : 22.6, b[1] + 2.2, 0], colour: k % 2 ? WARM : COLD, power: k ? 45 : 28, reach: 13, kind: 'lamp' });
  });
  // (and two lamps at the hall's side of the doorway, before the first ranks and beside them: faces and caps are what one sees last)
  for (const a of [-1, 1]) shade(s, [13.3, 3.5, a * 2.15], { size: .17, power: a < 0 ? 26 : 16, reach: 6 });
  // (forty men come down here, and he must see how many: dark shapes before a cold bright wall, the first two rows in warm light)
  s.box([22.2, 5.52, -.7], [22.34, 5.6, .7], { scan: 'plain', tint: [.8, .95, 1], glow: .9 });
  // (once down they fill the doorway: cold light behind them, over the lower flight and low on the far wall, draws every cap and shoulder)
  s.tube([[19.6, 5.6, -3.3], [19.6, 5.6, -1.6], [19.6, 4.6, -1.6]], .012, IRON, 5); shade(s, [19.6, 4.3, -1.6], { size: .2, cold: true, power: 60, reach: 10 });
  s.lamp({ at: [21.9, 1.9, 1.7], colour: COLD, power: 40, reach: 9, kind: 'lamp' }); s.lamp({ at: [17.6, 2.7, 2.6], colour: COLD, power: 22, reach: 6, kind: 'lamp' });
}
/** In the city the hall is one with the great floor round it (src/night/floor.ts): of its two walls only what the striped roofs hang on is left, from z to z, and in the east what stands beside the stair */
export const OPEN = { from: 2.8, to: 7.2 } as const;
/** the hall itself: floor, ceiling with its beams, pillars, parapets to the open sides */
function hall(s: Shape, wet: Shape, b: Block, shut: boolean): void {
  const { x0, x1, z0, z1, top, beam } = ROOM, step = 3.1; for (let x = x0 - .01; x < x1 - .01; x += step) for (let z = z0 - .4; z < z1 + .3; z += step) { const X = Math.min(x + step, x1 + .01), Z = Math.min(z + step, z1 + .5); wet.quad([x, 0, Z], [X, 0, Z], [X, 0, z], [x, 0, z], STONE); }
  s.quad([x0 - 1.2, top, z0 - .8], [x1 + 1.2, top, z0 - .8], [x1 + 1.2, top, z1 + .8], [x0 - 1.2, top, z1 + .8], DARK);
  for (const z of [-5, 5, 15]) s.box([x0, beam, z - .9], [x1, top, z + .9], RAW, { bevel: .04, skip: 'Y' }); for (const x of [-4.4, 4.5, 13.4]) s.box([x - .5, beam + .1, z0], [x + .5, top, z1], RAW, { bevel: .04, skip: 'Y' });
  for (const [x, z] of PILLARS) b.hang('pillar', [x, 0, z], 0, { seed: 3, wide: 1.26, high: beam });
  // the open sides: a wall to the hip with an iron rail on it, and the edge of the floor
  if (!shut) s.box([x0 - ROOM.wall, 0, OPEN.from], [x0, beam, OPEN.to], RAW, { bevel: .04, skip: 'Y' });
  for (const [z, a] of ([[z0 - .3, -1], [z1 + .3, 1]] as const).slice(0, shut ? 2 : 1)) { s.box([x0, -1, z - .14], [x1, .55, z + .14], RAW, { bevel: .03 }); rail(s, [[x0, .55, z], [x1, .55, z]], { high: .62, every: 1.7, paint: IRON }); s.box([x0, -1.2, Math.min(z, z + a * .5)], [x1, -.06, Math.max(z, z + a * .5)], DARK, { skip: 'y' }); }
}
/** a sheet lying on the ground: cardboard that has been trodden on, matting, a drain's cover */
const flat = (s: Shape, x: number, z: number, wide: number, deep: number, turn: number, paint: Paint, y = .012): void => s.at([x, 0, z], turn, () => { s.quad([-wide / 2, y, deep / 2], [wide / 2, y * 1.6, deep / 2], [wide / 2, y, -deep / 2], [-wide / 2, y * 1.4, -deep / 2], paint); });
/** Heaps of broken planks, tiles, crushed fruit and dull glass: each a place and how wide it is */
function rubble(s: Shape, heaps: readonly (readonly [x: number, z: number, wide: number])[], seed: number): void {
  const r = dice(seed), of = (a: number, b: number): number => a + r() * (b - a);
  for (const [X, Z, wide] of heaps) {
    const lay = (n: number, one: (k: number) => void, spread = 1): void => { for (let i = 0; i < n; i++) { const g = r() * 6.283, k = r() ** .8 * wide / 2 * spread; s.at([X + Math.cos(g) * k * 1.25, 0, Z + Math.sin(g) * k * .8], r() * 360, () => one(1 - k / wide)); } };
    lay(Math.round(wide * 9), (k) => { const l = of(.14, .42), w = of(.018, .05), y = k * k * of(.02, .16), t = of(.7, 1.5); s.at([0, y + .012, 0], 0, () => s.box([-l, -.009, -w], [l, .009, w], { scan: 'wood-planks', tint: [.42 * t, .3 * t, .2 * t], wet: .7, grime: 1 }), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), of(-.3, .3) * k)); });
    lay(Math.round(wide * 12), () => { const w = of(.025, .075), t = of(.35, .7); s.box([-w, 0, -w * .8], [w, .012, w * .7], { scan: 'tile-white', tint: [t, t * .96, t * .85], wet: .8, grime: 1 }, { skip: 'y' }); }, 1.25);
    lay(Math.round(wide * 5), () => { const w = of(.035, .08), n = 7, dark = r() < .5, juice: Paint = { scan: 'plain', tint: dark ? [.09, .02, .015] : [.15, .07, .025], wet: 1 }, up: V3 = [0, 1, 0], c = s.point([0, .008, 0], up, 0, 0, juice), ring = Array.from({ length: n }, (_, i) => { const g = -i / n * 6.283, k = w * of(.4, 1.1); return s.point([Math.cos(g) * k, .004, Math.sin(g) * k], up, 0, 0, juice); }); ring.forEach((q, i) => s.tri(c, q, ring[(i + 1) % n]!)); }, 1.2);
    lay(Math.round(wide * 5), () => { const w = of(.02, .05), glass: Paint = { scan: 'plain', tint: [.2, .035, .025], wet: 1 }, up: V3 = [0, 1, 0]; s.tri(s.point([-w, .006, 0], up, 0, 0, glass), s.point([w, .006, w * .7], up, 0, 0, glass), s.point([w * .3, .012, -w], up, 0, 0, glass)); }, 1.1);
  }
}
/** What years of trade leave on a floor, and in the dark lane behind the stalls and between the shops */
function used(s: Shape, put: (part: PartName, x: number, z: number, turn?: number, o?: Partial<Ask>, y?: number) => void, /** wet cardboard lies about */ card = true): void {
  const r = dice(77), CARD: Paint = { scan: 'plaster-mossy', wet: .7, grime: 1 };
  if (card) for (const [x, z, w, d, t] of [[1.7, -2.35, 1, .6, 12], [7.3, 1.2, .9, .7, -24], [10.2, -2.3, 1.1, .5, 6], [-3.9, .9, .8, .6, 38], [5.7, 3.3, 1.2, .7, 71], [10.7, 4.6, .7, .9, 15], [-3.3, 5.7, 1, .7, -14]] as const) { const k = .75 + r() * .6; flat(s, x, z, w, d, t, { ...CARD, tint: [.52 * k, .34 * k, .2 * k] }); if (r() < .6) flat(s, x + .2, z + .25, w * .7, d * .6, t + 30, { ...CARD, tint: [.4 * k, .27 * k, .17 * k] }, .02); }
  // an open gutter down the middle has been covered with iron, and two drains take the water
  for (const [x, z] of [[2.2, -.55], [8.3, -.55], [-2.9, 5]] as const) { s.box([x - .34, 0, z - .26], [x + .34, .012, z + .26], { scan: 'metal-flaking', tint: [.42, .4, .38], wet: 1, grime: 1 }, { skip: 'y' }); for (let i = 0; i < 7; i++) flat(s, x - .25 + i * .083, z, .035, .4, 0, { scan: 'plain', tint: [.008, .008, .009], wet: 1 }, .014); }
  // the lane between the shops: cloths on a line, a lamp, and things put away for the night
  s.tube([[2.6, 3.1, 9.2], [4.5, 2.96, 9.2], [6.4, 3.1, 9.2]], .008, IRON, 4); for (const [x, w, c] of [[3.35, 1.1, [.3, .07, .05]], [4.7, 1.2, [.09, .17, .2]], [5.75, .6, [.36, .3, .2]]] as const) for (let k = 0; k < 8; k++) { const a = x - w / 2 + w * k / 8, b = a + w / 8, y = 2.98, low = 1.15 + .04 * Math.sin(k * 2.1), A = 9.2 + .035 * Math.sin(k * 1.7), B = 9.2 + .035 * Math.sin(k * 1.7 + 1.7), paint: Paint = { scan: 'plain', tint: [c[0] * (.8 + .3 * Math.sin(k * 1.7)), c[1] * (.8 + .3 * Math.sin(k * 1.7)), c[2] * (.8 + .3 * Math.sin(k * 1.7))], wet: .1 }; s.quad([b, low, B], [a, low, A], [a, y, 9.2], [b, y, 9.2], paint); s.quad([a, low, A], [b, low, B], [b, y, 9.2], [a, y, 9.2], paint); }
  for (const [x, y, z, cold] of [[4.5, 3.6, 8.2, 0], [4.4, 3.7, 12, 1], [-3.5, 3.6, 10.6, 0]] as const) { s.tube([[x, y + .2, z], [x, y + 1.6, z]], .007, IRON, 4); shade(s, [x, y, z], { size: .2, cold: !!cold, power: 34, reach: 8 }); } s.tube([[-4.9, 5.2, 10.6], [-2.1, 5.2, 10.6]], .02, IRON, 4); s.tube([[2.6, 5.2, 8.2], [6.4, 5.2, 8.2]], .02, IRON, 4); s.tube([[2.6, 5.3, 12], [6.4, 5.3, 12]], .02, IRON, 4);
  for (const [x, z, t] of [[2.95, 11.2, 5], [3.05, 12.4, -8], [6.05, 11.6, 10], [6, 13.4, 0], [-2.4, 12.2, 6]] as const) put('crates', x, z, t); for (const [x, z] of [[3.6, 12.9], [5.5, 13.6], [-2.45, 10.9]] as const) { put('carton', x, z, x * 40); put('basket', x + .1, z - .7); }
}
/** what is seen through the open sides: the far wall of the gorge in the north, and the houses round the light well in the south */
function outside(s: Shape): void {
  for (const [x, z, wide, high, seed] of [[-66, -96, 26, 118, 3], [-38, -74, 24, 100, 7], [-12, -88, 26, 124, 11], [13, -66, 22, 96, 13], [38, -82, 26, 116, 17], [66, -72, 26, 108, 23]] as const) { s.at([x, -62, z], 0, () => farTower(s, { wide, high, seed, through: 2.1 }));
    // (at night a tower is its windows, its signs and the red lamps on its roof)
    const r = dice(seed * 5), top = high - 62; for (const e of [-.35, .3]) { const X = x + e * wide; s.tube([[X, top - 6, z + 1], [X, top + 5 + r() * 5, z + 1]], .12, IRON, 4); s.box([X - .3, top + 5, z + .7], [X + .3, top + 5.6, z + 1.3], { scan: 'plain', tint: [1, .08, .04], glow: 1 }); s.box([X - 3, top - 8, z - 2], [X + 2, top + 1.5 + r() * 2, z + 1], DARK); }
    const tint = ([[1, .16, .5], [.1, .9, .85], [1, .12, .07], [1, .66, .16], [.1, 1, .4]] as const)[seed % 5]!, tall = 9 + r() * 9, X = x + (r() - .5) * wide * .6, Y = top - 30 - r() * 16; s.box([X - 1.3, Y, z + 2.4], [X + 1.3, Y + tall, z + 3.1], DARK); for (const q of [-1.05, 1.05]) s.box([X + q - .12, Y + .3, z + 3.1], [X + q + .12, Y + tall - .3, z + 3.2], { scan: 'plain', tint, glow: .9 }); for (let y = Y + 1.2; y < Y + tall - 1; y += 1.5) s.box([X - .62, y, z + 3.1], [X + .62 - (r() < .5 ? .5 : 0), y + .6, z + 3.18], { scan: 'plain', tint, glow: r() < .15 ? 0 : .5 });
  }
  const mid = (WELL.z0 + WELL.z1) / 2, deep = WELL.z1 - WELL.z0, w = ROOM.x1 - ROOM.x0; s.at([(ROOM.x0 + ROOM.x1) / 2, WELL.low, WELL.z1 + 2], 180, () => farTower(s, { wide: w + 4, high: 52, seed: 31, through: 1.3 }));
  s.at([ROOM.x0 - 2.2, WELL.low, mid], 90, () => farTower(s, { wide: deep, high: 46, seed: 37, through: 1.3 })); s.at([ROOM.x1 + 2.2, WELL.low, mid], -90, () => farTower(s, { wide: deep, high: 49, seed: 41, through: 1.3 }));
}

/** the two that sell something else than fruit, counted from 0 */
const GREENS = 4, FISH = 5;
/** strings of lanterns from the north posts to the shops: from x, to x, seed */
const LANTERNS = [[-3, -1.4, 3], [1.8, 1.4, 4], [7.4, 7.9, 6], [12.2, 11.4, 8]] as const;
/** the cloths over the northern stalls: where, and which */
const AWNINGS = [[-3.45, 'teal'], [2.35, 'red'], [6.7, 'rose'], [11.6, 'red']] as const;
export const market = (stair = true, sign = true): MarketPlace => atOnce(building(stair, sign));
/** The same, some of it in every picture: while Ho talks, the market is made. `stair`: false where the city has a stair of its own behind the east wall; `sign`: false when the great sign has been carried up out of it */
export const marketBetween = (stair = true, sign = true): Promise<MarketPlace> => between(building(stair, sign));
function* building(stair = true, sign = true): Generator<undefined, MarketPlace> {
  const goods = new Kept(), awnings = new Kept(), states = new States([goods, awnings]), sharing = (walls?: Shape): Block => Object.assign(new Block(), { goods, awnings }, walls ? { walls } : {}), b = sharing(), s = b.walls, wet = new Shape(), far = new Shape(), { pieces, solids } = dress(stair ? PLAN : { ...PLAN, fronts: PLAN.fronts.filter((f) => f.id !== 'west').map((f) => (f.id === 'east' ? { ...f, sides: false as const, right: [ROOM.x1, OPEN.to] as [number, number], doors: f.doors.slice(0, 1) } : f)) }, { piece: 40 });
  // the walls and shops. (What the kit would put on the ground before them stands where the market has its own things)
  for (const p of pieces) { p.hung = p.hung.filter((q) => q.part !== 'stall'); build(p, b, wet); yield; }
  hall(s, wet, b, stair); if (stair) stairs(s); outside(far); yield;
  for (const [x, z, turn, deep, seed] of [[ROOM.x0, 10, 90, 9, 4], [ROOM.x0, 0, 90, 11, 7], [ROOM.x1, 10, -90, 9, 10], [ROOM.x1, 0, -90, STAIR.x0 - ROOM.x1, 1]] as const) { if (!stair && !(x === ROOM.x1 && z === 0)) continue; const lay = (): void => { s.at([x, 0, z], turn, () => doorway(s, deep, seed, stair ? null : wet)); }; if (stair) lay(); else wet.at([x, 0, z], turn, lay); } yield;
  const put = (part: PartName, x: number, z: number, turn = 0, o: Partial<Ask> = {}, y = 0): void => b.draw(part, [x, y, z], turn, { seed: Math.round(Math.abs(x * 31 + z * 57)) + 1, ...o });

  // the stalls, each whole and broken. Stall 5 sells greens, which the catalogue lays on it (place.ts), stall 6 fish. Its table's back is half its depth behind its middle
  HALL.stalls.forEach((q, i) => {
    const south = q.at.z > -.6, turn = south ? 180 : 0, at: V3 = [q.at.x, 0, q.at.z + (south ? 1 : -1) * TABLE.deep / 2], ask: Ask = { seed: 40 + i * 7, wide: TABLE.wide, out: TABLE.deep + .1, bare: i === GREENS, /* (the one he stands before as he looks down the aisle) */ pieces: i === 6, ...(i === GREENS ? { sells: 'greens' } : i === FISH ? { sells: 'fish' } : {}) }, lies = i < 3, one = (part: PartName) => (into: Shape): void => sharing(into).draw(part, at, turn, ask);
    const whole = (): void => states.add(`stall ${i + 1}`, 'whole', i === FISH ? (into) => { const f = sharing(into); f.at(at, turn, () => f.at([0, 0, TABLE.deep / 2], 0, () => stall(f.walls, { seed: ask.seed, wide: TABLE.wide, deep: TABLE.deep, near: 1, goods: ['fish'] }, f.goods))); } : one('stall')), broken = (): void => states.add(`stall ${i + 1}`, 'broken', one(i < 2 ? 'stallIce' : 'stallDown')); if (lies) { broken(); whole(); } else { whole(); broken(); }
    // each has its bulb, on a stick at its back
    if (!lies) { const z = at[2] + (south ? -.35 : .35), x = q.at.x + (i % 2 ? .5 : -.5); s.tube([[x, 0, at[2]], [x, 2.55, at[2]], [x, 2.62, z]], .018, IRON, 5); shade(s, [x, 2.44, z], { size: .13, cold: i % 4 === 3, power: 24, reach: 6 }); }
  }); yield;
  // the two striped roofs he can hook down, and four that stay
  for (const q of HALL.roofs) { const west = q.id === 'west', at: V3 = [west ? ROOM.x0 : ROOM.x1, 3.15, q.at.z], ask: Ask = { seed: west ? 15 : 28, wide: q.hz * 2, high: 3.15, reach: 2.6, cloth: west ? 'red' : 'teal' }; states.add(`roof ${q.id}`, 'up', (into) => sharing(into).draw('awning', at, west ? 90 : -90, ask)); states.add(`roof ${q.id}`, 'down', (into) => sharing(into).draw('awningDown', at, west ? 90 : -90, ask)); states.comesDown(`roof ${q.id}`, { from: 'up', to: 'down', secs: .42, sinks: 2.3, edge: (x) => Math.min(1, Math.abs(x - at[0]) / 2.6) }); } yield;
  for (const [x, cloth] of AWNINGS) { put('awning', x, -5.75, 0, { wide: 3.4, high: 3.2, cloth, seed: Math.round(x * 3) + 20 }, 3.2); for (const e of [-1.6, 1.6]) s.tube([[x + e, 0, -5.72], [x + e, 3.24, -5.72]], .035, { scan: 'wood-planks', tint: [.5, .4, .3], wet: .4, grime: 1 }, 6); } yield;
  // the wreck he lies in: the great sign on the broken stall in the north row, 夜 dark and 市 alight, ice and red glass on the floor
  const SIGN: V3 = [-.4, .1, -4.7], TURN = 6; if (sign) put('marketSignDown', SIGN[0], SIGN[2], TURN, { seed: 5 }, SIGN[1]); yield;
  const prints: Print[] = [], place = new THREE.Matrix4().makeRotationY(TURN * Math.PI / 180).setPosition(...SIGN), hangs = (name: PrintName, x: number, y: number, z: number, turn: number): void => { prints.push({ name, at: new THREE.Matrix4().makeRotationY(turn * Math.PI / 180).setPosition(x, y, z) }); }; yield;
  if (sign) for (const f of signFaces(true)) { const at = place.clone().multiply(f.at), lit = f.char === '市', p = new THREE.Vector3(0, 0, .5).applyMatrix4(at); prints.push({ name: lit ? 'market' : 'night', at, burns: lit ? 1 : 0 }); if (lit) s.lamp({ at: [p.x, p.y, p.z], colour: RED, power: 34, reach: 7, kind: 'sign' }); } yield;
  // (from the sign in the north to where he lies: what he dragged along lies in heaps, and little between them)
  put('iceLoose', -.4, -.35, 0, { wide: 2.3, high: .05 }); rubble(s, [[-.7, -2.3, 1.1], [-.35, -1.35, .8], [.75, -.75, .55], [-.95, .35, .7], [1.7, .95, .6]], 9); yield;
  // the lamp post with the key, the tank, and what a market leaves lying about
  put('lampPost', POST.x, POST.z, POST.turn, { seed: 2, open: true }); hangs('hour', POST.x - LAMP_POST.board[2] - .004, LAMP_POST.board[1], POST.z, POST.turn); yield;
  // small boards where they are read: on the pillar by the tank, on the stalls' sticks, at the shops' corners
  hangs('fish', 3.8, 1.95, 5, -90); hangs('noodles', 4.5, 1.8, 4.29, 180); hangs('knives', -2.12, 1.75, 8.2, -90); hangs('tea', 6.38, 1.8, 7.5, -90); hangs('buns', 2.62, 1.85, 8.6, 90); hangs('snacks', 12.62, 2.7, 7.4, 90); hangs('snacks', -4.86, 2.9, 2.6, 90); yield;
  states.add('tank', 'whole', (into) => sharing(into).draw('tank', [3.6, 0, 7.6], 180, { seed: 6, open: true })); states.add('tank', 'broken', (into) => sharing(into).draw('tankDown', [3.6, 0, 7.6], 180, { seed: 6 })); yield;
  put('cart', 5.6, 9.4, 14); for (const [x, z, t] of [[-4.4, -5.4, 10], [4.4, -3.9, 4], [8.6, -5.5, 12], [13.3, -5.3, -20], [13.2, 7.9, 8]] as const) put('crates', x, z, t); for (const [x, z] of [[-2.9, -5.7], [5.1, -4.0], [10.6, -5.6], [-3, 3.6], [10.9, 3.5], [6.2, 4.6]] as const) { put('basket', x, z); put('carton', x + .55, z + .1, 24); } for (const [x, z] of [[-4.6, 2.2], [13.55, 1.95 + .5]] as const) put('gas', x, z); yield;
  // a cable over the aisle from wall to wall with four lamps: his fight needs light on the floor
  const over = (x: number): number => 6.1 - .5 * Math.sin((x - ROOM.x0) / (ROOM.x1 - ROOM.x0) * Math.PI); s.tube(Array.from({ length: 13 }, (_, i): V3 => { const x = ROOM.x0 + (ROOM.x1 - ROOM.x0) * i / 12; return [x, over(x), -.6]; }), .012, IRON, 4); for (const [i, x] of [-2.6, 1.9, 6.4, 10.9].entries()) { s.tube([[x, over(x), -.6], [x, 5, -.6]], .007, IRON, 4); shade(s, [x, 4.7, -.6], { size: .24, cold: i === 2, power: 95, reach: 11 }); } yield;
  used(s, put, stair); yield;
  // light over the heads: lanterns from the north posts to the shops, and signs on the pillars
  for (const [x, X, seed] of LANTERNS) { s.tube([[x, 0, -6], [x, 6.45, -6]], .04, IRON, 6); put('lanterns', x, -6, 0, { seed, open: true, to: [X - x, -.1, 12.8] }, 6.4); } yield;
  s.at([4.5, 3.4, -4.37], 0, () => hangSign(s, '冰', { size: 1, colour: [.1, .9, .85], power: 26, off: .5, turn: 0 })); s.at([5.13, 3.3, 5], 90, () => hangSign(s, '麵', { size: 1.05, colour: RED, edge: [1, .66, .16], power: 26, off: .9, turn: 90 })); yield;

  // the grille before the stair: up in its box, or down
  const bars = new Block(); bars.draw('grille', [0, 0, 0], 0, { seed: 4, wide: ROOM.door.wide, high: GRILLE.high }); put('grilleFrame', GRILLE.x, 0, GRILLE.turn, { seed: 4, wide: ROOM.door.wide, high: GRILLE.high }); s.at([GRILLE.x, 0, 0], GRILLE.turn, () => s.box([-ROOM.door.wide / 2, GRILLE.high + .4, -.06], [ROOM.door.wide / 2, ROOM.door.high, .06], { scan: 'metal-sheet', tint: [.7, .7, .7], wet: .6, grime: 1 })); yield;
  let want = 0, down = 0; const turn = new THREE.Matrix4().makeRotationY(GRILLE.turn * Math.PI / 180); const gate: Moving = { shape: bars.walls, at: (_, m) => { m.copy(turn).setPosition(GRILLE.x, down > 0 ? (1 - down * down) * (GRILLE.high - .2) : -4000, 0); } }; yield;

  const { x0, x1, z0, z1, top } = ROOM, box = (X0: number, X1: number, Y0: number, Y1: number, Z0: number, Z1: number): Box => ({ x: (X0 + X1) / 2, y: (Y0 + Y1) / 2, z: (Z0 + Z1) / 2, hx: (X1 - X0) / 2, hy: (Y1 - Y0) / 2, hz: (Z1 - Z0) / 2 }), h = ROOM.door.high, half = ROOM.door.wide / 2, solid = (tone: Solid['tone'], q: Box): Solid => ({ tone, ...q });
  // the walls with their doorways, for feet and for light: between the doors, and over them
  const sides = !stair ? [box(x0 - 1.2, x0, 0, top, OPEN.from, OPEN.to), box(x1, x1 + 1.2, 0, top, z0 - .5, -half), box(x1, x1 + 1.2, 0, top, half, OPEN.to), box(x1, x1 + 1.2, h, top, -half, half)] : [[x0 - 1.2, x0], [x1, x1 + 1.2]].flatMap(([a, c]) => [box(a!, c!, 0, top, z0 - .5, -half), box(a!, c!, 0, top, half, 10 - half), box(a!, c!, 0, top, 10 + half, z1 + .5), box(a!, c!, h, top, -half, half), box(a!, c!, h, top, 10 - half, 10 + half)]);
  const pillars = PILLARS.map(([x, z]) => box(x - .63, x + .63, 0, top, z - .63, z + .63)), blocks = [box(-2.1, 2.6, 0, 6.6, 6.9, 13.1), box(6.4, 12.6, 0, 6.6, 6.9, 13.1)], things = [box(POST.x - .17, POST.x + .17, 0, 3.4, POST.z - .17, POST.z + .17), box(2.7, 4.5, 0, 1.45, 6.85, 7.6)], floor = box(x0 - 12, x1 + 12, -1, 0, z0 - .6, z1 + .6), roof = box(x0 - 1.2, x1 + 1.2, top, top + 1, z0 - .8, z1 + .8);
  // each passage ends after so many metres, and nobody climbs over the rails: there the drop begins
  const ends = !stair ? [] : [box(x0 - 11.4, x0 - 11, 0, h, -half, half), box(x0 - 9.4, x0 - 9, 0, h, 10 - half, 10 + half), box(x1 + 9, x1 + 9.4, 0, h, 10 - half, 10 + half), ...[[x0 - 11, x0 - 1.2, 0], [x0 - 9, x0 - 1.2, 10], [x1 + 1.2, x1 + 9, 10]].flatMap(([a, c, z]) => [box(a!, c!, 0, h, z! - half - .4, z! - half), box(a!, c!, 0, h, z! + half, z! + half + .4)])], rails = !stair ? [box(x0, x1, 0, 1.17, z0 - .45, z0 - .15)] : [box(x0, x1, 0, 6, z0 - .45, z0 - .15), box(x0, x1, 0, 6, z1 + .15, z1 + .45)];
  const well = [box(STAIR.x0, STAIR.x1, 0, 14, -STAIR.half - .4, -STAIR.half), box(STAIR.x0, STAIR.x1, 0, 14, STAIR.half, STAIR.half + .4), box(STAIR.x1, STAIR.x1 + .4, 0, 14, -STAIR.half, STAIR.half)], flight = STAIR.flights[0], first = Array.from({ length: STAIR.steps }, (_, i) => { const on = (flight[1][0] - flight[0][0]) / STAIR.steps; return box(flight[0][0] + on * i, flight[0][0] + on * (i + 1), 0, 3 * (i + 1) / STAIR.steps, -1.575 - 1.3, -1.575 + 1.3); });
  const P = (q: Point): Point => ({ x: q.x, y: .05, z: q.z }), mark = (at: Point, facing: number): { at: Point; facing: number } => ({ at: P(at), facing }), to = (a: Point): number => Math.atan2(-a.x, -a.z), g = HALL.guards;
  // Mrs Fong stands under the lamp post, and her board is read there: the red tubes about her are down to a third, the kitchen behind her to two
  for (const [i, q] of s.lamps.entries()) { const red = q.colour[1] < q.colour[0] * .5, near = Math.hypot(q.at[0] - POST.x, q.at[2] - POST.z); if (red && near < 4) s.lamps[i] = { ...q, power: q.power * .34 }; else if (!red && q.at[2] > 6.9 && Math.abs(q.at[0] - POST.x) < 3 && q.at[1] < 3.4) s.lamps[i] = { ...q, power: q.power * .67 }; }
  // What hangs here and hides somebody, for the lens: each cloth in three steps down its slope to its hem, and every lantern and lamp over the aisle. (Measured on what is drawn: tests/look/market-lens.test.ts)
  const cloth = (put2: (a: number, c: number, y0: number, y1: number) => Box): Solid[] => ([[0, 1, 2.5, 3.28], [1, 2, 2.2, 2.9], [2, 2.65, 1.82, 2.6]] as const).map(([a, c, y0, y1]) => solid('wall', put2(a, c, y0, y1)));
  const cloths = [...AWNINGS.flatMap(([x]) => cloth((a, c, y0, y1) => box(x - 1.76, x + 1.76, y0, y1, -5.75 + a, -5.75 + c))), ...HALL.roofs.flatMap((q) => cloth((a, c, y0, y1) => (q.id === 'west' ? box(x0 + a, x0 + c, y0, y1, q.at.z - q.hz - .06, q.at.z + q.hz + .06) : box(x1 - c, x1 - a, y0, y1, q.at.z - q.hz - .06, q.at.z + q.hz + .06))))];
  const paper = LANTERNS.flatMap(([x, X]) => Array.from({ length: 5 }, (_, i) => { const t = (i + .5) / 5, y = 6.4 - .1 * t - Math.sin(t * Math.PI) * 12.9 * .06; return solid('wall', box(x + (X - x) * t - .2, x + (X - x) * t + .2, y - .72, y, -6 + 12.8 * t - .2, -6 + 12.8 * t + .2)); }));
  return {
    look: { shapes: { market: s, far }, green: b.leaves, cloth: b.washing, awnings, goods, movers: [...states.movers, gate], wet },
    ground: { solids: [solid('floor', floor), ...first.map((q) => solid('floor', q)), ...[...sides, ...pillars, ...blocks, ...things, ...ends, ...rails, ...well].map((q) => solid('wall', q)), solid('wall', roof)] },
    solids: [floor, roof, ...pillars.map((q) => ({ ...q, hx: .33, hz: .33 })), ...sides, ...solids.map(({ rot, ...q }) => ({ ...q, yaw: rot ? 2 * Math.atan2(rot.y, rot.w) : 0 }))], lamps: [...s.lamps, ...far.lamps], wet: 0, bulb: [POST.x - .66, 2.86, POST.z],
    marks: { lies: { at: P(HALL.lies.at), facing: HALL.lies.facing }, stair: mark({ x: 12.6, y: 0, z: 0 }, -Math.PI / 2), pillar: { at: P(HALL.pillar.at), facing: HALL.pillar.facing }, lamp: mark({ x: POST.x - .75, y: 0, z: POST.z + .35 }, Math.PI / 2), sergeant: mark(HALL.sergeant, -Math.PI / 2), 'over-1': mark(g[0]!, to(g[0]!)), 'over-2': mark(g[1]!, to(g[1]!)), 'over-3': mark(g[2]!, to(g[2]!)), 'over-4': mark(g[3]!, to(g[3]!)) },
    lens: [...cloths, ...paper], prints, box: { min: { x: x0, y: -1, z: z0 }, max: { x: x1, y: 3, z: z1 } }, states,
    grille(on, atOnce = false) { want = on ? 1 : 0; if (atOnce) down = want; }, tick(dt) { states.tick(dt); down = want > down ? Math.min(want, Math.max(down, .02) + dt * .85) : Math.max(want, down - dt * .5); },
  };
}

/** where a picture of it is taken: from the floor beside him towards the stair, from the pillar to the lamp post, and over it all */
export const MARKET_SPOTS = {
  market: { eye: [-3.2, 1.65, -.9], yaw: -94, pitch: 5, fov: 62 }, 'market-up': { eye: [12.6, 1.7, -.4], yaw: 84, pitch: 14, fov: 66 }, 'market-lamp': { eye: [5.4, 1.6, 5.1], yaw: -88, pitch: 2, fov: 58 }, 'market-wreck': { eye: [3.4, 1.7, .6], yaw: 58, pitch: -14, fov: 60 }, 'market-over': { eye: [13, 10.5, -5.4], yaw: 128, pitch: -30, fov: 64 },
} as const;

// The theatre's roof in mission 4, as those who live on it keep it: the table with its food, a second one under an umbrella, vegetable beds, washing, tanks
// and pots along the parapet, and tar over the slabs. The body of the house and the flat with the lamp are in places.ts.
//
//   things.push(...await roofLook(s, { green, cloth }));     `green` and `cloth` are those of the place's `look`: the wind moves them there
//
// Free of everything: his run to the edge (x -3.3 to 3.3 from z -10.5 on), the way round the table on its right, and Fei's from the table to the lamp.
// Between x -9 and 9 nothing at the front edge is higher than a pot on a kerb: one looks down the street there.
import * as THREE from 'three/webgpu';
import type { Props } from '../../look/catalogue/catalogue';
import { openProps, type PropName } from '../../look/catalogue/catalogue';
import { openHomes, type HomesName } from '../../look/catalogue/red-door';
import { openRoofs, type RoofName } from '../../look/catalogue/roofs';
import { Green } from '../../look/green/green';
import { bougainvillea, climber, leafPot } from '../../look/green/plants';
import { line, type Piece } from '../../look/green/washing';
import { awning, cooler, door, window as pane } from '../../look/parts/parts';
import { dice } from '../../look/stand/street';
import { LOOKS, sizeOf } from '../../look/things/all';
import { slippers } from '../../look/things/lived';
import { BARE, CHINA, STEEL, WOOD, between, bowl, can, legs, plain, soft, turned, wire, worn } from '../../look/things/make';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type RGB, type Shape, type V3 } from '../../look/hall/paints';

/** how high the roof lies (places.ts has it too: this file must not wait for that one) */
const Y = 30, HALF = 14, BACK = -24;
/** the table: its middle, half its top, and how high that is */
export const TABLE = { x: 0, z: -13, hx: 1.1, hz: 0.6, high: 0.78 } as const;
/** who sits where at it, how high the seat is, and which way it faces */
export const SEATS = { fong: { x: 0.2, z: -11.98, facing: Math.PI, seat: 0.46 }, fei: { x: 1.55, z: -12.9, facing: -Math.PI / 2, seat: 0.42 }, yun: { x: -1.55, z: -13.1, facing: Math.PI / 2, seat: 0.42 } } as const;

type Put<K extends string> = (name: K, at: V3, turn?: number, paint?: string, near?: 0 | 2) => void;
/** one list of the catalogue, all of it in one draw. Without a page there is none of it; if it does not come, the roof stands without it */
async function from<K extends string>(open: () => Promise<Props<K>>, draw: (put: Put<K>) => void): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try { const props = await open(), g = new Green(); draw((name, at, turn = 0, paint, near = 2) => g.at(at, turn, () => { props.put(g, name, { near, ...(paint && { paint }) }); })); return [props.mesh(g)]; }
  catch (e) { console.warn('the roof stands without some of its things:', e); return []; }
}
const rnd = (a: number, b: number): number => { const v = Math.sin(a * 91.7 + b * 47.3) * 24634.6345; return v - Math.floor(v); };
/** soft hills between whole metres, 0 to 1 */
const hills = (x: number, z: number): number => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (rnd(i, j) * (1 - a) + rnd(i + 1, j) * a) * (1 - b) + (rnd(i, j + 1) * (1 - a) + rnd(i + 1, j + 1) * a) * b; };
const flat = (tint: RGB, more: Partial<Paint> = {}): Paint => plain(tint, more);

/** Tar in rolls a metre wide, each laid over the next and bleached in its own way. The slabs show where people walk: from the stair by the table to the edge */
function tar(s: Shape): void {
  const OPEN: readonly (readonly [number, number, number, number])[] = [[-2.3, 2.3, -16, 0], [6, 13, -9, -3]];
  for (let z = BACK; z < 0; z++) {
    let spans: [number, number][] = [[-HALF + 0.3, HALF - 0.3]];
    for (const [a, b, c, d] of OPEN) if (z >= c && z < d) spans = spans.flatMap(([x0, x1]) => ((b <= x0 || a >= x1 ? [[x0, x1]] : [[x0, a + 0.9 * rnd(z, a) - 0.35], [b - 0.9 * rnd(z, b) + 0.35, x1]]) as [number, number][]).filter(([p, q]) => q - p > 0.3));
    for (const [x0, x1] of spans) for (let x = x0, k = 0; x < x1 - 0.01; k++) {
      // (one roll is 3 to 7 m long; a short rest goes to the one before it)
      let to = x + 3 + 4 * rnd(z + 0.5, x); if (x1 - to < 1.2) to = x1; const tone = 0.55 + 0.4 * rnd(z, k + 7), y = Y + 0.012 + 0.004 * ((z + 24 + k) % 2), n = Math.max(2, Math.round((to - x) / 0.6)), ids: number[][] = [];
      for (let j = 0; j <= 2; j++) { ids.push([]); for (let i = 0; i <= n; i++) { const px = x + ((to - x) * i) / n, pz = z - 0.03 + (1.06 * j) / 2, damp = Math.max(0, hills(px * 0.45 + 3, pz * 0.45) - 0.55) * 1.6, light = tone * (0.75 + 0.45 * hills(px * 0.9, pz * 0.9)) * (1 - 0.45 * damp); ids[j]!.push(s.point([px, y, pz], [0, 1, 0], px + k * 0.7, -pz, { scan: 'concrete-stained', tint: [light, light * 0.95, light * 0.89], grime: 0.5 + 0.5 * damp, wet: 0.12 + 0.3 * damp })); } }
      for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = ids[j]![i]!, b = ids[j]![i + 1]!, c = ids[j + 1]![i + 1]!, d = ids[j + 1]![i]!; s.tri(a, d, c); s.tri(a, c, b); }
      // the seams, brushed over with fresh tar
      const seam = (lo: V3, hi: V3): void => s.box(lo, hi, { scan: 'concrete-dark', tint: [0.42, 0.42, 0.44], grime: 0.4, wet: 0.3 }, { skip: 'y' }); if (rnd(z, x + 2) < 0.7) seam([x, y, z - 0.05], [to, y + 0.006, z + 0.04]); if (to < x1) seam([to - 0.05, y, z], [to + 0.05, y + 0.007, z + 1]);
      x = to;
    }
  }
  // sheets of tin nailed over the worst places
  for (const [x, z, w, d, t] of [[-3.6, -11.6, 1, 0.7, 8], [4.3, -18.2, 1.3, 0.9, -12], [-10.9, -11.7, 0.9, 1.2, 5], [3.9, -2.3, 0.8, 0.6, 14], [10.4, -17.4, 1.1, 0.8, -5]] as const) s.at([x, Y + 0.022, z], t, () => { s.box([-w / 2, 0, -d / 2], [w / 2, 0.012, d / 2], { scan: 'metal-flaking', tint: [0.85, 0.8, 0.75], grime: 0.7, wet: 0.2 }); for (const a of [-1, 1]) for (const b of [-1, 0, 1]) can(s, [a * (w / 2 - 0.05), 0.012, b * (d / 2 - 0.05)], 0.012, 0.006, STEEL, 6); });
}

const COPING: Paint = { scan: 'concrete-cast', tint: [0.95, 0.92, 0.86], grime: 0.8, wet: 0.1 }, BRICK: Paint = { scan: 'paving-blocks', tint: [1.15, 0.72, 0.58], grime: 0.8 };
/** a parapet from corner to corner with its coping; a kerb is one that is low */
function parapet(s: Set4, x0: number, x1: number, z0: number, z1: number, high = 1): void {
  s.box(x0, x1, Y, Y + high - 0.08, z0, z1, high > 0.5 ? P.plaster : P.cast); s.box(x0 - 0.03, x1 + 0.03, Y + high - 0.08, Y + high, z0 - 0.03, z1 + 0.03, COPING, { bevel: 0.018 });
}
/** where the plaster has come off a parapet: bricks, in steps as they lie. `at` is on its inner face, that looks to +z */
const bare = (s: Shape, at: V3, turn: number, wide: number, seed: number): void => s.at(at, turn, () => { for (let j = 0; j < 4; j++) { const a = -wide / 2 + wide * 0.3 * rnd(seed, j), b = wide / 2 - wide * 0.3 * rnd(seed + 3, j), y = 0.2 + j * 0.13; s.quad([a, y, 0.006], [b, y, 0.006], [b, y + 0.13, 0.006], [a, y + 0.13, 0.006], BRICK, { u0: a, v0: y }); } });

const BASKET: Paint = flat([0.42, 0.25, 0.1], { grime: 0.6 });
const RED: Paint = flat([0.42, 0.035, 0.022], { wet: 0.12, glow: 0.02 }), GILT: Paint = flat([0.5, 0.3, 0.07], { wet: 0.3 }), CREAM: Paint = flat([0.6, 0.48, 0.3], { wet: 0.1, glow: 0.02 });
/** paper lanterns on a cord, by day and not lit */
function lanterns(s: Shape, a: V3, b: V3, sag: number, seed: number): void {
  wire(s, a, b, sag, 0.009, undefined, 12); const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(long / 1.05));
  for (let i = 1; i < n; i++) { const t = i / n, z = 0.13 + 0.035 * rnd(seed, i), y = a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, paper = rnd(seed + 5, i) < 0.2 ? CREAM : RED;
    s.at([a[0] + (b[0] - a[0]) * t, y - 0.06 - z * 0.9, a[2] + (b[2] - a[2]) * t], 90 * rnd(i, seed), () => {
      turned(s, [0, 0, 0], [[z * 0.45, -z * 0.8], [z * 0.86, -z * 0.45], [z, 0], [z * 0.86, z * 0.45], [z * 0.45, z * 0.8]], paper, 11); for (const y1 of [-z * 0.86, z * 0.78]) can(s, [0, y1, 0], z * 0.47, z * 0.09, GILT, 9);
      s.tube([[0, z * 0.85, 0], [0, z * 0.9 + 0.06, 0]], 0.004, STEEL, 3); s.tube([[0, -z * 0.85, 0], [0, -z * 1.75, 0]], 0.011, RED, 4);
    }); }
}
/** an umbrella stands in a tin full of cement, or its edge would be in one's eyes */
const FOOT = 0.44, UMBRELLA = { x: -2.4, z: -12.55 } as const, tin = (s: Shape, x: number, z: number): void => { can(s, [x, Y, z], 0.21, FOOT, { scan: 'metal-green', tint: [1.2, 0.75, 0.5], grime: 0.8, wet: 0.2 }, 16, P.cast); };

/** what is eaten: the bowls and plates of four, tea, and the dishes in the middle. Drawn at the middle of a table's top */
function meal(s: Shape): void {
  const glaze = flat([0.05, 0.12, 0.22], { wet: 0.95 }), clay = flat([0.17, 0.06, 0.03], { wet: 0.55 }), stick = flat([0.3, 0.11, 0.045], { wet: 0.4 }), rice = flat([0.72, 0.7, 0.62]), plate = (x: number, z: number, q: number): void => turned(s, [x, 0, z], [[q * 0.5, 0], [q * 0.62, 0.012], [q, 0.028], [q * 0.97, 0.032], [q * 0.6, 0.016], [0, 0.014]], CHINA, 18, { paints: [CHINA, CHINA, glaze, CHINA, CHINA] });
  const place = (x: number, z: number, turn: number, full: boolean): void => s.at([x, 0, z], turn, () => { bowl(s, [0, 0, 0], 0.062, 0.055, CHINA, CHINA, 16); if (full) soft(s, [0, 0.034, 0], [0.1, 0.034, 0.1], rice, 3, 10, 2.2); bowl(s, [0.15, 0, -0.03], 0.032, 0.045, glaze, CHINA, 12); s.tube([[0.09, 0.004, 0.11], [0.098, 0.006, -0.12]], 0.0035, stick, 5); s.tube([[0.102, 0.004, 0.11], [0.106, 0.006, -0.12]], 0.0035, stick, 5); });
  place(0.2, 0.44, 180, true); place(0.93, 0.08, 90, true); place(-0.93, -0.1, -90, false); place(-0.05, -0.45, 0, true);
  const lumps = (x: number, z: number, n: number, reach: number, size: V3, all: readonly RGB[], wet: number): void => { const r = dice(Math.round(x * 100) * 7 + Math.round(z * 100) + 900); for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.4) / n) * reach, up = 0.016 + 0.02 * (1 - d / reach) * 1.6; soft(s, [x + Math.cos(a) * d, up, z + Math.sin(a) * d], [size[0] * between(r, 0.8, 1.2), size[1], size[2] * between(r, 0.8, 1.2)], flat(all[i % all.length]!, { wet }), i, 7); } };
  plate(-0.42, 0.12, 0.15); lumps(-0.42, 0.12, 16, 0.095, [0.045, 0.034, 0.04], [[0.24, 0.055, 0.02], [0.32, 0.09, 0.03], [0.2, 0.04, 0.018]], 0.9);
  plate(0.42, 0.14, 0.15); lumps(0.42, 0.14, 20, 0.1, [0.07, 0.022, 0.028], [[0.04, 0.17, 0.03], [0.07, 0.24, 0.05], [0.28, 0.38, 0.14]], 0.8);
  plate(0.36, -0.3, 0.13); lumps(0.36, -0.3, 7, 0.075, [0.07, 0.05, 0.07], [[0.75, 0.68, 0.54]], 0.1);
  bowl(s, [-0.45, 0, -0.26], 0.13, 0.085, glaze, CHINA, 20); turned(s, [-0.45, 0.062, -0.26], [[0.112, 0], [0, 0.001]], flat([0.4, 0.2, 0.05], { wet: 1 }), 20);
  // the teapot
  s.at([0.02, 0, 0.27], 40, () => { turned(s, [0, 0, 0], [[0.05, 0], [0.078, 0.03], [0.082, 0.065], [0.055, 0.105], [0.05, 0.11], [0.02, 0.122], [0.009, 0.126], [0.014, 0.14], [0, 0.146]], clay, 18); s.tube([[0.07, 0.05, 0], [0.108, 0.07, 0], [0.128, 0.108, 0]], 0.0105, clay, 8, true); s.tube([[-0.066, 0.095, 0], [-0.112, 0.092, 0], [-0.118, 0.055, 0], [-0.076, 0.038, 0]], 0.007, clay, 7); });
}

/** Everything on the roof. `green` and `cloth` belong to the place; what comes back are its things from the catalogue */
export async function roofLook(s: Set4, { green, cloth }: { green: Green; cloth: Green }): Promise<THREE.Object3D[]> {
  const { shape } = s, r = dice(4417), T = TABLE, solid = (x: number, z: number, hx: number, hz: number, high: number, y = 0): void => s.box(x - hx, x + hx, Y + y, Y + y + high, z - hz, z + hz, P.wood, { unseen: true, clear: true });
  const thing = (name: string, x: number, z: number, turn: number, y = 0): void => { const l = LOOKS.find((q) => q.name === name); if (!l) throw new Error(`no thing is called ${name}`); shape.at([x, Y + y, z], turn, () => l.draw(shape, dice(Math.round(x * 13 + z * 7) + 500), sizeOf(l))); };
  tar(shape);

  // ---- the parapet, with a gap where he runs, and low between the corners of the front
  parapet(s, -HALF, HALF, BACK, BACK + 0.3); parapet(s, -HALF, -HALF + 0.3, BACK + 0.3, 0); parapet(s, HALF - 0.3, HALF, BACK + 0.3, 0);
  for (const e of [-1, 1]) { const at = (a: number, b: number): [number, number] => (e < 0 ? [-b, -a] : [a, b]); parapet(s, ...at(9.2, HALF - 0.3), -0.3, 0); parapet(s, ...at(3.6, 9.2), -0.3, 0, 0.2); }
  for (const [x, z, t, w] of [[-13.7, -10.4, 90, 1.3], [-13.7, -18.6, 90, 0.9], [13.7, -13.2, -90, 1.2], [-3.4, -23.7, 0, 1.5], [7, -23.7, 0, 1], [13.7, -20.8, -90, 0.8]] as const) bare(shape, [x, Y, z], t, w, x + z);
  // its pipes: water from the tanks round to the stair, and an old one of iron along the other side
  const RUST: Paint = { scan: 'metal-flaking', tint: [0.9, 0.8, 0.7], grime: 0.8, wet: 0.2 }, LEAD: Paint = { scan: 'metal-green', tint: [1.5, 1.4, 1.2], grime: 0.8, wet: 0.2 };
  shape.tube([[-13.56, Y + 0.16, -1.2], [-13.56, Y + 0.16, -12], [-13.56, Y + 0.16, -23.4], [-9.8, Y + 0.16, -23.56]], 0.045, LEAD, 8); shape.tube([[13.55, Y + 0.3, -1], [13.55, Y + 0.3, -12], [13.55, Y + 0.3, -23]], 0.06, RUST, 8); for (let z = -2.5; z > -23; z -= 2.9) { shape.box([13.46, Y + 0.02, z - 0.03], [13.7, Y + 0.38, z + 0.03], RUST); shape.box([-13.7, Y + 0.02, z - 0.03], [-13.48, Y + 0.23, z + 0.03], RUST); }

  // ---- the table, its food and its stools
  shape.at([T.x, Y, T.z], 0, () => { worn(shape, [-T.hx, T.high - 0.05, -T.hz], [T.hx, T.high, T.hz], WOOD, BARE, 0.014); legs(shape, T.hx * 1.9, T.hz * 1.84, T.high - 0.05, 0.065, WOOD, { rungs: 0.14 }); shape.at([0, T.high, 0], 0, () => meal(shape)); }); solid(T.x, T.z, T.hx, T.hz, T.high);
  // ---- the second one, under its umbrella
  const Q = { x: 7.5, z: -12.6, high: 0.821 } as const; solid(Q.x, Q.z, 0.5, 0.5, Q.high); tin(shape, 8.35, -11.75); solid(8.35, -11.75, 0.2, 0.2, 1.5); tin(shape, UMBRELLA.x, UMBRELLA.z); solid(UMBRELLA.x, UMBRELLA.z, 0.18, 0.18, 1.5);

  // ---- vegetable beds: boxes of old boards, earth, and cabbages in rows
  const EARTH: Paint = { scan: 'rock-dark', tint: [0.62, 0.44, 0.32], grime: 0.9, wet: 0.25 }, BEDS = [[-8.5, -7, -7.3, -1.3], [-5.9, -4.5, -6.5, -1.1]] as const, heads: [number, number, number][] = [];
  for (const [x0, x1, z0, z1] of BEDS) {
    for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.05], [x0, x1, z1 - 0.05, z1], [x0, x0 + 0.05, z0, z1], [x1 - 0.05, x1, z0, z1]] as const) shape.box([a, Y, c], [b, Y + 0.34, d], { ...P.planks, tint: [0.8, 0.68, 0.56] }, { bevel: 0.008 });
    for (const x of [x0 - 0.02, x1 - 0.03]) for (let z = z0; z < z1; z += (z1 - z0 - 0.06) / 3) shape.box([x, Y, z], [x + 0.05, Y + 0.4, z + 0.06], P.wood);
    shape.box([x0 + 0.05, Y + 0.1, z0 + 0.05], [x1 - 0.05, Y + 0.28, z1 - 0.05], EARTH, { skip: 'xXyzZ' }); solid((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0.36);
    // (ridges, or the cabbages stand on a table)
    for (let i = 0; i < 4; i++) { const x = x0 + 0.2 + (i * (x1 - x0 - 0.4)) / 3; shape.tube([[x, Y + 0.26, z0 + 0.08], [x, Y + 0.275, (z0 + z1) / 2], [x, Y + 0.26, z1 - 0.08]], 0.08, EARTH, 7); for (let z = z0 + 0.25; z < z1 - 0.2; z += 0.33) if (r() > 0.08) heads.push([x + between(r, -0.03, 0.03), z + between(r, -0.05, 0.05), r()]); }
  }
  // (every third row has gone to seed: big leaves)
  heads.forEach(([x, z, k], i) => { if (i % 5 === 2) green.at([x, Y + 0.3, z], 360 * k, () => leafPot(green, null, { seed: i, near: 0, size: 0.36 + 0.14 * k, pot: false })); });
  // sticks with beans on them, at the far end of the first bed
  for (const x of [-8.35, -7.15]) for (const z of [-7.1, -6.1, -5.1]) shape.tube([[x, Y + 0.2, z], [-7.75, Y + 1.85, z + 0.05]], 0.012, BARE, 5); shape.tube([[-7.75, Y + 1.82, -7.3], [-7.75, Y + 1.82, -4.9]], 0.013, BARE, 5);
  green.at([-7.3, Y + 1.75, -6.1], 90, () => climber(green, { seed: 5, near: 0, wide: 2.1, drop: 1.35, out: 0.3, crown: 0.16, loose: 0.6 }));

  // ---- washing: two lines along the left, and one before the back wall
  const post = (x: number, z: number, high = 2.25): void => { shape.tube([[x, Y, z], [x, Y + high, z]], 0.032, P.iron, 8, true); can(shape, [x, Y, z], 0.13, 0.09, P.cast, 10); solid(x, z, 0.06, 0.06, high); }, whites: readonly Piece[] = ['sheet', 'shirt', 'dress', 'towel', 'check'], work: readonly Piece[] = ['shirt', 'trousers', 'vest', 'quilt', 'black', 'blouse'];
  for (const [x, z0, z1, only, seed] of [[-9.7, -8.7, -1.3, whites, 3], [-10.9, -9.2, -1.7, work, 8]] as const) { post(x, z0); post(x, z1); line(cloth, shape, [x, Y + 2.2, z0], [x, Y + 2.2, z1], { seed, near: 1, only }); }
  post(-5, -20.6); post(2.6, -20.6); line(cloth, shape, [-5, Y + 2.2, -20.6], [2.6, Y + 2.2, -20.6], { seed: 12, near: 1 });

  // ---- pots along the parapet, at its foot and on it, and what climbs over it
  for (const e of [-1, 1]) for (let z = -22.6; z < -10.2; z += between(r, 0.75, 1.7)) { const on = r() < 0.4, x = e * (on ? 13.84 : between(r, 13, 13.25)), k = r(); if (e > 0 && z > -18.8 && z < -15.4 && !on) continue; shape.at([x, Y + (on ? 1 : 0), z], 360 * k, () => green.at([x, Y + (on ? 1 : 0), z], 360 * k, () => (k < 0.2 ? bougainvillea : leafPot)(green, shape, { seed: Math.floor(k * 900), near: k < 0.2 ? 0 : 1, size: on ? 0.42 + 0.15 * k : 0.6 + 0.5 * k }))); }
  for (const [x, z, k] of [[-8.2, -0.62, 0.42], [-4.4, -0.6, 0.36], [4.5, -0.62, 0.45], [5.4, -0.7, 0.4], [7.7, -0.65, 0.46], [8.5, -1.2, 0.6], [5.35, -8.55, 0.85], [5.4, -7.75, 0.55], [9.6, -2.3, 0.7], [11, -2.2, 0.9], [-12.9, -0.9, 0.8], [-6.6, -0.75, 0.38]] as const) shape.at([x, Y, z], 40 * x, () => green.at([x, Y, z], 40 * x, () => leafPot(green, shape, { seed: Math.round(-z * 100 + x * 10), near: 1, size: k })));
  for (const [x, z, k] of [[5.45, -3.25, 1.05], [3.9, -15.6, 0.9], [-12.8, -9.9, 1]] as const) shape.at([x, Y, z], 0, () => green.at([x, Y, z], 0, () => bougainvillea(green, shape, { seed: Math.round(x * 10) + 200, near: 1, size: k })));
  for (const [x, y, z, t, wide, drop, flowers, seed] of [[5.6, 3.15, -8.05, -90, 2, 1.5, 0.5, 21], [9.4, 3.15, -2.6, 0, 4, 0.9, 0, 33], [12, 3.15, -9.4, 180, 2, 1, 0.3, 14], [-13.68, 1, -13.2, 90, 3.4, 0.85, 0, 7], [2.5, 1, -23.68, 0, 5, 0.85, 0.55, 26], [13.68, 1, -11.4, -90, 2, 0.8, 0.4, 41]] as const) green.at([x, Y + y, z], t, () => climber(green, { seed, near: seed === 21 ? 1 : 0, wide, drop, flowers, out: 0.34, crown: 0.28 }));

  // ---- the flat's two walls that one sees: its door, cloth over the window with the lamp, and a kitchen under an awning on the side of the table
  shape.at([5.85, Y, -4.2], -90, () => door(shape, { open: false, tint: [1.5, 0.75, 0.5] })); shape.at([5.98, Y + 2.72, -6], -90, () => awning(shape, { wide: 1.9, out: 0.75, drop: 0.32, tint: [1, 0.62, 0.24] }));
  shape.at([8.1, Y, -9.02], 180, () => pane(shape, { at: [0, 1.05], wide: 1.1, tall: 1, lit: 0.15, room: 5, sill: true, cage: true })); shape.at([9.4, Y + 2.85, -9.02], 180, () => awning(shape, { wide: 4.4, out: 1.35, drop: 0.42, tint: [0.85, 0.3, 0.22] })); shape.at([12.5, Y + 1.7, -9.02], 180, () => cooler(shape));
  shape.tube([[6.12, Y, -9.07], [6.12, Y + 2.9, -9.07]], 0.05, LEAD, 8); shape.tube([[5.93, Y, -8.72], [5.93, Y + 1.5, -8.72], [5.93, Y + 3, -8.72]], 0.035, RUST, 7); wire(shape, [5.95, Y + 2.85, -8.7], [5.95, Y + 2.85, -3.1], 0.06, 0.011);

  // ---- lanterns from post to post round the table and over to the flat
  const A: V3 = [-4.3, Y + 3.1, -18.9], B: V3 = [4.3, Y + 3.1, -18.9], C: V3 = [-4.3, Y + 3.1, -9.9], D: V3 = [5.65, Y + 3.25, -9.3];
  for (const [x, , z] of [A, B, C]) { shape.tube([[x, Y, z], [x, Y + 3.18, z]], 0.035, BARE, 8, true); can(shape, [x, Y, z], 0.17, 0.24, { scan: 'metal-green', tint: [1.1, 0.6, 0.4], grime: 0.8 }, 12, P.cast); solid(x, z, 0.12, 0.12, 2.6); }
  lanterns(shape, A, B, 0.42, 1); lanterns(shape, A, C, 0.3, 2); lanterns(shape, B, D, 0.35, 3); lanterns(shape, C, D, 0.45, 4); wire(shape, [5.65, Y + 3, -9.4], [13.7, Y + 2.2, -17], 0.5, 0.012); wire(shape, [-8.5, Y + 2.9, -20.2], A, 0.4, 0.012);

  // ---- what lies about
  thing('blue water drum', -6.4, -7.6, 20); solid(-6.4, -7.6, 0.3, 0.3, 0.9); thing('zinc pail', -6.5, -4.4, 60); thing('plastic bucket and cloth', -9.05, -8.3, 10); thing('soy jars', 12.4, -12.6, -60); solid(12.4, -12.6, 0.25, 0.25, 0.8); thing('fruit crate', 9.7, -14.4, 25); thing('fruit crate', 9.75, -14.38, 12, 0.5); solid(9.7, -14.4, 0.35, 0.3, 1); thing('bottle crate', 6.3, -14.1, -15); thing('zinc pail', 4.6, -10.9, 0);
  shape.at([-4.55, Y + 0.02, -13.2], 100, () => slippers(shape, dice(9))); shape.at([-6.35, Y + 0.02, -6.75], -30, () => slippers(shape, dice(17)));
  // (a game that somebody will go on with, noodles and orange peel in the sun)
  thing('mah-jong table', -6.4, -17.4, 14); solid(-6.4, -17.4, 0.45, 0.45, 0.76); for (const [x, z, t] of [[-6.6, -16.5, 0], [-5.5, -17.6, 80], [-7.35, -17.2, 100]] as const) thing('bamboo stool', x, z, t); thing('noodle drying rack', 9.6, -16.9, 25); solid(9.6, -16.9, 0.5, 0.4, 1.4);
  thing('rice sacks', 4.5, -17.3, -30); solid(4.5, -17.3, 0.45, 0.4, 0.6); thing('tea chests', -11.8, -12.4, 80); solid(-11.8, -12.4, 0.3, 0.4, 0.9); thing('oil drum', 4.2, -21.8, 0); solid(4.2, -21.8, 0.3, 0.3, 0.9); thing('taped cartons', 10.6, -10.4, 170); solid(10.6, -10.4, 0.4, 0.28, 0.9);
  for (const [x, z, q, c] of [[-4.15, -8.8, 0.42, [0.62, 0.2, 0.02]], [-4.05, -7.8, 0.38, [0.55, 0.14, 0.015]], [-5, -9.35, 0.36, [0.36, 0.26, 0.1]], [4.35, -14.1, 0.4, [0.62, 0.2, 0.02]]] as const) { can(shape, [x, Y + 0.03, z], q, 0.035, BASKET, 22); shape.at([x, Y + 0.062, z], 0, () => { for (let i = 0; i < 46; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 46) * q * 0.86, k = between(r, 0.7, 1.25); soft(shape, [Math.cos(a) * d, 0, Math.sin(a) * d], [0.07 * k, 0.012, 0.045], flat([c[0] * k, c[1] * k, c[2] * k]), i, 5); } }); }
  // a hose from the drum to the beds
  shape.tube([[-6.4, Y + 0.55, -7.25], [-6.45, Y + 0.05, -6.95], [-6.7, Y + 0.035, -5.9], [-6.3, Y + 0.035, -5.1], [-6.75, Y + 0.035, -3.8], [-6.2, Y + 0.035, -2.9], [-6.1, Y + 0.42, -2.6], [-5.6, Y + 0.33, -2.5]], 0.014, flat([0.28, 0.05, 0.03], { wet: 0.4 }), 6);

  const homes: readonly (readonly [HomesName, number, number, number, number, number, number])[] = [['water-tank', -12.75, -4.4, 90, 0.6, 1.1, 1.5], ['water-tank', -12.75, -7.1, 90, 0.6, 1.1, 1.5], ['pigeon-house', -7.3, -10, 60, 0.7, 0.8, 1.1], ['aerial', -12.7, -15.4, 70, 0.2, 0.2, 1.7], ['sofa', -5.5, -13.6, 78, 0.5, 1.1, 0.8], ['bird-cages', 5.1, -10.3, 200, 0.4, 0.4, 1.6], ['cart', 11.6, -14.6, 40, 0.5, 0.5, 0.9], ['house-chest', 9, -9.75, 5, 0.4, 0.3, 0.6], ['wardrobe', 11.2, -9.55, 180, 0.55, 0.3, 1.6]];
  const heavy: readonly (readonly [RoofName, number, number, number, number, number, number])[] = [['stair-house', -8.6, -21.2, 0, 1.65, 1.68, 2.9], ['cistern', 12.7, -16.4, -70, 0.5, 0.5, 1.4], ['cistern', 12.7, -17.7, -110, 0.5, 0.5, 1.4], ['chimney', 5.4, -20.4, 0, 0.45, 0.42, 1.4], ['vent-cowl', 8, -18.6, -25, 0.55, 0.35, 0.8], ['duct-bend', 9.4, -22.4, 0, 1.26, 0.35, 1.2], ['turbine', 12.5, -21.2, 0, 0.3, 0.3, 1]];
  for (const [, x, z, , hx, hz, high] of [...homes, ...heavy]) solid(x, z, hx, hz, high);
  const kept = await Promise.all([
    from<HomesName>(openHomes, (put) => {
      for (const [name, x, z, t] of homes) put(name, [x, Y, z], t); put('aerial', [9.6, Y + 3.15, -5], 35); put('newspapers', [T.x + 0.8, Y + T.high, T.z - 0.36], 24); put('square-table', [Q.x, Y, Q.z], 12); put('wood-stool', [SEATS.fong.x, Y, SEATS.fong.z], 0); put('wood-stool', [6.6, Y, -13.1], 70); put('radio', [Q.x - 0.25, Y + Q.high, Q.z + 0.28], 200); put('rice-cooker', [-0.78, Y + T.high, T.z + 0.38], 160);
      for (const [x, y, z, t] of [[-6.1, 0.012, -8.7, 40], [-5.4, 0.012, -9.3, 200], [-6.2, 0.012, -9.2, 120], [-13.85, 1, -6, 80], [-13.85, 1, -6.5, 100], [8, 3.15, -8.9, 190], [8.6, 3.15, -9, 170], [-5.4, 0.2, -0.15, 10], [6.4, 0.2, -0.15, -30], [-10.2, 1, -23.85, 20]] as const) put('pigeon', [x, Y + y, z], t);
    }),
    from<PropName>(openProps, (put) => {
      // at the table: two of its stools have somebody on them, one waits for him
      for (const [x, z, t, c] of [[SEATS.fei.x, SEATS.fei.z, 4, undefined], [SEATS.yun.x, SEATS.yun.z, -7, 'blue'], [-0.95, -14.05, 20, undefined], [8.35, -12.9, -14, undefined], [7.2, -11.7, 30, 'green'], [-5, -8.2, 15, 'blue']] as const) put('stool', [x, Y, z], t, c); put('folding-chair', [7.75, Y, -13.55], 8); put('folding-chair', [-4.1, Y, -14.9], 40);
      const top = Y + T.high; put('steamer', [0.05, top, T.z + 0.02], 180); put('steamer', [-0.2, top, T.z - 0.08], 150); put('steamer', [0.62, top, T.z - 0.32], 210); put('pears', [0.72, top, T.z + 0.34], 190);
      put('soup-boiler', [Q.x + 0.12, Y + Q.high, Q.z - 0.12], 190); put('sugar-fruit', [Q.x - 0.3, Y + Q.high, Q.z - 0.28], 170); put('pak-choi', [6.45, Y + 0.02, -11.6], 160); put('carrots', [9.72, Y + 1, -14.4], 200); put('herbs', [-6.6, Y + 0.02, -3.1], 100); put('napa', [6.4, Y + 0.02, -12.15], 30);
      heads.forEach(([x, z, k], i) => { if (i % 5 !== 2) put(i % 11 < 7 ? 'bok-choy' : 'napa', [x, Y + 0.29, z], 360 * k, undefined, 0); });
    }),
    from<RoofName>(openRoofs, (put) => { for (const [name, x, z, t] of heavy) put(name, [x, Y, z], t); put('tea-umbrella', [8.35, Y + FOOT - 0.04, -11.75], 20); put('tea-umbrella', [UMBRELLA.x, Y + FOOT - 0.04, UMBRELLA.z], 0); }),
  ]);
  return kept.flat();
}

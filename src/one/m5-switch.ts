// The switch hall of mission 5: the gallery with its cables, the bridge over the pit, the gate, and the long hall with its live rows. The city has no floor for it, so it is a
// closed place of the story's own behind Hum Street's south door (src/zone/stories/inside.ts), drawn and solid only while he is in it.
//
// Metres, y up; he goes along -z.
import * as THREE from 'three/webgpu';
import type { Game } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import type { BoxCol } from '../core/physics';
import type { Fight } from '../combat/fight';
import { GridNav } from '../foes/nav';
import { steamMesh, type Steam } from '../look/parts/steam';
import { dice } from '../look/stand/street';
import type { V3 } from '../look/parts/shape';
import { uniform } from '../look/tsl';
import { Set4 } from '../look/hall/build';
import { P, type Paint, type Shape } from '../look/hall/paints';
import { SCALE, signs, type Hung } from '../look/hall/station-signs';
import { Inside, type Lamp } from '../zone/stories/inside';
import type { Tools } from '../zone/stories/story';
import { AtDoor } from './m3/where';
import { IN_THE_HALL, stand } from './m5-props';
import { END, SWITCH, SWITCH_MARKS, TUNNEL } from './m5-where';
import { HALL } from './m5-wu';

const PI = Math.PI;
const flat = (r: number, g: number, b: number, glow = 0): Paint => ({ scan: 'plain', tint: [r, g, b], glow });
const dyed = (c: readonly [number, number, number], glow = 0): Paint => flat(c[0], c[1], c[2], glow);
const WARM = [1, 0.72, 0.42] as const, COLD = [0.72, 0.86, 1] as const;
const CABINET: Paint = { scan: 'metal-sheet', tint: [0.42, 0.45, 0.47], grime: 0.5 }, YELLOW = flat(0.72, 0.5, 0.04), PAPER = flat(0.72, 0.68, 0.58), BRASS: Paint = { scan: 'plain', tint: [0.62, 0.4, 0.14], metal: 1, wet: 0.7 };
/** soft noise, 64 x 64, that goes on over its edges: what tears the steam */
function clouds(): THREE.Texture {
  const n = 64, d = new Uint8Array(n * n * 4), r = dice(57), at = [4, 8, 16].map((g) => ({ g, v: Array.from({ length: g * g * 2 }, () => r()) }));
  const soft = (k: number): number => k * k * (3 - 2 * k), one = ({ g, v }: (typeof at)[number], x: number, y: number, c: number): number => { const a = (x / n) * g, b = (y / n) * g, i = Math.floor(a), j = Math.floor(b), u = soft(a - i), w = soft(b - j), q = (p: number, o: number): number => v[((o % g) * g + (p % g)) * 2 + c]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; for (const c of [0, 1]) d[i + c] = 255 * (0.5 * one(at[0], x, y, c) + 0.3 * one(at[1], x, y, c) + 0.2 * one(at[2], x, y, c)); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** the steam of the hall: its clock (s), and how much light there is to see it by (1 her lamps, 0 none) */
export const STEAM = { time: { value: 0 }, light: { value: 1 } };

/** all that is built of it, the things that hang in it, and what is still to come of it */
function built(s: Set4): () => Promise<THREE.Object3D[]> {
  const { shape } = s, r = dice(52), { hx } = HALL;
  // the gallery, cables on both walls
  s.floor(-2, 2, 0, 10, 34, P.iron, 0.4); s.box(-2.4, -2, 0, 3.2, 10, 34, P.stone); s.box(2, 2.4, 0, 3.2, 10, 34, P.stone); s.box(-2.4, 2.4, 3.2, 3.5, 10, 34, P.stone); s.box(-2.4, 2.4, 0, 3.2, 34, 34.4, P.stone);
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) shape.tube([[side * 1.9, 0.6 + i * 0.32, 33.8], [side * 1.86, 0.55 + i * 0.32, 22], [side * 1.9, 0.6 + i * 0.32, 10]], 0.06 + 0.03 * (i % 3), P.black); for (const z of [31, 24, 17, 11.5]) s.lamp([0, 3, z], WARM, 4, 7);
  // the pit, and the bridge over it
  /* (its floor is only drawn: nothing catches him there, and the page puts him back on the bridge) */ shape.box([-14, -15, -12], [14, -14, 10], P.dark); s.box(-14.5, -14, -15, 14, -15, 10, P.stone); s.box(14, 14.5, -15, 14, -15, 10, P.stone); s.box(-14, -2.4, -15, 14, 10, 10.5, P.stone); s.box(2.4, 14, -15, 14, 10, 10.5, P.stone); s.box(-2.4, 2.4, 3.5, 14, 10, 10.5, P.stone); s.box(-2.4, 2.4, -15, -0.4, 10, 10.5, P.stone);
  s.box(-14.5, 14.5, 14, 14.5, -15.4, 10.5, P.dark); s.box(-14.5, 14.5, 9, 14, -15.4, -15, P.stone); for (const z of [7.5, 1.5, -5]) { shape.tube([[-0.9, 14, z], [-0.9, 5.4, z]], 0.02, P.black); s.lamp([-0.9, 5.2, z], WARM, 20, 15); } for (const x of [-9, 9]) for (const y of [2, 8]) s.lamp([x, y, -11.6], COLD, 14, 14); s.lamp([1.7, 3.3, -11.8], WARM, 9, 8);
  s.floor(-4, 4, 0, 5, 10, P.iron, 0.4); s.floor(-2.2, 2.2, 0, -12, 5, P.iron, 0.35); for (const x of [-2.15, 2.15]) for (const y of [0.55, 1.05]) shape.tube([[x, y, 5], [x, y, -12]], 0.03, P.iron); for (const x of [-2.15, 2.15]) for (let z = 5; z > -12; z -= 2.1) shape.box([x - 0.03, 0, z - 0.03], [x + 0.03, 1.05, z + 0.03], P.iron);
  // cover on it, and the post with the lock
  for (const [a, b, c, d] of [[0.5, 2, 0.8, 1.3], [-2, -0.5, -5.6, -5.1]]) s.box(a, b, 0, 2.2, c, d, CABINET, { bevel: 0.03 }); s.box(1.85, 2.1, 0, 1.5, -8.7, -8.3, CABINET); shape.box([1.78, 1.05, -8.62], [1.86, 1.35, -8.38], BRASS);
  // the gatehouse
  for (const [a, b, c, d] of [[-14, -1.3, -15, 4.5], [1.3, 14, -15, 4.5], [-1.3, 1.3, 3, 4.5], [-1.3, 1.3, -15, -1]]) s.box(a, b, c, d, -15, -12, P.stone); s.floor(-1.3, 1.3, 0, -15, -12, P.iron, 1); s.box(-14, 14, 4.5, 4.52, -15, -12, P.iron, { tone: 'pass' }); s.lamp([-1.9, 3.6, -11.8], COLD, 9, 9);
  // the hall: cabinets up into the dark, and between the last of them the end wall
  const W = 6.4, TOP = 9; s.floor(-W, W, 0, -56, -15, P.paving, 0.6); s.box(-W - 0.4, -W, 0, TOP, -56, -15, P.stone); s.box(W, W + 0.4, 0, TOP, -56, -15, P.stone); s.box(-W, W, TOP, TOP + 0.4, -56, -15, P.dark); s.box(-14, -W, 4.5, TOP, -15.4, -15, P.stone); s.box(W, 14, 4.5, TOP, -15.4, -15, P.stone); s.box(-W, W, 4.5, TOP, -15.3, -15, P.stone);
  // tall cabinets shoulder to shoulder, each with its door, its slits, a small dial and its lamps; porcelain on top, and from there a cable up to the tray
  const CREAM: Paint = { scan: 'plain', tint: [0.72, 0.7, 0.62], wet: 0.8 }, DARK = flat(0.012, 0.013, 0.015), coats: readonly Paint[] = [[0.2, 0.27, 0.25], [0.25, 0.28, 0.29], [0.17, 0.23, 0.25]].map((tint): Paint => ({ scan: 'metal-flaking', tint: tint as [number, number, number], wet: 0.45, grime: 0.55 }));
  for (const side of [-1, 1]) for (let z = -16.2, n = 0; z > -52; z -= 1.62, n++) {
    const a = side * (hx + 0.15), b = side * W, high = n % 5 === 3 ? 3.9 : 3.1 + 0.25 * (n % 3), out = (d: number): number => a - side * d, bit = (d0: number, d1: number, y0: number, y1: number, z0: number, z1: number, paint: Paint): void => { const p = out(d0), q = out(d1); shape.box([Math.min(p, q), y0, z0], [Math.max(p, q), y1, z1], paint); };
    s.box(Math.min(a, b), Math.max(a, b), 0, high, z - 1.52, z, coats[(n * 2 + (side > 0 ? 1 : 0)) % 3], { bevel: 0.03 }); bit(0, 0.05, 0, 0.22, z - 1.52, z, DARK);
    bit(0, 0.045, 0.32, high - 0.85, z - 1.4, z - 0.12, coats[(n + 1) % 3]); bit(0.045, 0.1, 1.2, 1.42, z - 0.3, z - 0.24, BRASS); for (let k = 0; k < 5; k++) bit(0.045, 0.055, 0.5 + k * 0.09, 0.545 + k * 0.09, z - 1.22, z - 0.3, DARK);
    const y = high - 0.5, zd = z - 0.42; shape.tube([[a, y, zd], [out(0.07), y, zd]], 0.17, BRASS, 16, true); shape.tube([[out(0.07), y, zd], [out(0.075), y, zd]], 0.14, PAPER, 16, true); bit(0.076, 0.08, y, y + 0.11, zd - 0.008, zd + 0.008, DARK);
    for (let k = 0; k < 3; k++) if (r() < 0.75) bit(0, 0.035, y - 0.03, y + 0.03, z - 0.86 - k * 0.2, z - 0.8 - k * 0.2, dyed(r() < 0.6 ? [0.1, 0.9, 0.3] : [1, 0.42, 0.05], 0.7));
    for (const dz of [0.35, 0.78, 1.2]) { const x = side * (hx + 0.7); for (let k = 0; k < 4; k++) shape.tube([[x, high + 0.02 + k * 0.1, z - dz], [x, high + 0.08 + k * 0.1, z - dz]], k % 2 ? 0.07 : 0.12, CREAM, 12, true); }
    const x = side * (hx + 0.7), fat = 0.055 + 0.02 * (n % 3); shape.tube([[x, high + 0.42, z - 0.78], [x + side * 0.1, high + 0.95, z - 0.8], [side * (hx + 0.35), 5.35, z - 0.95 - 0.4 * r()]], fat, P.black);
  }
  // the trays the cables lie in, thick as arms, on both sides; and over them a walk of iron, with two ways across
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) { const x = side * (hx - 0.05 + k * 0.2), sag = (z: number): number => 5.42 + 0.03 * Math.sin(z * 1.7 + k); shape.tube([-16, -21, -26, -31, -36, -41, -46, -52.6].map((z): [number, number, number] => [x, sag(z), z]), 0.075 + 0.02 * (k % 2), P.black); }
    for (let z = -18; z > -52; z -= 3.24) { shape.box([Math.min(side * (hx - 0.25), side * W), 5.24, z - 0.05], [Math.max(side * (hx - 0.25), side * W), 5.32, z + 0.05], P.iron); shape.box([side * (hx - 0.2) - 0.03, 5.3, z - 0.03], [side * (hx - 0.2) + 0.03, TOP, z + 0.03], P.iron); }
    s.box(Math.min(side * 4.9, side * W), Math.max(side * 4.9, side * W), 6.1, 6.18, -52.6, -15.6, P.iron); for (const y of [6.7, 7.2]) shape.tube([[side * 4.92, y, -15.6], [side * 4.92, y, -52.6]], 0.025, P.iron);
  }
  for (const z of [-24.5, -39.5]) { s.box(-4.9, 4.9, 6.1, 6.18, z - 0.55, z + 0.55, P.iron); for (const e of [-0.55, 0.55]) for (const y of [6.7, 7.2]) shape.tube([[-4.9, y, z + e], [4.9, y, z + e]], 0.025, P.iron); for (const x of [-4.2, 4.2]) shape.box([x - 0.05, 6.18, z - 0.05], [x + 0.05, TOP, z + 0.05], P.iron); }
  // black rubber down the middle, and an iron lid over the trench on either side of it
  for (const z of [-17.9, -24.5, -29.5, -34.5, -39.5, -44.75, -50.4]) { const l = z === -17.9 ? 2.4 : 1.55; shape.box([-1.15, 0, z - l], [1.15, 0.014, z + l], { scan: 'plain', tint: [0.02, 0.021, 0.023], wet: 0.35, grime: 0.6 }); } for (const x of [-3.3, 3.3]) shape.box([x - 0.35, 0, -52.6], [x + 0.35, 0.01, -15.6], { ...P.iron, tint: [0.3, 0.3, 0.32] });
  s.box(-W, W, 0, TOP, -56, END - 0.4, P.stone); for (const z of [-19.5, -29.5, -34.5, -44.8, -50.5]) for (const x of [-2.2, 2.2]) { shape.tube([[x, TOP, z], [x, 5.5, z]], 0.012, P.black); shape.tube([[x, 5.52, z], [x, 5.42, z]], 0.3, CABINET, 16, true); s.lamp([x, 5.3, z], [1, 0.86, 0.66], 13, 10); } for (const z of [-24.5, -39.5]) for (const x of [-2.2, 2.2]) s.lamp([x, 5.95, z], [1, 0.86, 0.66], 13, 10);
  // whoever reads the dials needs light on them: an enamel lamp on an arm over every third cabinet, and two in brass on the board, the brightest place in the hall
  const over = (x: number, y: number, z: number, dx: number, dz: number, paint: Paint, power: number): void => { shape.tube([[x, y, z], [x + dx * 0.5, y + 0.22, z + dz * 0.5], [x + dx, y + 0.16, z + dz]], 0.018, paint, 8); shape.tube([[x + dx, y + 0.17, z + dz], [x + dx, y + 0.1, z + dz]], 0.06, paint, 14, true); shape.tube([[x + dx, y + 0.1, z + dz], [x + dx, y + 0.04, z + dz]], 0.15, paint, 18, true); s.lamp([x + dx, y - 0.02, z + dz], [1, 0.84, 0.6], power, 5.5); };
  for (const side of [-1, 1]) for (let z = side > 0 ? -18.6 : -21; z > -51; z -= 4.86) over(side * (hx + 0.2), 4.1, z, -side * 0.55, 0, { scan: 'plain', tint: [0.05, 0.13, 0.1], wet: 0.85 }, 5);
  for (const x of [-1.5, 1.5]) over(x, 5.3, END - 0.32, 0, 0.75, BRASS, 9);
  // the main cable, down the middle under the roof and into the box
  shape.tube([[0, 7.6, -15.4], [0.1, 7.3, -30], [0, 7.5, -44], [0, 6.6, -51], [0, 1.7, END + 0.2]], 0.16, P.black); s.box(-0.35, 0.35, 0.8, 1.6, END - 0.4, END + 0.15, { scan: 'plain', tint: [0.3, 0.2, 0.08], metal: 0.3, wet: 0.5 }, { bevel: 0.03 }); shape.box([-0.07, 0.3, END + 0.16], [0.07, 0.95, END + 0.17], PAPER);
  // what it has written, an hour to a line: lamps at breakfast, lamps till nine
  for (let h = 0; h < 24; h++) { const y = 0.92 - h * 0.025, on = h === 7 || (h > 17 && h < 21); shape.box([-0.055, y, END + 0.17], [on ? 0.045 : -0.045, y + (on ? 0.009 : 0.004), END + 0.1715], P.black); }
  // a work lamp on the floor by the box
  s.lamp([1.55, 0.95, END + 0.9], WARM, 6, 6); shape.tube([[1.55, 0, END + 0.9], [1.55, 0.82, END + 0.9]], 0.03, P.iron);
  // the board, a dial for every district; the New Tower's in the middle of it
  s.box(-2.95, 2.95, 2.7, 5.3, END - 0.42, END - 0.32, P.wood); const faces: Hung[] = []; const dial = (x: number, y: number, R: number, turned: number): void => { faces.push({ at: [x, y, END - 0.24], k: 2 * R }); shape.at([x, y, END - 0.3], 0, () => { shape.tube([[0, 0, 0], [0, 0, 0.05]], R, BRASS, 28, true); const a = SCALE.nothing + (SCALE.full - SCALE.nothing) * turned, n = R * 0.78; shape.tube([[-Math.cos(a) * R * 0.15, -Math.sin(a) * R * 0.15, 0.075], [Math.cos(a) * n, Math.sin(a) * n, 0.075]], R * 0.03, flat(0.03, 0.02, 0.02)); }); };
  dial(0, 4, 0.65, 1); const spots = Array.from({ length: 10 }, (_, i): [number, number] => { const k = i % 5; return [(i < 5 ? -1 : 1) * (1.3 + 0.62 * (k >> 1)), k === 4 ? 4 : k % 2 ? 4.72 : 3.35]; }); spots.forEach(([x, y], i) => dial(x, y, 0.27, i === 7 ? 0 : 0.3 + 0.4 * r()));
  const under = (i: number): Hung[] => [{ at: [spots[i][0], spots[i][1] - 0.36, END - 0.31] }], face = hx + 0.09;
  const hung = [signs('dial', faces), signs('plate-new-tower', [{ at: [0, 3.2, END - 0.31] }]), signs('plate-full', [{ at: [0.72, 3.52, END - 0.22] }]), signs('plate-first-station', under(7)), signs('plate-night-market', under(1)), signs('plate-ladder-street', under(5)), signs('plate-ward-9', under(3)),
    signs('rubber', [{ at: [-2.4, 1.5, -15.03], yaw: PI }, { at: [1.75, 1.7, -11.97] }]), signs('line', [-1, 1].flatMap((side) => HALL.rows.map((z): Hung => ({ at: [side * face, 1.55, z + 1.9], yaw: (-side * PI) / 2 })))), signs('work-live', [-1, 1].map((side): Hung => ({ at: [side * face, 1.62, HALL.last + 0.95], yaw: (-side * PI) / 2 }))), signs('work-wet', [{ at: [1.975, 2.65, 26], yaw: -PI / 2 }]), signs('work-washing', [{ at: [-1.975, 2.65, 18.5], yaw: PI / 2 }]),
    signs('danger', [-1, 1].map((side): Hung => ({ at: [side * face, 1.6, HALL.last + 2.2], yaw: (-side * PI) / 2 })))];
  // the boots of those before him, in a row by the door
  for (let i = 0; i < 9; i++) for (const x of [0, 0.13]) shape.box([-3.9 + i * 0.36 + x, 0, -15.62], [-3.8 + i * 0.36 + x, 0.24 + 0.05 * (i % 3), -15.4], flat(0.02 + 0.01 * (i % 2), 0.018, 0.016));
  // the way out: a low door on the right, and a few steps of tunnel
  shape.box([hx - 0.02, 2.48, TUNNEL.z - 0.2], [hx + 0.16, 2.8, TUNNEL.z + 0.2], P.iron, { bevel: 0.02 }); shape.box([hx + 0.1, 0, TUNNEL.z - 0.9], [hx + 0.16, 2.2, TUNNEL.z - 0.8], YELLOW); shape.box([hx + 0.1, 0, TUNNEL.z + 0.8], [hx + 0.16, 2.2, TUNNEL.z + 0.9], YELLOW); shape.box([hx + 0.1, 2.2, TUNNEL.z - 0.9], [hx + 0.16, 2.3, TUNNEL.z + 0.9], YELLOW);
  // steam from the joints at the feet of the cabinets, out of the way of the fight, and from the pit under the bridge
  const leaks: Steam[] = [[1, -19.3], [-1, -27.4], [1, -35.5], [-1, -43.6], [1, -50]].map(([side, z]) => ({ at: [side * (hx - 0.1), 0.15, z], high: 2.6, wide: 0.5, thick: 0.4 })); for (const x of [-3.4, 3.6]) leaks.push({ at: [x, -4, -3], high: 5, wide: 1.1, thick: 0.3 });
  const light = uniform(1), steam = steamMesh(leaks, shape.lamps.slice(), clouds(), undefined, () => light); STEAM.time = steam.time; STEAM.light = light;
  return async () => [...hung, ...(await stand(s, IN_THE_HALL)), steam.mesh];
}

/** one of its lamps, in its own metres */ interface Bulb { at: V3; colour: readonly [number, number, number]; power: number }
/** The ways on its floor, from z to z: the city's own know nothing of it, and whoever has no floor under him counts as lost there, and goes */
export function ways(fight: Fight, from: number, to: number, high: number): GridNav { fight.phys.refreshQueries(); const a = SWITCH.to(5.9, -0.5, from), b = SWITCH.to(-5.9, high, to); return new GridNav(fight.phys, { min: { x: Math.min(a.x, b.x), y: a.y, z: Math.min(a.z, b.z) }, max: { x: Math.max(a.x, b.x), y: b.y, z: Math.max(a.z, b.z) } }); }
/** What burns in it now: her lamps, or none of them; and one more that somebody carries about: a live row in the dark, or a light on the face of whoever speaks */
interface Own { at: Vec; colour: readonly [number, number, number]; power: number }
export interface Burning { /** 1: all her lamps; 0: they are out */ lamps: number; /** a live row */ row: Own | null; /** soft, on a face: before the row, if both want to burn */ face: Own | null }
/** by the game of the place: for its beats */ export const burnsIn = new WeakMap<object, Burning>();
/** four lamps burn in a closed room at once (zone/city/indoors.ts): the three nearest before the lens, and the one of his. Each comes and goes softly, for they change as he walks */
const MANY = 3, SOFT = 2.6, STRONG = 1.5;
export class Switch {
  readonly at: AtDoor; readonly room: Inside; readonly burning: Burning = { lamps: 1, row: null, face: null }; private readonly bulbs: Bulb[] = []; private readonly slots: { of: Bulb | null; k: number }[] = Array.from({ length: MANY }, () => ({ of: null, k: 0 })); private last = 0; /** the glass of her lamps, where it glows */ private readonly lit: THREE.Object3D;
  readonly readies: () => Promise<void>; private made: Promise<void> | null = null;
  constructor(t: Tools, /** the page's game, with this mission's own names */ game: Game) {
    const door = SWITCH, s: { set?: Set4; things?: () => Promise<THREE.Object3D[]> } = {}, glass: { at: V3; colour: readonly [number, number, number] }[] = []; this.at = new AtDoor(game, door, SWITCH_MARKS, { id: 'switch' }); burnsIn.set(this.at.game, this.burning);
    const shell = t.props.add((shape: Shape) => { const set = (s.set = new Set4(shape)); /* (their glass is a thing of its own: it goes out with them) */ set.lamp = (at, colour, power, reach = 9) => { glass.push({ at, colour }); shape.lamp({ at: [at[0], at[1] - 0.18, at[2]], colour, power, reach, kind: 'lamp' }); }; s.things = built(set); /* (its lamps are the room's, and none of the city's list) */ for (const l of shape.lamps.splice(0)) this.bulbs.push({ at: l.at, colour: l.colour, power: l.power }); }, door.at, door.out), of = (k: number, glow: number) => (shape: Shape): void => { for (const { at: [x, y, z], colour } of glass) shape.box([x - 0.09 * k, y - 0.13 * k, z - 0.09 * k], [x + 0.09 * k, y + 0.13 * k, z + 0.09 * k], glow ? flat(...colour, glow) : flat(0.03, 0.03, 0.03), { bevel: 0.04 * k }); }, cold = t.props.add(of(0.96, 0), door.at, door.out), lit = t.props.add(of(1, 0.75), door.at, door.out), things = new THREE.Group(); this.lit = lit; things.visible = false; this.at.group.add(things);
    this.readies = () => (this.made ??= s.things!().then((all) => { if (all.length) things.add(...all); }));
    this.room = new Inside(t, { sunless: true, shows: [shell, things, cold, lit], solids: () => s.set!.solids.map((b): BoxCol => ({ ...b, ...door.to(b.x, b.y, b.z) })), holds: (p) => { const q = door.from(p); return Math.abs(q.x) < 15 && q.z > -57 && q.z < 35 && q.y > -16 && q.y < 15; },
      burns: () => this.lights(t.o.game.camera.position), lamp: () => ({ at: t.o.game.hero.pos, power: 0, reach: 1 }), air: () => { const k = this.burning.lamps, a = 0.012 + 0.05 * k; return { sky: [a, a * 1.02, a * 1.05], ground: [a * 0.7, a * 0.62, a * 0.55] }; } });
  }
  private lights(eye: Vec): Lamp[] {
    this.lit.visible = this.burning.lamps > 0;
    const now = performance.now() / 1000, dt = Math.min(0.1, now - this.last); this.last = now; const { door } = this.at, q = door.from(eye), far = (b: Bulb): number => Math.hypot(b.at[0] - q.x, b.at[1] - q.y, b.at[2] - q.z + 3), near = [...this.bulbs].sort((a, b) => far(a) - far(b)).slice(0, MANY), { slots, burning } = this;
    for (const s of slots) { const stays = !!s.of && near.includes(s.of); s.k = Math.max(0, Math.min(1, s.k + (stays ? dt : -dt) * SOFT)); if (!stays && s.k === 0) s.of = near.find((b) => !slots.some((o) => o.of === b)) ?? null; }
    // (the first one is what tells whether anybody is in the room at all: it hangs near the lens)
    const all = slots.map((s): Lamp => { const b = s.of ?? near[0]!, p = door.to(...b.at); return { at: [p.x, p.y, p.z], colour: b.colour, power: b.power * STRONG * s.k * burning.lamps }; }), own = burning.face ?? burning.row; if (own) { const p = door.to(own.at.x, own.at.y, own.at.z); all.push({ at: [p.x, p.y, p.z], colour: own.colour, power: own.power }); } return all;
  }
  /** in there, at that mark, under the dark */
  goes(to: string): Promise<void> { const { at, room } = this, { door } = at, m = at.marks[to]!; return new Promise((yes) => { room.moves({ at: door.to(m.at.x, m.at.y, m.at.z), facing: m.facing + door.out }, yes); }); }
  stop(): void { this.room.stop(); this.at.stop(); }
}

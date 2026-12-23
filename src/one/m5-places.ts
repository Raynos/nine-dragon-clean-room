// The places of the fifth mission: the flat with the table, the switch hall with its bridge and gate, the hole in the cliff with the valley down to
// the theatre's steps, and the theatre's stair with its roof under the New Tower. Built here from boxes in the city's own surfaces; none of them is a
// cut of the drawn city yet.
//
// Metres, y up, and in every one of them he goes along -z.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark, PlaceParts } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { steamMesh, type Steam } from '../look/parts/steam';
import { dice } from '../look/stand/street';
import { soft, turned } from '../look/things/make';
import { uniform } from '../look/tsl';
import type { V3 } from '../look/parts/shape';
import type { Piece } from '../look/towers/clothe';
import { Set4 } from '../look/hall/build';
import { P, type Paint } from '../look/hall/paints';
import city from './m5-city.json';
import { furnished, IN_THE_HALL, ON_THE_ROOF, ON_THE_STAIRS, stand, UNDER_THE_GLIDE } from './m5-props';
import { SCALE, signs, type Hung } from '../look/hall/station-signs';
import { dressed, fronts, fromTheWindow, house } from './m5-towers';
import { HALL } from './m5-wu';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const mark = (x: number, y: number, z: number, facing = PI): Mark => ({ at: V(x, y, z), facing });
const parts = (s: Set4, more: Omit<PlaceParts, 'ground' | 'solids' | 'lamps' | 'look'>): PlaceParts => ({ look: { shapes: { all: s.shape }, wet: s.wet }, ground: { solids: s.solids }, solids: s.light, lamps: s.shape.lamps, ...more });
const flat = (r: number, g: number, b: number, glow = 0): Paint => ({ scan: 'plain', tint: [r, g, b], glow });
const dyed = (c: readonly [number, number, number], glow = 0): Paint => flat(c[0], c[1], c[2], glow);
const WARM = [1, 0.72, 0.42] as const, COLD = [0.72, 0.86, 1] as const;
const CABINET: Paint = { scan: 'metal-sheet', tint: [0.42, 0.45, 0.47], grime: 0.5 }, YELLOW = flat(0.72, 0.5, 0.04), PAPER = flat(0.72, 0.68, 0.58), BRASS: Paint = { scan: 'plain', tint: [0.62, 0.4, 0.14], metal: 1, wet: 0.7 };

// ---------------------------------------------------------------- the flat
export const home: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(51);
  s.floor(-4, 4, 0, -3.4, 3.6, P.planks, 0.3); s.box(-4, 4, 2.7, 2.9, -3.4, 3.6, P.cast); s.box(-4.2, -4, 0, 2.7, -3.4, 3.6, P.plaster); s.box(4, 4.2, 0, 2.7, -3.4, 3.6, P.teal); s.box(-4, 4, 0, 2.7, 3.6, 3.8, P.plaster);
  // the window, as wide as the wall allows, and the sill with more of them on it
  s.box(-4, -2.2, 0, 2.7, -3.6, -3.4, P.plaster); s.box(2.2, 4, 0, 2.7, -3.6, -3.4, P.plaster); s.box(-2.2, 2.2, 0, 0.85, -3.6, -3.4, P.plaster); s.box(-2.2, 2.2, 2.35, 2.7, -3.6, -3.4, P.plaster); s.box(-2.2, 2.2, 0.85, 0.9, -3.65, -3.15, P.wood);
  for (const x of [-0.72, 0.72]) s.box(x - 0.03, x + 0.03, 0.9, 2.35, -3.52, -3.46, P.wood, { clear: true });
  s.box(-1.1, 1.1, 0.72, 0.78, -1.9, -0.7, P.wood); for (const x of [-1, 1]) for (const z of [-1.8, -0.8]) s.box(x - 0.04, x + 0.04, 0, 0.72, z - 0.04, z + 0.04, P.wood, { clear: true });
  const stamps: Hung[] = [];
  // nine thousand envelopes, or as many as one sees
  for (let i = 0; i < 90; i++) { const sill = i % 3 === 0, x = (sill ? 2 : 0.92) * (2 * r() - 1), z = sill ? -3.36 + 0.16 * r() : -1.8 + 1 * r(), y = (sill ? 0.9 : 0.78) + 0.012 * Math.floor(r() * 14); const turned = 40 * (r() - 0.5); shape.at([x, y, z], turned, () => shape.box([-0.11, 0, -0.06], [0.11, 0.011, 0.06], PAPER)); if (i % 3) stamps.push({ at: [x, y + 0.0125, z], yaw: (turned * PI) / 180, flat: true, k: 1.3 }); }
  // Kang's boots: black rubber that he wipes every evening, pale soles, a band round the top. One has sunk in at the ankle
  const RUBBER: Paint = { scan: 'plain', tint: [0.022, 0.022, 0.026], wet: 0.85 }, SOLE: Paint = { scan: 'plain', tint: [0.3, 0.24, 0.15] };
  for (const [x, turn, lean] of [[0.68, -7, 0], [0.87, 9, 0.02]] as const) shape.at([x, 0.78, -0.93], turn, () => {
    soft(shape, [0, 0.016, 0.075], [0.104, 0.098, 0.275], RUBBER, 3, 18, 2.4); for (const [z, w, d] of [[0.13, 0.108, 0.16], [-0.025, 0.088, 0.085]] as const) soft(shape, [0, 0, z], [w, 0.026, d], SOLE, 5, 16, 3.4);
    turned(shape, [lean * 0.4, 0.06, -0.012], [[0.046, 0], [0.05, 0.03], [0.047, 0.07], [0.05, 0.14], [0.056, 0.22], [0.058, 0.25], [0.062, 0.252], [0.062, 0.272], [0.055, 0.274], [0.051, 0.24], [0, 0.2]], RUBBER, 22);
    for (const y of [0.1, 0.118]) shape.tube(Array.from({ length: 9 }, (_, k): V3 => { const a = -1.1 + (2.2 * k) / 8; return [lean * 0.4 + 0.05 * Math.sin(a), y - 0.012 * Math.cos(a), -0.012 + 0.05 * Math.cos(a)]; }), 0.004, RUBBER, 6);
  });
  s.box(-4, -3.35, 0, 1.9, 0, 2.2, P.wood, { unseen: true }); s.box(3.2, 4, 0, 1, -1.4, 2.6, P.wood, { unseen: true }); s.box(-1.4, 0.6, 0, 1.9, 2.5, 3.6, P.wood, { unseen: true }); s.lamp([0, 2.35, 0.5], WARM, 7, 8);
  return { ...parts(s, { lights: { clock: 11 }, marks: { start: mark(0.1, 0, 0.35), fong: mark(-0.75, 0, -2.35, 0.3), yun: mark(-1.75, 0, -1.1, 1.3), fei: mark(1.6, 0, -1.9, -0.9), door: mark(2.2, 0, 2.7, PI), kang: mark(1.55, 0, -0.35, -1.9) }, box: { min: V(-3.8, -0.5, -3.2), max: V(3.8, 2, 3.4) } }), things: [tower({ x: 34, y: -60, z: -150, lit: 0, turn: -0.2 }).group, signs('stamp', stamps), ...(await furnished()), ...(await dressed(fromTheWindow(), { line: [[-1.5, 1.6, -3.4], [0, 1.6, -3.4], [1.5, 1.6, -3.4]], clock: 11, day: true, lit: 0.12, power: 0.25, near: 40, reach: 130, clear: 4, seed: 'm5-window' }))] };
};

// ---------------------------------------------------------------- the New Tower
/** It is round, as it is drawn: 32 parts in a ring. Its floors up to 40 are lit, and it has more. `wide`: the windows of a floor that one sees from over here, from left to right;
 *  the lift's shaft runs up outside between two of them, and the sixth to the right of it is Bo's */
export const TOWER = { lit: 40, all: 70, wide: 40, shaft: 11, his: 17, r: 44.6, round: 96, storey: 3.03 } as const;
export interface Tower { group: THREE.Group; /** where a window's middle is */ at(floor: number, window: number): Vec; /** how much of its light a window has, 0 to 1. `paint` puts it on the screen */ set(floor: number, window: number, k: number): void; paint(): void }
/** The tower, its middle at x, z and the ground of its first floor at y. `lit`: how bright its windows are to begin with; `turn`: which way the middle of its windows looks, 0 along +z */
export function tower(o: { x: number; y: number; z: number; lit: number; turn?: number }): Tower {
  const { lit, all, wide, r: R, round, storey, shaft } = TOWER, group = new THREE.Group(), high = all * storey, step = (2 * PI) / round; group.position.set(o.x, o.y, o.z); group.rotation.y = o.turn ?? 0;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, high + 6, 64), new THREE.MeshStandardNodeMaterial({ color: 0x161b22, roughness: 0.35, metalness: 0.35 })); body.position.y = high / 2 - 3; group.add(body);
  const stone = new THREE.MeshStandardNodeMaterial({ color: 0x2b323b, roughness: 0.6, metalness: 0.3 }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const on = (w: number, y: number, r: number): THREE.Matrix4 => { const a = (w - (wide + 1) / 2) * step; return m.compose(v.set(Math.sin(a) * r, y, Math.cos(a) * r), q.setFromAxisAngle(UP, a), one); };
  const ribs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, high, 0.5), stone, wide + 1); for (let i = 0; i <= wide; i++) ribs.setMatrixAt(i, on(i + 0.5, high / 2, R + 0.2));
  const slabs = new THREE.InstancedMesh(new THREE.CylinderGeometry(R + 0.3, R + 0.3, 0.45, 96), stone, all + 1); for (let i = 0; i <= all; i++) slabs.setMatrixAt(i, m.makeTranslation(0, i * storey, 0)); const lift = new THREE.Mesh(new THREE.BoxGeometry(2.4, high + 5, 2.2), stone); lift.applyMatrix4(on(shaft + 0.5, high / 2 + 2, R + 0.9));
  const panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(R * step * 0.8, storey * 0.6), new THREE.MeshBasicNodeMaterial({ color: 0xffffff }), all * wide), c = new THREE.Color(), GLASS = new THREE.Color(0.012, 0.018, 0.028), LIT = new THREE.Color(1.55, 0.62, 0.16);
  const r = dice(40), tone = Array.from({ length: all * wide }, () => 0.72 + 0.5 * r()), local = (f: number, w: number): THREE.Matrix4 => on(w, (f - 0.47) * storey, R + 0.1);
  const set = (f: number, w: number, k: number): void => { const i = (f - 1) * wide + w - 1; panes.setColorAt(i, c.copy(LIT).multiplyScalar(k * tone[i]).add(GLASS)); };
  for (let f = 1; f <= all; f++) for (let w = 1; w <= wide; w++) { panes.setMatrixAt((f - 1) * wide + w - 1, local(f, w)); set(f, w, f <= lit ? o.lit : 0); }
  // somebody at home behind one window in nine or so, dark before the light; when it goes out they go with it. (Not at his: who is there is for the end)
  const man = new THREE.Shape(); man.moveTo(-0.24, 0); man.lineTo(-0.25, 0.62); man.quadraticCurveTo(-0.22, 0.84, -0.07, 0.88); man.absarc(0, 1.03, 0.125, -2.2, -0.94, true); man.lineTo(0.07, 0.88); man.quadraticCurveTo(0.22, 0.84, 0.25, 0.62); man.lineTo(0.24, 0); man.closePath();
  const spots: [number, number][] = []; if (o.lit) for (let f = 1; f <= lit; f++) for (let w = 1; w <= wide; w++) if (r() < 0.11 && !(Math.abs(f - lit) < 2 && Math.abs(w - TOWER.his) < 3)) spots.push([f, w]);
  const people = new THREE.InstancedMesh(new THREE.ShapeGeometry(man, 5), new THREE.MeshBasicNodeMaterial({ color: 0x050403 }), Math.max(1, spots.length)); people.count = spots.length; spots.forEach(([f, w], i) => people.setMatrixAt(i, on(w + (r() - 0.5) * 0.45, (f - 0.47) * storey - storey * 0.3, R + 0.13)));
  panes.instanceColor!.setUsage(THREE.DynamicDrawUsage); group.add(body, ribs, slabs, lift, panes, people); for (const x of group.children) x.frustumCulled = false; group.updateMatrixWorld(true);
  return { group, set, at(f, w) { const p = new THREE.Vector3().setFromMatrixPosition(local(f, w)).applyMatrix4(group.matrixWorld); return { x: p.x, y: p.y, z: p.z }; }, paint() { panes.instanceColor!.needsUpdate = true; } };
}

/** What stands round the theatre in the drawn city, its roof's front along -z (m5-city.json, cut by the join): middle, lengths, turn, colour, storeys. It is only looked at */
type Drawn = [x: number, y: number, z: number, long: number, high: number, wide: number, turn: number, r: number, g: number, b: number, storeys: number];
function around(s: Set4): Piece[] {
  const { shape } = s, r = dice(55), homes: Piece[] = [], hue = fronts(551);
  for (const [x, y, z, l, h, w, turn, cr, cg, cb, storeys] of city as unknown as Drawn[]) {
    const hx = l / 2, hy = h / 2, hz = w / 2, a = (turn * PI) / 180, /* (what stands behind the roof has the whole light of the tower on it) */ k = z > -9 ? 0.8 : 2;
    // (houses go to the kit; what has no storeys, a deck or a wall, stays ours)
    if (storeys) { homes.push({ x, y, z, hx, hy, hz, yaw: -a, kind: 1, hue: hue() }); continue; }
    shape.at([x, y, z], turn, () => {
      shape.box([-hx, -hy, -hz], [hx, hy, hz], { scan: 'concrete-dark', tint: [cr * k, cg * k, cb * k], grime: 0.7 });
    });
  }
  return homes;
}

// ---------------------------------------------------------------- the switch hall
/** where the gate hangs, its lock, and the rifle's post */
export const GATE = { x: 0, y: 1.5, z: -12.2, hx: 1.3, hy: 1.5, hz: 0.12 } as const, LOCK = V(1.75, 1.2, -8.5), POST = V(2.6, 4.5, -12.5);
/** the hall's end, with the strip's box under the board; and the way out by the cables */
export const STRIP = V(0, 1.1, -52.6), TUNNEL = V(4.4, 0, -51.2), END = -53;
/** a light of ours for the bodies and the walls, made with its place: nothing waits for a shader when a beat turns it up */
const ours = (name: string, light: THREE.Light): THREE.Light => { light.name = name; light.castShadow = false; return light; };
export const ROW_LIGHT = 'the live row', TOWER_LIGHT = 'the lit tower', /** soft, on the face of whoever has the word in the switch hall (round, m5-beats.ts); off between the talks */ FACE_LIGHT = 'on the face';
/** soft noise, 64 x 64, that goes on over its edges: what tears the steam */
function clouds(): THREE.Texture {
  const n = 64, d = new Uint8Array(n * n * 4), r = dice(57), at = [4, 8, 16].map((g) => ({ g, v: Array.from({ length: g * g * 2 }, () => r()) }));
  const soft = (k: number): number => k * k * (3 - 2 * k), one = ({ g, v }: (typeof at)[number], x: number, y: number, c: number): number => { const a = (x / n) * g, b = (y / n) * g, i = Math.floor(a), j = Math.floor(b), u = soft(a - i), w = soft(b - j), q = (p: number, o: number): number => v[((o % g) * g + (p % g)) * 2 + c]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; for (const c of [0, 1]) d[i + c] = 255 * (0.5 * one(at[0], x, y, c) + 0.3 * one(at[1], x, y, c) + 0.2 * one(at[2], x, y, c)); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** the steam of the hall: its clock (s), and how much light there is to see it by (1 her lamps, 0 none) */
export const STEAM = { time: { value: 0 }, light: { value: 1 } };

export const switchHall: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(52), { hx, hz } = HALL;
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
  const light = uniform(1), steam = steamMesh(leaks, shape.lamps, clouds(), undefined, () => light); STEAM.time = steam.time; STEAM.light = light;
  return parts(s, {
    things: [...hung, ...(await stand(s, IN_THE_HALL)), steam.mesh, ours(FACE_LIGHT, new THREE.PointLight(0xf0f0f6, 0, 3.2, 1.5)), ours(ROW_LIGHT, new THREE.PointLight(0x9fd2ff, 0, 15, 1.4))], marks: { start: mark(0, 0, 27.5), bridge: mark(0, 0, 8.6), inside: mark(0, 0, -16.6), wu: mark(0.5, 0, -19.4, 0), row: mark(0, 0, -20), end: mark(0, 0, HALL.rows[4] + 1.4), strip: mark(-0.9, 0, -50.6), sits: mark(0.55, 0, -50.9, -1.9), tunnel: mark(TUNNEL.x - 0.6, 0, TUNNEL.z, PI / 2) },
    /* a battery lamp over the way out: it comes on by itself when all the others are gone (look/light/one.ts) */ bulb: [hx - 0.12, 2.62, TUNNEL.z], box: { min: V(-6, -0.5, -53), max: V(6, 5.2, 11) },
  });
};

// ---------------------------------------------------------------- the valley
export const LEDGE = 46, /** from here on he is over the terrace */ TERRACE = -158, DOOR = V(0, 0.75, -190);
export const valley: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(53), coats: readonly Paint[] = [P.plaster, P.pink, P.teal, P.cast, P.brick], homes: Piece[] = [], hue = fronts(531);
  // the hole in the cliff, and a sill to run along
  s.floor(-2.4, 2.4, LEDGE, -5, 14, P.stone, 2); s.box(-60, -2.4, -20, LEDGE + 30, -1, 16, P.stone); s.box(2.4, 60, -20, LEDGE + 30, -1, 16, P.stone); s.box(-2.4, 2.4, LEDGE + 3, LEDGE + 30, -1, 16, P.stone); s.box(-2.4, 2.4, LEDGE, LEDGE + 3, 14, 14.4, P.dark); s.box(-2.4, 2.4, -20, LEDGE - 2, -1, 16, P.stone);
  s.lamp([1.9, LEDGE + 2.5, 8.5], WARM, 6, 9);
  // roofs under him all the way, lower and lower, and the street's two rows of houses
  const tops: [number, number, number][] = []; for (let z = -16; z > TERRACE + 6; z -= 13) for (let i = -4; i <= 4; i++) { const x = i * 14 + 5 * (r() - 0.5), way = 34 - 0.2 * -z - 9 * r() + (Math.abs(i) > 1 ? 16 * r() : 0) + Math.abs(i) * 4, a = 5.4 + r(), b = 5 + r(), y0 = -24, lit = r(); s.box(x - a, x + a, y0, way, z - b, z + b, coats[Math.floor(r() * 5)], { unseen: true }); homes.push(house(x - a, x + a, y0, way, z - b, z + b, hue())); tops.push([x, way + 0.2, z]); s.box(x - a - 0.2, x + a + 0.2, way, way + 0.2, z - b - 0.2, z + b + 0.2, r() < 0.6 ? P.roof : P.tiles, { tone: 'floor' }); for (let y = way - 2.4; y > way - 9; y -= 3) for (const w of [-3, 0, 3]) { r(); r(); } if (lit < 0.2) shape.lamp({ at: [x, way - 2, z + b + 1], colour: WARM, power: 7, reach: 9, kind: 'room' }); }
  // the city he comes out into: towers on both sides as far as one sees, a gap down the middle, washing and wires across it
  for (let i = 0; i < 44; i++) { const side = i % 2 ? 1 : -1, z = -14 - 6.2 * i - 5 * r(), wide = 5 + 4 * r(), x = side * (15 + wide + 9 * r() + (i % 6 > 3 ? 16 : 0)), top = LEDGE - 12 + 44 * r() - (z < -110 ? 14 : 0); if (z < TERRACE + 8) { if (z < -330) continue; } const far = z < TERRACE - 40, xx = far ? (i % 5 - 2) * 26 + 8 * r() : x, zz = far ? z - 10 : z; s.box(xx - wide, xx + wide, -24, top, zz - 5, zz + 5, coats[i % 5], { unseen: true }); homes.push(house(xx - wide, xx + wide, -24, top, zz - 5, zz + 5, hue())); for (let y = top - 2.2; y > top - 46; y -= 3) for (let w = -wide + 1.2; w < wide - 1; w += 2.6) if (r() < 0.62) { r(); r(); } if (!far) for (let y = top - 2.2; y > top - 34; y -= 3) for (const w of [-3, 0, 3]) if (r() < 0.6) { r(); r(); } }
  for (const [z, y] of [[-22, LEDGE + 9], [-41, LEDGE + 2], [-60, LEDGE + 6], [-84, LEDGE - 6]]) { shape.tube([[-20, y + 1.5, z], [0, y, z], [20, y + 1.2, z + 3]], 0.05, P.black); for (let k = 0; k < 7; k++) { const x = -9 + k * 2.6 + r(), w = y + 0.012 * x * x; shape.box([x, w - 1.3, z - 0.02], [x + 1, w - 0.1, z + 0.02], dyed(([[0.5, 0.42, 0.3], [0.1, 0.2, 0.34], [0.5, 0.1, 0.08], [0.5, 0.42, 0.16]] as const)[k % 4])); } }
  // (the kit draws all those houses, with their windows and what people have built on to them. The dice above fall as they did when each window was one of ours: the walls he can touch have not moved)
  const line = Array.from({ length: 17 }, (_, i): V3 => [0, Math.max(3, LEDGE + 2 - 2.9 * i), 4 - 12 * i]), built = await dressed(homes, { line, clock: 19.05, lit: 0.8, power: 1, near: 60, reach: 150, clear: 7, seed: 'm5-glide' });
  // the terrace, the steps, the theatre with its red door
  s.floor(-16, 16, 0, DOOR.z - 1, TERRACE, P.paving, 24); for (let i = 0; i < 5; i++) s.box(-3.4, 3.4, 0, 0.15 * (i + 1), DOOR.z - 1, DOOR.z + 3.6 - 0.45 * i, P.stone, { tone: 'floor' });
  s.box(-16, 16, 0, 34, DOOR.z - 12, DOOR.z - 1, P.plaster); s.box(-1.5, 1.5, 0.75, 3.7, DOOR.z - 1.05, DOOR.z - 0.92, P.red); for (const x of [-1.7, 1.5]) s.box(x, x + 0.2, 0.75, 3.9, DOOR.z - 1.1, DOOR.z - 0.8, BRASS); s.box(-3.6, 3.6, 4.2, 4.45, DOOR.z - 1, DOOR.z + 1.8, P.roof, { tone: 'pass' }); for (const x of [-2.4, 2.4]) s.lamp([x, 3.7, DOOR.z + 0.4], [1, 0.5, 0.26], 10, 10);
  for (let y = 6; y < 32; y += 3) for (let x = -14; x < 14; x += 3.2) shape.pane({ at: [x, y, DOOR.z - 0.98], wide: 1.3, tall: 1.4, room: Math.floor(r() * 8), lit: r() < 0.6 ? 0.85 : 0.06 });
  s.lamp([-2.7, 2.1, DOOR.z + 3.4], WARM, 8, 8); shape.tube([[-2.7, 0, DOOR.z + 3.4], [-2.7, 2, DOOR.z + 3.4]], 0.04, P.iron);
  // across the street, to his right as he looks out: the company's lift in its shaft
  const L = { x: 13, z: -168 }; for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) shape.box([L.x + x - 0.1, 0, L.z + z - 0.1], [L.x + x + 0.1, 70, L.z + z + 0.1], P.black); for (let y = 4; y < 70; y += 6) for (const z of [-1.5, 1.5]) shape.box([L.x - 1.5, y, L.z + z - 0.06], [L.x + 1.5, y + 0.12, L.z + z + 0.06], P.black);
  const car = new THREE.Group(), glass = new THREE.Mesh(new THREE.BoxGeometry(2.7, 2.6, 2.7), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.5, 1.05, 0.55) })), man = new THREE.MeshBasicNodeMaterial({ color: 0x17120e }); glass.position.y = 1.4; car.add(glass); for (const [x, y] of [[-1, 0], [-0.45, 0.06], [0.1, -0.05], [0.6, 0.08], [1.05, 0]]) for (const [dx, dz] of [[x, 1.37], [1.37, x], [-1.37, x]]) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 1.1, 3, 8), man); p.position.set(dx, 0.95 + y, dz); p.scale.set(Math.abs(dx) > 1.3 ? 0.1 : 1, 1, Math.abs(dz) > 1.3 ? 0.1 : 1); car.add(p); } for (const o of car.children) o.frustumCulled = false; car.position.set(L.x, 0, L.z);
  let t = 0;
  return parts(s, {
    things: [car, ...built, ...(await stand(s, UNDER_THE_GLIDE(tops))), signs('lift', [{ at: [L.x, 3.6, L.z - 1.65], yaw: PI }])], lights: { clock: 19.05 }, marks: { start: mark(0, LEDGE, 9), ledge: mark(0, LEDGE, 1.5), terrace: mark(0, 0, TERRACE - 8), kang: mark(0.9, 0.75, DOOR.z + 0.9, 0), step: mark(-0.3, 0.45, DOOR.z + 2.5), lift: mark(L.x, 20, L.z) }, box: { min: V(-15, -0.5, DOOR.z), max: V(15, 2, TERRACE - 0.5) },
    draw(dt) { t += dt; const u = (t % 26) / 26; car.position.y = 1 + 72 * u; },
  });
};

// ---------------------------------------------------------------- the house and its roof
/** from the last landing to the roof: a door in a stair head */
export const ROOF = { /** the parapet Yun sits on */ edge: -9, high: 0.95, /** the stair's mouth */ mouth: 9.5, deep: -6.2 } as const;
/** the New Tower where it is drawn: from the roof's front its middle is 106 m off, and its floor forty 128 m higher */
export const NEW_TOWER = { x: -29.2, y: 9.4, z: -110.9, turn: 0.28 } as const;
export const towers = new WeakMap<object, Tower>();
export const theatreRoof: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(54), { edge, high, mouth, deep } = ROOF, W = 1.35, N = 12, rise = -deep / 2 / N, run = 0.36, A = 27.5, one = N * run, L1 = A - one, L2 = L1 - 4.4, L3 = L2 - one;
  // up through the house: a landing, a flight, Mrs Peng's floor, a flight, the man with the glue
  s.floor(-W, W, deep, A, 38, P.planks, 0.4); s.stair(-W, W, deep, A, -1, N, rise, run, P.wood, 0.5); s.floor(-W, W + 1.9, deep / 2, L2, L1 + 0.01, P.planks, 0.3); s.stair(-W, W, deep / 2, L2, -1, N, rise, run, P.wood, 0.5); s.floor(-W, W, 0, mouth - 0.2, L3 + 0.01, P.planks, 0.3);
  s.box(-W - 0.3, -W, deep - 1, 2.8, mouth, 38, P.pink); s.box(W, W + 0.3, deep - 1, 2.8, L1, 38, P.teal); s.box(W, W + 0.3, deep - 1, 2.8, mouth, L2, P.teal); s.box(-W, W, deep, 2.8, 38, 38.3, P.plaster); s.box(W + 0.3, W + 2.2, deep - 1, 2.8, L1, L1 + 0.3, P.teal); s.box(W + 0.3, W + 2.2, deep - 1, 2.8, L2 - 0.3, L2, P.teal); s.box(W + 1.9, W + 2.2, deep - 1, 2.8, L2, L1, P.plaster);
  s.box(-W - 0.3, W + 2.2, 2.8, 3, mouth, 38.3, P.cast); s.lamp([0, deep + 3.4, 31], WARM, 10, 9); s.lamp([1.1, deep / 2 + 2.6, (L1 + L2) / 2], WARM, 10, 9); s.lamp([0, 2.5, (L3 + mouth) / 2], WARM, 8, 8);
  // the wardrobe: half in her room, half in the corridor
  const wz = (L1 + L2) / 2; s.box(W - 0.55, W + 0.75, deep / 2, deep / 2 + 2.05, wz - 0.95, wz + 0.05, P.wood, { unseen: true }); s.box(W + 1.2, W + 1.9, deep / 2, deep / 2 + 1.1, wz + 0.45, wz + 1.95, P.wood, { unseen: true }); s.box(W + 1.2, W + 1.9, deep / 2, deep / 2 + 0.8, L2, wz - 1.25, P.wood, { unseen: true });
  // the lower part of the walls in oil paint, a stripe over it, a rail to hold, and everybody's wires
  const DADO: Paint = { scan: 'plaster-teal', tint: [0.34, 0.5, 0.44], wet: 0.3, grime: 0.6 }, STRIPE = flat(0.32, 0.06, 0.04), way: readonly (readonly [number, number])[] = [[38, deep], [A, deep], [L1, deep / 2], [L2, deep / 2], [L3, 0], [mouth, 0]];
  for (const side of [-1, 1]) for (let i = 0; i + 1 < way.length; i++) {
    if (side > 0 && i === 2) continue; const [z0, y0] = way[i], [z1, y1] = way[i + 1], x = side * (W - 0.002), a: V3 = [x, y0, z0], b: V3 = [x, y1, z1], c: V3 = [x, y1 + 1.15, z1], d: V3 = [x, y0 + 1.15, z0];
    if (side < 0) shape.quad(a, b, c, d, DADO); else shape.quad(b, a, d, c, DADO); shape.tube([[x, y0 + 1.16, z0], [x, y1 + 1.16, z1]], 0.014, STRIPE, 6);
    const w = side * (W - 0.03); for (let k = 0; k < 3; k++) shape.tube([[w, y0 + 2.42 + k * 0.05, z0], [w, (y0 + y1) / 2 + 2.39 + k * 0.05, (z0 + z1) / 2], [w, y1 + 2.42 + k * 0.05, z1]], 0.011 + 0.004 * (k % 2), flat(0.02, 0.02, 0.022), 6);
    if (y0 !== y1) { const h = side * (W - 0.08); shape.tube([[h, y0 + 0.94, z0], [h, y1 + 0.94, z1]], 0.024, P.iron, 10, true); for (const e of [0.08, 0.5, 0.92]) { const y = y0 + (y1 - y0) * e, z = z0 + (z1 - z0) * e; shape.tube([[side * W, y + 0.86, z], [h, y + 0.93, z]], 0.012, P.iron, 6); } }
  }
  // the crack, and the strips across it: all torn but the last
  const cz = (L3 + mouth) / 2; for (let i = 0; i < 9; i++) shape.box([-W, 0.5 + i * 0.22, cz - 0.3 + 0.05 * i + 0.06 * (i % 2)], [-W + 0.006, 0.74 + i * 0.22, cz - 0.28 + 0.05 * i + 0.06 * (i % 2)], P.black); for (let i = 0; i < 4; i++) { const z = cz - 0.26 + 0.1 * i, y = 0.8 + 0.42 * i; if (i === 2) shape.box([-W, y, z - 0.16], [-W + 0.01, y + 0.08, z + 0.2], PAPER); else { shape.box([-W, y, z - 0.18], [-W + 0.01, y + 0.08, z - 0.03], PAPER); shape.box([-W, y - 0.03, z + 0.05], [-W + 0.012, y + 0.05, z + 0.19], PAPER); } }
  // the roof
  s.floor(-11, 11, 0, edge - 0.15, mouth, P.paving, 0.6); s.box(-11, 11, -40, -0.6, edge - 0.15, mouth, P.plaster); s.box(-11, -W - 0.3, 0, 1, mouth - 0.3, mouth, P.cast); s.box(W + 0.3, 11, 0, 1, mouth - 0.3, mouth, P.cast); s.box(-11, 11, 0, high, edge - 0.15, edge + 0.25, P.cast, { bevel: 0.03 }); for (const x of [-11, 10.7]) s.box(x, x + 0.3, 0, 1, edge, mouth, P.cast);
  for (const [z, x0] of [[4.6, -7.5], [-4.4, 3.6]]) { shape.tube([[x0, 2.25, z], [x0 + 2.4, 2.12, z], [x0 + 4.8, 2.25, z]], 0.012, P.black); for (const e of [x0, x0 + 4.8]) s.box(e - 0.04, e + 0.04, 0, 2.3, z - 0.04, z + 0.04, P.iron, { clear: true }); for (let i = 0; i < 5; i++) { const x = x0 + 0.3 + i * 0.86; shape.box([x, 1.25 - 0.1 * (i % 2), z - 0.01], [x + 0.66, 2.13, z + 0.01], dyed(([[0.42, 0.36, 0.28], [0.1, 0.18, 0.3], [0.4, 0.1, 0.08], [0.45, 0.4, 0.2]] as const)[i % 4])); } }
  s.lamp([W + 0.6, 2.4, mouth - 0.4], WARM, 7, 9); s.lamp([3.5, 2.2, -4.4], WARM, 6, 8); /* her phone, from below */ shape.lamp({ at: [1.22, 1.05, edge + 0.78], colour: COLD, power: 1.6, reach: 2.2, kind: 'lamp' });
  const eyes: V3[] = [[0, 1.7, 9], [0, 1.7, 3], [-6, 1.7, 0], [6, 1.7, 0], [0, 1.7, -4], [0, 1.7, -9]], built = await dressed(around(s), { line: eyes, clock: 20.9, lit: 0.75, power: 1, near: 60, reach: 170, clear: 12, seed: 'm5-roof', sky: 1.6 });
  const front = ours(TOWER_LIGHT, new THREE.DirectionalLight(0xffa35a, 1)); front.position.set(NEW_TOWER.x * 0.7, 70, NEW_TOWER.z);
  const t = tower({ ...NEW_TOWER, lit: 1 }), made = parts(s, {
    things: [t.group, front, ...built, ...(await stand(s, ON_THE_ROOF)), ...(await furnished(ON_THE_STAIRS(deep, deep / 2, W, wz + 0.05)))], lights: { clock: 20.9 }, box: { min: V(-10.6, -0.5, edge + 0.3), max: V(10.6, 2, mouth - 0.4) },
    marks: { start: mark(0, deep, 31.5), peng: mark(W - 0.1, deep / 2, wz + 0.75, -2.4), glue: mark(-W + 0.55, 0, cz + 0.75, -2.5), roof: mark(0, 0, 7), yun: mark(-1.1, high - 0.42, edge + 0.05), tao: mark(0.15, 0, edge + 1.15, PI + 0.27), fei: mark(1.35, 0, edge + 1.3, PI + 0.2), talk: mark(0.15, 0, edge + 1.6) },
  });
  towers.set(made.marks, t); return made;
};

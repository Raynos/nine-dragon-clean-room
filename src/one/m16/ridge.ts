// The kite ridge as the sixteenth mission plays on it, late in the afternoon and at nine at night: the ridge itself by the Kite Roofs' own numbers
// (districts/kite-roofs/ridge.ts) in the city's own metres, so that this place can go when the city's is there; three flat roofs north of it by which he comes;
// the deck of engine 4 at its south end with the lift and the cable; a footbridge; the valley, and in it the New Tower.
import * as THREE from 'three/webgpu';
import type { BuildPlace, Mark, PlaceParts } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { EAVES, over, POSTS, REACH, ridge as middle, SPAN, ridgeSofts, ridgeSolids, ROOFS, WALK } from '../../districts/kite-roofs/ridge';
import { LANTERNS, lights } from '../../districts/kite-roofs/ridge-lights';
import { ridgeLook } from '../../districts/kite-roofs/ridge-shapes';
import { LEGS } from '../../districts/kite-roofs/where';
import { dice } from '../../look/stand/street';
import { tower, type Tower } from '../m5-places';
import { homes } from './homes';
import { Set4 } from '../../look/hall/build';
import { P, Shape, type Paint, type V3 } from '../../look/hall/paints';
import { airAt, dressed } from '../../look/terrace/city';
import { painted } from '../../look/terrace/furnish';

export const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
const mark = (x: number, y: number, z: number, facing = 0): Mark => ({ at: V(x, y + 0.05, z), facing });
/** the deck between the engine's legs */ export const DECK = 420.8;
/** three flat roofs as high as the ridge, the first one first; and the boards from one to the next */
export const COMES = [{ x0: 180, x1: 193, z0: -276, z1: -262.5 }, { x0: 184, x1: 197, z0: -259, z1: -246 }, { x0: 180.5, x1: 193, z0: -242.4, z1: -227.8 }] as const;
const BOARDS = [[187.4, 189.2, -262.7, -258.8], [187.6, 189.4, -246.2, -242.2], [185.3, 187.3, -228, -223.2]] as const;
/** the lamp that a bullet finds; where the string sweeps; the rail with the scarf */ export const LAMP = V(184.4, WALK + 2.1, -269.4), SWEPT = V(188, WALK, -236.5), SCARF = V(196.8, WALK, -252);
/** the six places Siu keeps, the last one first: beside the posts, on the walk's middle */ export const KEEPS: readonly Vec[] = POSTS.map((p) => V(middle(p.z) + 0.25, WALK + 0.02, p.z - 0.9));
/** the way across the ridge at that z, to the open side in the east */ export const across = (at: Vec): { x: number; z: number } => { const dx = middle(at.z - 1) - middle(at.z + 1), l = Math.hypot(dx, 2); return { x: 2 / l, z: dx / l }; };
/** the lift's cabin; where he hooks on; and the cable's two ends */ export const LIFT = V(176.4, DECK, -171.3), HOOKS = V(175.1, DECK, -174.6), CABLE = { from: V(173.6, 424.1, -174.4), to: V(-178, 331, -150) } as const;
/** her tile at the end of the ridge, his beside it, and the footbridge that goes south */ export const HERS = V(179.5, WALK, -180.6), HIS = V(179.5, WALK, -182.2), BRIDGE = SPAN;
/** a little board on top of the last post, where kites are let off: from there one comes down on whoever stands under it */ export const PERCH = V(POSTS[0]!.x, POSTS[0]!.top + 0.1, POSTS[0]!.z);
/** where he looks back from */ export const BACK = V(206, 424, -166.6);
/** the New Tower: floor forty is as high as her eyes */ export const TALL = { x: -20, z: -196, y: WALK + 1.5 - 39.5 * 3.03, lit: 61, hers: 40, window: 23 } as const;
export const RED: Paint = { scan: 'wood-dark', tint: [2.1, 0.42, 0.3], wet: 0.2, grime: 0.4 };

/** the ridge as the Kite Roofs draw it; under it the seven houses, down to where nobody sees; and the board on the last post */
function roofs(s: Set4): Shape {
  const { shape } = s, tiles = new Shape(), WALL: Paint = { scan: 'plaster-mossy', tint: [0.7, 0.62, 0.52], wet: 0.1, grime: 0.8 }; ridgeLook(tiles, shape);
  for (const r of ROOFS) shape.at([r.x, WALK, r.z], r.yaw, () => { const h = r.long / 2 + 0.05; shape.box([-h, -28, -REACH + 0.9], [h, EAVES - WALK - 0.1, REACH - 0.9], WALL); for (const side of [-1, 1]) for (let f = 0; f < 6; f++) for (let x = -h + 1.2; x < h - 0.6; x += 2.2) shape.box([x, -7 - f * 3.1, Math.min(side * (REACH - 0.92), side * (REACH - 0.86))], [x + 1, -5.6 - f * 3.1, Math.max(side * (REACH - 0.92), side * (REACH - 0.86))], { scan: 'plain', tint: [1, 0.62, 0.3], glow: hash2(f, x) < 0.5 ? 0.3 : 0.02 }); });
  shape.box([PERCH.x - 0.42, PERCH.y - 0.08, PERCH.z - 0.42], [PERCH.x + 0.42, PERCH.y, PERCH.z + 0.42], P.planks, { bevel: 0.02 }); s.solids.push({ tone: 'floor', x: PERCH.x, y: PERCH.y - 0.04, z: PERCH.z, hx: 0.42, hy: 0.04, hz: 0.42 });
  return tiles;
}
/** the engine's deck with its legs, the wheel's hub and the tail with its 4, the steps down to it, and the lift */
function engine(s: Set4, night: boolean): void {
  const { shape } = s, IRON: Paint = { scan: 'metal-flaking', tint: [0.3, 0.31, 0.33], wet: 0.2, grime: 0.7 }, GREEN: Paint = { scan: 'metal-green', tint: [0.42, 0.55, 0.5], wet: 0.2, grime: 0.6 };
  s.floor(174.2, 185.4, DECK, -179.4, -170.2, P.cast, 1.3); s.floor(174.2, 186, SPAN[0]!.y, -170.2, -169.2, P.cast, 0.4); s.box(183.9, 185.3, SPAN[0]!.y, DECK - 0.5, -170.2, -169.85, P.cast, { tone: 'floor' }); s.box(174.4, 185.8, DECK - 26, DECK - 1.3, -179.2, -169.3, P.brick); for (const [a, b] of LEGS) { const [x, y, z] = a, [X, Y, Z] = b; shape.tube([[x, y, z], [X, Y, Z]], 0.17, IRON, 8); s.box(x - 0.2, x + 0.2, y - 0.2, y + 2.4, z - 0.2, z + 0.2, IRON, { unseen: true, clear: true }); }
  for (let i = 0; i < 5; i++) { const k = (i + 0.5) / 5.4, at = (j: number): V3 => { const [a, b] = LEGS[j]!; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }; for (let j = 0; j < 4; j++) shape.tube([at(j), at((j + 1) % 4)], 0.06, IRON, 6); }
  shape.at([179.6, 436.7, -174.4], 239, () => { shape.box([-1.1, -1, -1.7], [1.1, 1, 1.7], GREEN, { bevel: 0.12 }); shape.box([-0.06, -1.4, -6.4], [0.06, 1.6, -3], GREEN, { bevel: 0.03 }); shape.tube([[0, 0, -3.2], [0, 0, -1.6]], 0.12, IRON, 8); for (const [x0, y0, x1, y1] of [[-3.6, -0.2, -5.8, -0.2], [-4.6, 1.2, -4.6, -1]] as const) for (const x of [-0.075, 0.075]) shape.tube([[x, y0, x0], [x, y1, x1]], 0.09, { scan: 'plain', tint: [0.95, 0.9, 0.78] }, 6); shape.tube([[0.075, 1.2, -4.6], [0.075, -0.2, -3.6]], 0.09, { scan: 'plain', tint: [0.95, 0.9, 0.78] }, 6); });
  // ten steps from the end of the walk down to the deck, beside the engine's leg
  for (let i = 0; i < 9; i++) s.box(179.7, 181.5, DECK - 0.4, WALK - 0.26 * (i + 1) + 0.02, -179 + i * 0.36, -178.63 + i * 0.36, P.planks, { tone: 'floor' });
  // a rail round the deck, open where the bridge begins, and where the cable leaves
  for (const [x0, x1, z0, z1] of [[174.2, 174.3, -179.4, -176], [174.2, 174.3, -173.2, -170.2], [174.2, 183.8, -170.3, -170.2], [185.3, 185.4, -179.4, -170.2]] as const) { s.box(x0, x1, DECK, DECK + 1.05, z0, z1, IRON, { unseen: true, clear: true }); for (const y of [0.55, 1.05]) shape.tube([[(x0 + (x1 - x0 < 0.2 ? x1 : x0)) / 2, DECK + y, z0], [(x1 + (x1 - x0 < 0.2 ? x0 : x1)) / 2, DECK + y, z1 - z0 < 0.2 ? z0 : z1]], 0.03, IRON, 6); }
  // (the footbridge south is the Kite Roofs' own; here the high roof it goes to)
  { const b = SPAN.at(-1)!; s.box(b.x - 5, b.x + 6, b.y - 30, b.y - 0.02, b.z - 0.4, b.z + 9, P.brick); }
  // the lift, empty, with GARDENS on its door; its wire is drawn in
  { const { x, y, z } = LIFT; for (const [x0, x1, z0, z1] of [[-1, 1, 0.95, 1.05], [-1, -0.9, -1, 1], [0.9, 1, -1, 1]] as const) s.box(x + x0, x + x1, y, y + 2.3, z + z0, z + z1, GREEN); s.box(x - 1.05, x + 1.05, y + 2.3, y + 2.42, z - 1.05, z + 1.05, GREEN, { clear: true }); shape.box([x - 0.9, y, z - 0.9], [x + 0.9, y + 0.04, z + 0.9], P.planks); shape.tube([[x, y + 2.42, z], [x, y + 3.4, z], [179.2, 435.8, -174.2]], 0.03, IRON, 6); shape.lamp({ at: [x, y + 2.1, z], colour: [1, 0.8, 0.5], power: night ? 0 : 5, reach: 4, kind: 'lamp' }); }
  // the cable: thick as a man, from a clamp on the leg down over the whole valley
  { const { from: a, to: b } = CABLE; shape.box([a.x - 0.5, a.y - 0.5, a.z - 0.5], [a.x + 3.4, a.y + 0.5, a.z + 0.5], IRON, { bevel: 0.05 }); shape.tube(Array.from({ length: 41 }, (_, i): V3 => { const p = onCable(i / 40); return [p.x, p.y, p.z]; }), 0.2, { scan: 'plain', tint: [0.06, 0.06, 0.065], wet: 0.3 }, 10); void b; }
}
/** the cable, `k` 0 to 1 of its way: it hangs through */
export const onCable = (k: number): Vec => { const { from: a, to: b } = CABLE; return V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - 26 * 4 * k * (1 - k) * 0.5, a.z + (b.z - a.z) * k); };

/** the lamp at the first roof, whole; `burst` puts it out */
export const GLASS = 'the lamp that bursts';
function glass(): THREE.Group { const g = new THREE.Group(), it = new THREE.Mesh(new THREE.SphereGeometry(0.17, 18, 12), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(3.4, 1.9, 0.8) })); g.add(it); g.position.set(LAMP.x, LAMP.y + 0.42, LAMP.z); g.name = GLASS; return g; }

/** houses on both slopes of the valley, none of them in the cable's way, nor between her and the tower */
function town(): (readonly [number, number, number, number, number, number, number, number, number, number, 'h' | 'p', number])[] {
  const r = dice(1616), out: ReturnType<typeof town> = []; for (let i = 0; out.length < 190 && i < 6000; i++) {
    const x = 160 - r() * 330, z = -330 + r() * 330, w = 10 + r() * 9, d = 10 + r() * 9, k = Math.max(0, Math.min(1, (173.6 - x) / 351)), wire = onCable(k), near = Math.abs(z - wire.z) < 16, tall = Math.abs(z + 192) < 40 + 0.1 * (170 - x); if (x > 150 && z > -290 && z < -150) continue; if (Math.hypot(x - TALL.x, z - TALL.z) < 62 || (x > 171 && z < -140)) continue;
    const slope = 385 - 60 * Math.sin(Math.PI * k), y = Math.min(slope + 18 + r() * 44, near ? wire.y - 13 : 999, tall ? WALK - 34 - r() * 16 : 999), c = 0.26 + 0.14 * hash2(i, 7); out.push([x, y - 45, z, w, 90, d, 24 * (hash2(i, 8) - 0.5), c, c * 0.88, c * 0.8, hash2(i, 9) < 0.6 ? 'h' : 'p', 30]);
  }
  // the near ones, east of the three roofs and south past the engine: she and he aren't alone up here
  for (let i = 0; i < 30; i++) { const east = i < 19, x = east ? 224 + 34 * hash2(i, 21) : 150 + 90 * hash2(i, 21), z = east ? -306 + i * 9.6 : -116 + 50 * hash2(i, 22), y = WALK + (east ? -9 + 24 * hash2(i, 23) : -26 + 20 * hash2(i, 23)), c = 0.3 + 0.14 * hash2(i, 24); out.push([x, y - 45, z, 11 + 6 * hash2(i, 25), 90, 9 + 4 * hash2(i, 26), 16 * (hash2(i, 27) - 0.5), c * 1.08, c * 0.9, c * 0.76, i % 3 ? 'h' : 'p', 30]); }
  return out;
}
/** the tower of the place he is in, for whoever turns its windows off */ export const towers = new WeakMap<object, Tower>(); export const TOWER_NAME = 'the New Tower at nine';

const build = async (night: boolean): Promise<PlaceParts> => {
  const s = new Set4(), { shape } = s, FLAT: Paint = { scan: 'paving-slabs', tint: [0.98, 0.84, 0.7], wet: 0.05, grime: 0.45 }; const tiles = roofs(s), lamps = lights(!night); engine(s, night);
  for (const { x0, x1, z0, z1 } of COMES) { s.floor(x0, x1, WALK, z0, z1, FLAT, 0.6); s.box(x0 + 0.2, x1 - 0.2, WALK - 26, WALK - 0.6, z0 + 0.2, z1 - 0.2, P.brick); }
  for (const [x0, x1, z0, z1] of BOARDS) s.floor(x0, x1, WALK + 0.03, z0, z1, P.planks, 0.1);
  const LIMED: Paint = { ...P.brick, tint: [1, 0.78, 0.6], grime: 0.45 }, COPING: Paint = { scan: 'concrete-stained', tint: [0.95, 0.8, 0.66], grime: 0.4 };
  // a low wall round each roof, open where the boards lie: one stands against it, and looks over it
  COMES.forEach(({ x0, x1, z0, z1 }, i) => { const inn = BOARDS[i - 1], out = BOARDS[i], bit = (a: number, b: number, c: number, d: number): void => { if (b - a > 0.05 && d - c > 0.05) { s.box(a, b, WALK, WALK + 0.95, c, d, LIMED, { clear: true }); shape.box([a - 0.05, WALK + 0.95, c - 0.05], [b + 0.05, WALK + 1.02, d + 0.05], COPING, { bevel: 0.015 }); } }; bit(x0, x0 + 0.25, z0, z1); bit(x1 - 0.25, x1, z0, z1); for (const [z, g] of [[z0, inn], [z1 - 0.25, out]] as const) { bit(x0, g ? g[0] : x1, z, z + 0.25); if (g) bit(g[1], x1, z, z + 0.25); } });
  // what stands on them: tanks, drying racks, a stair house one can fight round; and the lamp
  for (const [x, z, hx, hz, h] of [[190.6, -273, 1.4, 1.4, 2.4], [182, -264.6, 0.9, 1.1, 1.3], [186, -250.4, 1.3, 0.8, 1.1], [194.6, -256.4, 1.5, 1.6, 2.6], [182.2, -231, 1, 1, 2.2], [191.4, -240.6, 1.1, 0.9, 1.2]] as const) { s.box(x - hx, x + hx, WALK, WALK + h, z - hz, z + hz, { scan: 'metal-flaking', tint: [0.4, 0.36, 0.32], wet: 0.2, grime: 0.8 }, { bevel: 0.05 }); }
  // three of them are stair houses: a painted door, a window with somebody's lamp in it, a water tank on the roof, an aerial
  for (const [x, z, hx, hz, h, hue] of [[190.6, -273, 1.4, 1.4, 2.4, 0], [194.6, -256.4, 1.5, 1.6, 2.6, 1], [182.2, -231, 1, 1, 2.2, 2]] as const) {
    const y = WALK + h, n = z - hz, door = ([[0.12, 0.4, 0.4], [0.62, 0.2, 0.1], [0.2, 0.34, 0.5]] as const)[hue]; shape.box([x - hx - 0.14, y, z - hz - 0.14], [x + hx + 0.14, y + 0.11, z + hz + 0.14], COPING, { bevel: 0.02 });
    for (const [face, dir] of [[n, -1], [z + hz, 1]] as const) { const a = Math.min(face, face + dir * 0.05), b = Math.max(face, face + dir * 0.05); shape.box([x - hx * 0.62, WALK, a], [x - hx * 0.62 + 0.86, WALK + 1.95, b], { scan: 'plain', tint: door, grime: 0.5 }, { bevel: 0.01 }); shape.box([x + hx * 0.36, WALK + 1.15, a], [x + hx * 0.36 + 0.5, WALK + 1.75, b], { scan: 'plain', tint: [1, 0.66, 0.3], glow: 1.5 }); shape.box([x + hx * 0.36 + 0.235, WALK + 1.15, a - 0.012], [x + hx * 0.36 + 0.265, WALK + 1.75, b + 0.012], P.iron); }
    for (const [i, k] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]] as const) shape.tube([[x + i, y, z + k], [x + i, y + 0.55, z + k]], 0.04, P.iron, 6); shape.tube([[x, y + 0.55, z], [x, y + 1.5, z]], 0.62, { scan: 'metal-flaking', tint: [0.62, 0.42, 0.3], grime: 0.5 }, 18, true); shape.tube([[x, y + 1.5, z], [x, y + 1.62, z]], 0.4, COPING, 14, true);
    shape.tube([[x + hx * 0.8, y, z - hz * 0.7], [x + hx * 0.8, y + 2.6, z - hz * 0.7]], 0.022, P.iron, 5); for (let i = 0; i < 4; i++) shape.tube([[x + hx * 0.8 - 0.5 + i * 0.09, y + 2.5 - i * 0.22, z - hz * 0.7], [x + hx * 0.8 + 0.5 - i * 0.09, y + 2.5 - i * 0.22, z - hz * 0.7]], 0.012, P.iron, 4);
  }
  // washing between poles, pots with something green in them, crates, a strip of red cloth: people come up here, when no hired men do
  const DYE: readonly (readonly [number, number, number])[] = [[0.62, 0.16, 0.1], [0.8, 0.7, 0.52], [0.16, 0.34, 0.42], [0.78, 0.48, 0.16], [0.7, 0.66, 0.6]]; for (const [x, z, long, n] of [[181.6, -270, 5, 1], [190.4, -266.4, 3.2, 2], [185.4, -256.4, 4.4, 3], [195.6, -249.2, 2.6, 4], [181.9, -238.4, 4.2, 5], [191.7, -232, 3, 6]] as const) {
    for (const k of [0, long]) shape.tube([[x, WALK, z + k], [x, WALK + 2.15, z + k]], 0.035, P.wood, 6); shape.tube([[x, WALK + 2.1, z], [x, WALK + 2.02, z + long / 2], [x, WALK + 2.1, z + long]], 0.008, P.cloth, 4); for (let i = 0; i < long / 0.8 - 0.6; i++) { const h = 0.7 + 0.5 * hash2(i, n), w = 0.26 + 0.1 * hash2(i, n + 9); shape.box([x - 0.012, WALK + 2.05 - h, z + 0.55 + i * 0.8 - w], [x + 0.012, WALK + 2.05, z + 0.55 + i * 0.8 + w], { scan: 'plain', tint: DYE[(i + n) % DYE.length]!, wet: 0 }, { bevel: 0.01 }); }
  }
  for (const [x, z] of [[192.3, -270.4], [192.3, -269.6], [184.6, -258.3], [185.4, -258.4], [196.2, -254.2], [192.2, -241.5], [181.1, -234.8], [181.1, -234]] as const) { const k = 0.16 + 0.07 * hash2(x, z); shape.tube([[x, WALK, z], [x, WALK + 0.36, z]], k, { scan: 'plain', tint: [0.42, 0.2, 0.11] }, 12, true); for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.3 + 0.3 * hash2(i, x); shape.tube([[x, WALK + 0.34, z], [x + Math.cos(a) * l * 0.5, WALK + 0.4 + l, z + Math.sin(a) * l * 0.5], [x + Math.cos(a) * l, WALK + 0.42 + l * 0.8, z + Math.sin(a) * l]], 0.014, { scan: 'plain', tint: [0.12, 0.27, 0.09] }, 4); } }
  shape.tube([[LAMP.x, WALK, LAMP.z], [LAMP.x, WALK + 2.4, LAMP.z]], 0.05, P.iron, 8);
  // a red scarf on a rail, with nobody near it
  shape.tube([[SCARF.x - 0.1, SCARF.y + 1.35, SCARF.z - 1.2], [SCARF.x - 0.1, SCARF.y + 1.35, SCARF.z + 1.2]], 0.025, P.iron, 6); for (const k of [-1.2, 1.2]) shape.tube([[SCARF.x - 0.1, SCARF.y + 0.9, SCARF.z + k], [SCARF.x - 0.1, SCARF.y + 1.35, SCARF.z + k]], 0.025, P.iron, 6); shape.tube([[SCARF.x - 0.1, SCARF.y + 1.38, SCARF.z], [SCARF.x - 0.22, SCARF.y + 1.2, SCARF.z + 0.1], [SCARF.x - 0.2, SCARF.y + 0.7, SCARF.z + 0.24]], 0.07, { scan: 'plain', tint: [0.62, 0.05, 0.04] }, 8);
  if (night) { s.floor(BACK.x - 2.4, BACK.x + 2.4, BACK.y, BACK.z - 1.6, BACK.z + 1.6, P.cast, 0.5); s.box(BACK.x + 2.4, BACK.x + 9, BACK.y - 60, BACK.y + 50, BACK.z - 9, BACK.z + 9, { scan: 'concrete-cast', tint: [0.5, 0.52, 0.56], grime: 0.3 }); /* (a house, and no black slab: one sees it behind her head) */ for (let f = -14; f < 16; f++) for (let w = -3; w <= 3; w++) { const on = hash2(f + 40, w + 9), y = BACK.y + 1.1 + f * 3.1, z = BACK.z + w * 2.5; if (Math.abs(f) < 1 && Math.abs(w) < 1) continue; shape.box([BACK.x + 2.33, y, z - 0.75], [BACK.x + 2.45, y + 1.5, z + 0.75], { scan: 'plain', tint: on < 0.32 ? [1, 0.62 + 0.3 * hash2(w, f + 50), 0.3 + 0.4 * hash2(f + 60, w)] : [0.1, 0.13, 0.19], ...(on < 0.32 ? { glow: 0.5 + on } : { wet: 0.9 }) }); } shape.tube([[HERS.x - 0.24, HERS.y + 0.012, HERS.z - 0.24], [HERS.x + 0.24, HERS.y + 0.012, HERS.z + 0.24]], 0.004, P.iron, 4); }
  // the lamps along the ridge, one on every post. At nine they have been out for hours
  if (!night) for (const l of LANTERNS) shape.lamp({ at: [l.x, l.y - 0.1, l.z], colour: [1, 0.66, 0.34], power: 12, reach: 7, kind: 'lamp' });
  const its = painted() ? tower({ x: TALL.x, y: TALL.y, z: TALL.z, lit: night ? 0.9 : 0.35, turn: Math.PI / 2 }) : null; if (its) { const { set, paint } = homes(its, { floor: TALL.hers, window: TALL.window }); for (let f = 1; f <= TALL.lit; f++) for (let w = 1; w <= 40; w++) set(f, w, night ? 0.9 : 0.35); paint(); its.group.name = TOWER_NAME; towers.set(its.group, { ...its, set, paint }); }
  // the great bridge, lit, across under the cable
  { const m = onCable(0.52), IRON: Paint = { scan: 'metal-flaking', tint: [0.5, 0.2, 0.14], wet: 0.2, grime: 0.5 }; shape.box([m.x - 6, m.y - 30, m.z - 150], [m.x + 6, m.y - 28.6, m.z + 150], IRON); for (let i = -14; i <= 14; i++) for (const k of [-5.6, 5.6]) shape.box([m.x + k - 0.18, m.y - 27.2, m.z + i * 10 - 0.18], [m.x + k + 0.18, m.y - 26.8, m.z + i * 10 + 0.18], { scan: 'plain', tint: [1, 0.74, 0.4], glow: 1.4 }); }
  const way = [V(187, WALK + 1.7, -268), V(188, WALK + 1.7, -236), V(181, WALK + 1.7, -200), ...[0.15, 0.4, 0.65, 0.9].map(onCable)].map((p) => [p.x, p.y, p.z] as const);
  return {
    look: { shapes: { all: shape, tiles }, wet: s.wet }, ground: { solids: [...s.solids, ...ridgeSolids()], anchors: [{ id: 'last-post', x: PERCH.x, y: PERCH.y + 0.7, z: PERCH.z, land: { ...PERCH } }], catches: { softs: ridgeSofts() } }, solids: s.light, lamps: shape.lamps, draw: (dt) => lamps.draw(dt), things: [lamps.group, ...(night ? [] : [glass()]), ...(its ? [its.group] : []), ...(painted() ? [dressed(way as never, airAt(night ? 21 : 17.9, night ? 0.55 : 0.1, night ? 1 : 0.45), 0, town() as never)] : [])],
    lights: night ? { clock: 21, open: 0.6, faces: 1 } : { clock: 17.9, bearing: 262, open: 1.6, faces: 1.2 }, gone: 404,
    marks: night ? { start: mark(over(ROOFS[2]!, 0, 0).x, WALK, -198), beside: { at: { ...HIS, y: WALK + 0.05 }, facing: -Math.PI / 2 }, back: mark(BACK.x, BACK.y, BACK.z, -Math.PI / 2) } : { start: mark(186.4, WALK, -273.4), ridge: mark(186.2, WALK, -226), end: mark(middle(-183.5), WALK, -183.5), cable: mark(178, DECK, -173.4, -Math.PI / 2) },
    box: { min: V(173, DECK - 0.6, -277), max: V(night ? 212 : 198, WALK + (night ? 8 : 2), -150) },
  };
};
export const ridge: BuildPlace = () => build(false), night: BuildPlace = () => build(true);

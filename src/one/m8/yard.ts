// The temple courtyard of the eighth mission, where Brother Shek stands in the way: a walled yard of wet stone under one great dish of burning incense coils,
// a trough with a pipe at its upper end, the hall behind it, and chained gates at the lower. It lies behind the southern gate of Temple Street (where.ts, closed.ts).
//
// Metres, y up. He comes from +z and looks to -z, at the hall.
import * as THREE from 'three/webgpu';
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { steamMesh, type Steam } from '../../look/parts/steam';
import { dice } from '../../look/stand/street';
import { cameraPosition, float, mix, mx_noise_float, positionLocal, positionWorld, smoothstep } from 'three/tsl';
import { uniform, vec3 } from '../../look/tsl';
import { Set4 } from '../../look/hall/build';
import { signShape } from '../../look/doors/fronts';
import { P, type Paint } from '../../look/hall/paints';
import { Glow, type Built } from './closed';
import { YARD_AT } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y, z), facing });
/** half the yard's width and length; where he stands, his trough, its pipe, and where a sword may come down */
export const YARD = { hx: 8.4, hz: 9.4, at: V(0, 0, -1.6), trough: V(0, 0, -6.9), pipe: V(2.25, 0, -7.55), spots: [V(-6, 0, 5.4), V(6, 0, 5.4), V(-6.6, 0, -2.4), V(6.6, 0, -2.4)] } as const;
/** the fire of the coil that comes down: it is there from the first picture on, dark */
export const FIRE = 'the fire of the coil';
const fire = (): Glow => new Glow(FIRE, [1, 0.42, 0.16]);
/** the smoke of stage three: how much light there is to see it by, 0 none of it, and its clock */
export const SMOKE = { mesh: null as THREE.Object3D | null, light: { value: 0 }, time: { value: 0 }, high: { value: 0 } };
/** the one that comes down burning, by name; and the water in the trough */
export const FALLS = 'the coil that falls', WATER = 'the water in the trough';

/** soft noise that goes on over its edges: what tears the smoke */
export function clouds(): THREE.Texture {
  const n = 64, d = new Uint8Array(n * n * 4), r = dice(83), grids = [4, 8, 16].map((g) => ({ g, v: Array.from({ length: g * g * 2 }, () => r()) })), soft = (k: number): number => k * k * (3 - 2 * k);
  const one = ({ g, v }: (typeof grids)[number], x: number, y: number, c: number): number => { const a = (x / n) * g, b = (y / n) * g, i = Math.floor(a), j = Math.floor(b), u = soft(a - i), w = soft(b - j), q = (p: number, o: number): number => v[((o % g) * g + (p % g)) * 2 + c]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; for (const c of [0, 1]) d[i + c] = 255 * (0.5 * one(grids[0], x, y, c) + 0.3 * one(grids[1], x, y, c) + 0.2 * one(grids[2], x, y, c)); d[i + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** one incense coil, a metre across: a rod in a flat spiral that has sunk into a cone, its end glowing. Vertex colours: the last of it is ember and ash */
export function coilGeo(turns = 6, sides = 5, steps = 120): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], at = (u: number, o = new THREE.Vector3()): THREE.Vector3 => { const a = u * turns * Math.PI * 2, r = 0.05 + 0.45 * u; return o.set(Math.cos(a) * r, 0.62 * (1 - u) ** 1.25 - 0.62, Math.sin(a) * r); };
  const p = new THREE.Vector3(), q = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), b = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps; at(u, p); at(Math.min(1, u + 0.004), q); t.subVectors(q, at(Math.max(0, u - 0.004))).normalize(); n.crossVectors(UP, t).normalize(); b.crossVectors(t, n);
    const hot = u > 0.988, ash = u > 0.95, c = hot ? [7, 1.6, 0.25] : ash ? [0.42, 0.4, 0.38] : [0.3 - 0.06 * (i % 3), 0.085, 0.03];
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2, r = 0.011; pos.push(p.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * r, p.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * r, p.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * r); col.push(c[0], c[1], c[2]); if (i < steps) { const j = i * sides, m = (k + 1) % sides; idx.push(j + k, j + sides + k, j + m, j + m, j + sides + k, j + sides + m); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** The dish: a hundred of them on their cords, lowest and largest in the middle */
function coils(): THREE.Object3D[] {
  const r = dice(17), geo = coilGeo(), mat = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.95 }), glow = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(5, 1.1, 0.15) }), n = 100;
  const all = new THREE.InstancedMesh(geo, mat, n), ends = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 6, 5), glow, n), cords = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 4).translate(0, 0.5, 0), new THREE.MeshStandardNodeMaterial({ color: 0x3a1a10, roughness: 1 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const u = Math.sqrt((i + 0.5) / n), a = i * 2.39996, rad = u * 7.3, x = Math.cos(a) * rad, z = Math.sin(a) * rad * 1.05, y = 4.3 + u * u * 1.9 + r() * 0.5, k = (1.5 - 0.65 * u) * (0.85 + 0.3 * r()), turn = r() * 6.28;
    m.compose(p.set(x, y, z), q.setFromAxisAngle(UP, turn), s.setScalar(k)); all.setMatrixAt(i, m);
    ends.setMatrixAt(i, m.compose(p.set(x + 0.5 * k * Math.cos(turn), y - 0.62 * k, z - 0.5 * k * Math.sin(turn)), q.identity(), s.setScalar(1)));
    cords.setMatrixAt(i, m.compose(p.set(x, y - 0.02, z), q, s.set(1, 7.6 - y, 1)));
  }
  all.castShadow = true; for (const o of [all, ends, cords]) o.frustumCulled = false;
  // and the one he cuts down: as wide as a cartwheel
  const big = new THREE.Mesh(geo, mat); big.name = FALLS; big.scale.setScalar(1.9); big.position.set(-2.6, 5.4, 1.6); big.castShadow = true; return [all, ends, cords, big];
}

/** The blank wall behind the altars. It was never a wall: a slab stands in it, and behind the slab the old stair goes down to the river. `half`: of the opening; `y`: the hall's floor; `z`: its face */
export const DOOR = { half: 1.05, y: 0.48, high: 2.75, z: -YARD.hz - 3, slab: 'the slab before the stair', cold: 'the light on the stair', bier: V(3.05, 0.48, -YARD.hz - 2.45), foot: V(1.85, 0.48, -YARD.hz - 2.4) } as const;
function stairWall(s: Set4): void {
  const { half: h, y, high, z } = DOOR, { shape } = s, ROCK: Paint = { ...P.stone, tint: [0.3, 0.34, 0.36], wet: 0.25 };
  s.box(-6, -h, y, 4.6, z - 0.4, z, P.dark); s.box(h, 6, y, 4.6, z - 0.4, z, P.dark); s.box(-h, h, high, 4.6, z - 0.4, z, P.dark); s.box(-h, h, y, high, z - 0.3, z - 0.02, P.dark, { unseen: true, clear: true });
  for (const x of [-0.36, 0.36]) shape.box([x - 0.035, y, z], [x + 0.035, y + 0.004, z + 3.2], { ...P.stone, tint: [0.1, 0.1, 0.1] });
  // the stair: cut out of the rock, worn hollow, and wet
  for (let i = 0; i < 9; i++) shape.box([-h, y - 4, z - 0.4 - (i + 1) * 0.36], [h, y - 0.24 * i, z - 0.4 - i * 0.36], ROCK, { bevel: 0.04 }); for (const k of [-1, 1]) shape.box([Math.min(k * h, k * (h + 0.4)), y - 4, z - 4.4], [Math.max(k * h, k * (h + 0.4)), 3.2, z - 0.4], ROCK); for (let i = 0; i < 5; i++) shape.box([-h, high + 0.02 - i * 0.42, z - 0.4 - (i + 1) * 0.8], [h, 3.3, z - 0.4 - i * 0.8], ROCK, { bevel: 0.05 }); shape.box([-h, y - 4, z - 4.4], [h, 3, z - 4], flat3([0.004, 0.006, 0.008]));
  // the empty bier: two trestles and a board
  { const { x, z: b } = DOOR.bier; shape.box([x - 1, y + 0.5, b - 0.3], [x + 1, y + 0.56, b + 0.3], P.planks, { bevel: 0.01 }); for (const e of [-0.75, 0.75]) { shape.box([x + e - 0.04, y + 0.42, b - 0.28], [x + e + 0.04, y + 0.5, b + 0.28], P.wood); for (const k of [-0.22, 0.22]) shape.box([x + e - 0.035, y, b + k - 0.035], [x + e + 0.035, y + 0.42, b + k + 0.035], P.wood); } s.box(x - 1, x + 1, y, y + 0.6, b - 0.3, b + 0.3, P.wood, { unseen: true, clear: true }); }
}
const flat3 = (tint: [number, number, number]): Paint => ({ scan: 'plain', tint, wet: 0 });
/** the slab itself, and the light that comes up from the river when it is gone: there from the first picture, and dark */
function behind(): THREE.Object3D[] {
  const { half: h, y, high, z } = DOOR, stone = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 }), p: any = positionLocal, slab = new THREE.Mesh(new THREE.BoxGeometry(2 * h, high - y, 0.3), stone), cold = new Glow(DOOR.cold, [0.5, 0.72, 0.85]);
  // (the wall's own grey, with its stains: nobody sees a door before it moves)
  (stone as any).colorNode = vec3(0.105, 0.098, 0.088).mul(float(0.95).add(mx_noise_float(p.mul(1.7) as any).mul(0.45)).add(mx_noise_float(p.mul(9) as any).mul(0.16)));
  slab.position.set(0, (y + high) / 2, z - 0.17); slab.castShadow = slab.receiveShadow = true; slab.name = DOOR.slab; cold.position.set(0, 1.7, z - 1.7); return [slab, cold];
}

/** all of it: what is drawn and solid goes into `s` */
export function yard(s: Set4, out: (x: number, y: number, z: number) => [number, number, number] = (x, y, z) => [x, y, z]): Built {
  const { shape } = s, r = dice(88), { hx, hz } = YARD, RED: Paint = { scan: 'plaster-mossy', tint: [0.62, 0.17, 0.12], wet: 0.25, grime: 0.7 }, GOLD: Paint = { scan: 'plain', tint: [0.62, 0.38, 0.1], metal: 1, wet: 0.6 }, WARM = [1, 0.6, 0.28] as const;
  // the stones, falling to a gutter that he can only see; walls all round, tiles along their tops
  s.floor(-hx, hx, 0, -hz, hz, P.wetPaving, 0.6, { wet: true }); for (const side of [-1, 1]) shape.box([side * (hx - 0.55) - 0.12, 0, -hz], [side * (hx - 0.55) + 0.12, 0.006, hz], { ...P.stone, tint: [0.2, 0.21, 0.22] });
  const cap = (x0: number, x1: number, y: number, z0: number, z1: number): void => shape.box([x0, y, z0], [x1, y + 0.16, z1], P.tiles, { bevel: 0.05 });
  for (const side of [-1, 1]) { const a = side * hx, b = side * (hx + 0.5); s.box(Math.min(a, b), Math.max(a, b), 0, 3.3, -hz - 0.5, hz + 0.5, RED); s.box(Math.min(a, b) - 0.02, Math.max(a, b) + 0.02, 0, 0.55, -hz, hz, P.stone, { ghost: true }); cap(Math.min(a, b) - 0.3, Math.max(a, b) + 0.3, 3.3, -hz - 0.8, hz + 0.8); }
  // the lower end: the gate, two leaves, and a chain through their rings
  s.box(-hx - 0.5, -1.7, 0, 3.3, hz, hz + 0.5, RED); s.box(1.7, hx + 0.5, 0, 3.3, hz, hz + 0.5, RED); s.box(-1.7, 1.7, 3, 3.9, hz - 0.05, hz + 0.55, P.wood); for (const side of [-1, 1]) { s.box(Math.min(0.02 * side, 1.7 * side), Math.max(0.02 * side, 1.7 * side), 0, 3, hz + 0.1, hz + 0.25, P.red); for (let y = 0.4; y < 2.9; y += 0.42) for (let x = 0.3; x < 1.6; x += 0.42) shape.tube([[side * x, y, hz + 0.1], [side * x, y, hz + 0.05]], 0.045, GOLD, 8, true); }
  shape.tube([[-0.35, 1.45, hz], [-0.12, 1.2, hz - 0.06], [0.12, 1.2, hz - 0.06], [0.35, 1.45, hz]], 0.025, P.iron, 6); cap(-hx - 0.8, hx + 0.8, 3.9, hz - 0.35, hz + 0.85);
  // the hall behind the trough: three steps, red posts, a deep dark porch, a gold board, and its roof
  for (let i = 0; i < 3; i++) s.box(-6.2 + i * 0.3, 6.2 - i * 0.3, 0, 0.16 * (i + 1), -hz - 3, -hz + 0.9 - i * 0.32, P.stone, { tone: 'floor' });
  s.box(-hx - 0.5, -6, 0, 4.6, -hz - 0.5, -hz, RED); s.box(6, hx + 0.5, 0, 4.6, -hz - 0.5, -hz, RED); stairWall(s);
  for (const x of [-5, -1.75, 1.75, 5]) { shape.tube([[x, 0.45, -hz - 0.1], [x, 4.4, -hz - 0.1]], 0.2, P.red, 14); shape.tube([[x, 0.42, -hz - 0.1], [x, 0.62, -hz - 0.1]], 0.29, P.stone, 14, true); s.box(x - 0.2, x + 0.2, 0.45, 4.4, -hz - 0.3, -hz + 0.1, P.red, { unseen: true }); }
  shape.box([-6.4, 4.2, -hz - 0.35], [6.4, 4.6, -hz + 0.15], P.red); 
  // its board, dark in a gold frame, and a couplet down the two middle posts: words from src/look/signs.ts, set in type
  { const tall = 0.92, wide = tall * signShape('incense-coils'), y = 3.42; shape.box([-wide / 2 - 0.09, y - 0.09, -hz - 0.05], [wide / 2 + 0.09, y + tall + 0.09, -hz + 0.12], GOLD, { bevel: 0.03 }); shape.board({ id: 'incense-coils', at: [-wide / 2, y, -hz + 0.13], wide, tall, glow: 0.2 }); }
  for (const [id, x] of [['couplet-a', 1.75], ['couplet-b', -1.75]] as const) { shape.box([x - 0.2, 1.25, -hz + 0.08], [x + 0.2, 3.55, -hz + 0.13], P.wood); shape.board({ id, at: [x - 0.18, 1.3, -hz + 0.14], wide: 0.36, tall: 2.2, glow: 0.12 }); }
  shape.sweep([[-7.6, 0], [7.6, 0], [7.6, 0.14], [-7.6, 0.14]], [[0, 4.6, -hz + 1.1], [0, 5.5, -hz - 0.7], [0, 7, -hz - 2.6]], P.tiles, { ends: true });
  // (the altars on their legs: there is room to walk behind them, and two grooves run through under the middle one)
  for (const x of [-3.4, 0, 3.4]) { shape.box([x - 0.75, 1.24, -hz - 1.75], [x + 0.75, 1.35, -hz - 1.15], P.wood, { bevel: 0.02 }); shape.box([x - 0.66, 1.08, -hz - 1.68], [x + 0.66, 1.24, -hz - 1.22], P.red); for (const a of [-0.62, 0.62]) for (const b of [-1.66, -1.24]) shape.box([x + a - 0.05, 0.48, -hz + b - 0.05], [x + a + 0.05, 1.24, -hz + b + 0.05], P.wood); s.box(x - 0.75, x + 0.75, 0.48, 1.4, -hz - 1.75, -hz - 1.15, P.wood, { unseen: true, clear: true });
    for (let i = 0; i < 5; i++) shape.tube([[x - 0.4 + i * 0.2, 1.35, -hz - 1.4], [x - 0.4 + i * 0.2, 1.55 + 0.08 * (i % 2), -hz - 1.4]], 0.025, { scan: 'plain', tint: [1, 0.5, 0.2], glow: 0.5 }, 6, true); s.lamp([x, 3.1, -hz - 2.1], WARM, 9, 8); }
  // the trough: a block of granite hollowed out, its water, and the pipe that fills it
  const { trough: t } = YARD, z0 = t.z - 1.15, z1 = t.z - 0.45, STONE: Paint = { ...P.stone, tint: [0.5, 0.52, 0.52], wet: 0.6 }; s.box(-1.7, 1.7, 0, 0.6, z0, z1, STONE, { unseen: true, clear: true });
  for (const [a, b, c, d] of [[-1.7, 1.7, z0, z0 + 0.14], [-1.7, 1.7, z1 - 0.14, z1], [-1.7, -1.5, z0, z1], [1.5, 1.7, z0, z1]]) shape.box([a, 0, c], [b, 0.6, d], STONE, { bevel: 0.025 });
  // (it has stood here longer than the temple: a lip worn hollow where the straps are pulled, two feet, green at the foot; and a bucket and a dipper beside it)
  shape.box([-1.78, 0.52, z0 - 0.05], [1.78, 0.6, z0 + 0.12], STONE, { bevel: 0.03 }); for (const [a, b] of [[-1.78, -0.42], [0.42, 1.78]]) shape.box([a, 0.52, z1 - 0.12], [b, 0.6, z1 + 0.05], STONE, { bevel: 0.03 }); for (const x of [-1.25, 1.25]) shape.box([x - 0.24, 0, z1 - 0.04], [x + 0.24, 0.16, z1 + 0.1], STONE, { bevel: 0.03 });
  shape.box([-1.72, 0, z1], [1.72, 0.1, z1 + 0.015], { scan: 'plaster-mossy', tint: [0.3, 0.42, 0.24], wet: 0.8, grime: 0.8 }); for (const x of [-0.9, 0, 0.9]) shape.box([x - 0.32, 0.22, z1], [x + 0.32, 0.4, z1 + 0.012], { ...STONE, tint: [0.36, 0.38, 0.38] }, { bevel: 0.01 });
  const pail = (x: number, z: number, k = 1): void => { shape.tube([[x, 0, z], [x, 0.3 * k, z]], 0.16 * k, P.planks, 14, true); for (const y of [0.06, 0.24]) shape.tube([[x, y * k, z], [x, y * k + 0.025, z]], 0.166 * k, P.iron, 14); shape.tube([[x - 0.15 * k, 0.3 * k, z], [x, 0.46 * k, z], [x + 0.15 * k, 0.3 * k, z]], 0.012, P.iron, 6); };
  pail(-2.15, t.z - 0.75); shape.tube([[-1.35, 0.62, z1 - 0.06], [-0.75, 0.66, z1 - 0.2]], 0.014, P.planks, 6); shape.tube([[-1.42, 0.56, z1 - 0.05], [-1.42, 0.66, z1 - 0.05]], 0.06, P.brass, 12, true);
  // what stands along the walls, none of it further out than a man's arm: his straps, washed and hung up; baskets with new coils; the bell; a bowl for the sticks; jars
  const cloth: Paint = { scan: 'plain', tint: [0.7, 0.66, 0.56], wet: 0 }, rope: Paint = { scan: 'plain', tint: [0.42, 0.3, 0.16], wet: 0 }, glaze: Paint = { scan: 'plain', tint: [0.16, 0.09, 0.05], wet: 0.9 }, bronze: Paint = { scan: 'plain', tint: [0.3, 0.27, 0.15], metal: 1, wet: 0.45, grime: 0.6 };
  for (const z of [0.6, 4.2]) shape.tube([[-hx + 0.38, 0, z], [-hx + 0.38, 2.35, z]], 0.04, P.planks, 8, true); shape.tube([[-hx + 0.38, 2.28, 0.6], [-hx + 0.38, 2.17, 2.4], [-hx + 0.38, 2.28, 4.2]], 0.012, rope, 5);
  for (let i = 0; i < 8; i++) { const z = 0.95 + i * 0.41, y = 2.2 - 0.05 * Math.sin(((i + 1) / 9) * Math.PI), long = 1.2 + 0.5 * r(); for (const [d, l] of [[0.022, long], [-0.022, long - 0.35 * r()]]) shape.box([-hx + 0.38 + d - 0.004, y - l, z - 0.048], [-hx + 0.38 + d + 0.004, y + 0.02, z + 0.048], i % 3 === 1 ? { ...cloth, tint: [0.34, 0.33, 0.31] } : cloth); }
  const basket = (x: number, y: number, z: number, k: number): void => { shape.tube([[x, y, z], [x, y + 0.32 * k, z]], 0.3 * k, rope, 16, true); for (const h of [0.02, 0.15, 0.29]) shape.tube([[x, y + h * k, z], [x, y + h * k + 0.03, z]], 0.312 * k, { ...rope, tint: [0.3, 0.2, 0.1] }, 16); for (let i = 0; i < 4; i++) { const p: [number, number, number][] = []; for (let a = 0; a <= 12; a++) p.push([x + Math.cos(a * 0.55) * (0.24 - i * 0.05) * k, y + 0.33 * k + i * 0.02, z + Math.sin(a * 0.55) * (0.24 - i * 0.05) * k]); shape.tube(p, 0.011, P.red, 5); } };
  basket(-hx + 0.45, 0, -4.6, 1); basket(-hx + 0.45, 0.36, -4.62, 0.92); basket(-hx + 0.5, 0, -5.35, 1.1); s.box(-hx, -hx + 0.85, 0, 0.9, -5.7, -4.3, P.wood, { unseen: true, clear: true });
  // (the bell in its frame, with the beam that strikes it)
  for (const z of [-0.2, 1.4]) shape.tube([[hx - 0.5, 0, z], [hx - 0.5, 2.3, z]], 0.07, P.red, 10, true); shape.box([hx - 0.6, 2.24, -0.45], [hx - 0.4, 2.4, 1.65], P.red, { bevel: 0.02 }); shape.tube([[hx - 0.5, 2.25, 0.6], [hx - 0.5, 1.98, 0.6]], 0.03, P.iron, 8);
  for (const [y0, y1, a] of [[1.86, 1.98, 0.16], [1.72, 1.86, 0.25], [1.25, 1.72, 0.29], [1.05, 1.25, 0.32], [0.98, 1.05, 0.36]] as const) shape.tube([[hx - 0.5, y0, 0.6], [hx - 0.5, y1, 0.6]], a, bronze, 20, true); s.box(hx - 0.85, hx, 0, 2.3, -0.4, 1.6, P.red, { unseen: true, clear: true });
  // (the bowl of sand, with sticks that burn)
  { const x = hx - 0.62, z = -4.9; for (const [a, b] of [[0.2, 0.12], [-0.2, 0.12], [0, -0.22]]) shape.tube([[x + a, 0, z + b], [x + a * 0.8, 0.34, z + b * 0.8]], 0.04, bronze, 8, true); shape.tube([[x, 0.32, z], [x, 0.66, z]], 0.36, bronze, 20, true); shape.tube([[x, 0.62, z], [x, 0.7, z]], 0.41, bronze, 20, true);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 0.26 * Math.sqrt((i + 0.5) / 9), px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, h = 0.95 + 0.16 * r(); shape.tube([[px, 0.68, pz], [px, h, pz]], 0.007, P.red, 5); shape.box([px - 0.01, h, pz - 0.01], [px + 0.01, h + 0.025, pz + 0.01], { scan: 'plain', tint: [1, 0.35, 0.1], glow: 1 }); } s.box(hx - 1.05, hx, 0, 0.75, -5.35, -4.45, P.stone, { unseen: true, clear: true }); }
  for (const [x, z, k] of [[hx - 0.5, 7.7, 1], [hx - 0.45, 6.95, 0.8], [-hx + 0.5, 8.2, 1]] as const) { for (const [y0, y1, a] of [[0, 0.12, 0.25], [0.12, 0.62, 0.34], [0.62, 0.74, 0.26], [0.74, 0.8, 0.29]] as const) shape.tube([[x, y0 * k, z], [x, y1 * k, z]], a * k, glaze, 18, true); s.box(x - 0.35, x + 0.35, 0, 0.8 * k, z - 0.35, z + 0.35, P.stone, { unseen: true, clear: true }); }
  // (the hall is shut at its sides and over its head: nobody sees the sky through a temple)
  for (const side of [-1, 1]) s.box(Math.min(side * 6, side * 6.4), Math.max(side * 6, side * 6.4), 0, 4.6, -hz - 3.4, -hz, P.dark); shape.box([-6.4, 4.5, -hz - 3.4], [6.4, 4.7, -hz], P.dark);
  // a hundred coils burning give a light of their own, from above, red and even: by it one reads his wrists
  for (const [x, z] of [[-3.4, -4.2], [3.4, -4.2], [0, -0.6], [-3.4, 3.2], [3.4, 3.2]] as const) shape.lamp({ at: [x, 4, z], colour: [1, 0.66, 0.42], power: 62, reach: 12, kind: 'lamp' });
  // lanterns on the walls, and a frame of beams the coils hang from
  for (const [x, z] of [[-1, -5], [1, -5], [-1, 0.6], [1, 0.6], [-1, 6.4], [1, 6.4]] as const) { const a = x * (hx - 0.3); shape.tube([[x * hx, 2.95, z], [a, 2.95, z]], 0.02, P.iron); s.lamp([a, 2.6, z], WARM, 13, 9.5); }
  for (let i = -3; i <= 3; i++) shape.box([-hx - 0.4, 7.55, i * 2.7 - 0.08], [hx + 0.4, 7.75, i * 2.7 + 0.08], P.wood); for (const x of [-5.6, 0, 5.6]) shape.box([x - 0.09, 7.4, -hz], [x + 0.09, 7.58, hz], P.wood); for (const sx of [-1, 1]) for (const z of [-8.1, 0, 8.1]) shape.box([sx * (hx + 0.25) - 0.1, 3.3, z - 0.1], [sx * (hx + 0.25) + 0.1, 7.6, z + 0.1], P.wood);
  // the roofs of the street over the walls, some with a window still lit
  for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, z = -13 + (i >> 1) * 3.6 + r(), x = side * (hx + 3.4 + r() * 2.5), w = 1.7 + r() * 1.2, y = 6 + r() * 7; shape.box([x - w, 0, z - 1.7], [x + w, y, z + 1.7], [P.plaster, P.cast, P.stone][i % 3]); cap(x - w - 0.3, x + w + 0.3, y, z - 2, z + 2); for (let k = 0; k < 3; k++) if (r() < 0.65) { const f = x - side * w, y0 = y - 2.3 - k * 1.6, b = (d0: number, d1: number, h0: number, h1: number, u0: number, u1: number, p: Paint): void => shape.box([Math.min(f - side * d0, f - side * d1), y0 + h0, z + u0], [Math.max(f - side * d0, f - side * d1), y0 + h1, z + u1], p); b(-0.02, 0.02, 0, 0.9, -0.4, 0.4, { scan: 'plain', tint: [1, 0.55, 0.24], glow: 0.2 }); /* (its frame, its bars, a sill, and a curtain drawn on one side) */ for (const u of [-0.42, -0.02, 0.38]) b(0.02, 0.07, 0, 0.9, u, u + 0.04, P.wood); for (const h of [-0.04, 0.42, 0.88]) b(0.02, 0.07, h, h + 0.04, -0.42, 0.42, P.wood); b(0, 0.2, -0.12, -0.04, -0.5, 0.5, P.stone); if (r() < 0.6) b(0.02, 0.035, 0, 0.9, 0.05, 0.38, { scan: 'plain', tint: [0.5, 0.2, 0.09], glow: 0.05 }); } }
  for (let i = 0; i < 6; i++) { const x = -12 + i * 4.8, y = 7 + r() * 6; shape.box([x - 2.2, 0, hz + 5], [x + 2.2, y, hz + 8], [P.cast, P.plaster][i % 2]); cap(x - 2.5, x + 2.5, y, hz + 4.7, hz + 8.3); shape.box([x - 0.5, y - 2, hz + 4.97], [x + 0.4, y - 1, hz + 5], { scan: 'plain', tint: [1, 0.66, 0.34], glow: 0.4 }); }
  // water, a floor of its own that lies still; and the smoke: a little always, off the coils, and all of it for the end
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.42).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x0b1210, roughness: 0.06, metalness: 0.2 })); water.position.set(0, 0.5, (z0 + z1) / 2); water.name = WATER;
  const little: Steam[] = [...[[-3, 4.4, -3], [2.6, 4.6, 0.4], [-1.4, 4.2, 4], [4.6, 5, -5], [-5.6, 4.6, 1.2], [5.4, 4.4, 4.6]].map(([x, y, z]): Steam => ({ at: [x, y, z], high: 3, wide: 0.8, thick: 0.5 })), { at: [hx - 0.62, 0.95, -4.9], high: 2.6, wide: 0.35, thick: 0.6 }], much: Steam[] = []; for (let i = 0; i < 15; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / 15) * 7.6; much.push({ at: [Math.cos(a) * d, 0, Math.sin(a) * d], high: 3.1, wide: 2.3, thick: 0.4 }); }
  const inCity = (all: Steam[]): Steam[] => all.map((q) => ({ ...q, at: out(...q.at as [number, number, number]) })), lamps = shape.lamps.map((l) => ({ ...l, at: out(...l.at as [number, number, number]) }));
  const noise = clouds(), wisps = steamMesh(inCity(little), lamps, noise), light = uniform(0), smoke = steamMesh(inCity(much), lamps, noise, () => vec3(0.05, 0.047, 0.043)); SMOKE.light = light; SMOKE.time = smoke.time; SMOKE.high = wisps.time; smoke.mesh.name = 'the smoke'; SMOKE.mesh = smoke.mesh;
  // (without light it would be black and still stand there: it has to thin out as well)
  { const m = smoke.mesh.material as any; /* (and between the lens and the two who fight it is thin: on an upright phone both of them were gone for seconds, with nothing left but the signs over the picture) */ m.opacityNode = m.opacityNode.mul(light).mul(mix(float(0.16), float(1), smoothstep(5, 10, positionWorld.distance(cameraPosition)))); }
  return { things: [...coils(), water, fire(), ...behind()], city: [wisps.mesh, smoke.mesh], lamps: shape.lamps };
}
const { hx, hz } = YARD;
export const MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 0, 5.6), after: mark(0.7, 0, -4.7), wall: { at: V(1.15, DOOR.y, DOOR.z + 0.75), facing: -Math.PI / 2 }, end: { at: V(0, DOOR.y, DOOR.z + 0.95), facing: Math.PI }, shek: { at: YARD.at, facing: 0 }, trough: { at: YARD.trough, facing: Math.PI } };
/** where he may be: the yard, the hall behind it and the first step of the stair */ export const BOX = { min: V(-hx, -1, DOOR.z - 1), max: V(hx, 9, hz) } as const;
/** and where those walk who fight in it */ export const WAYS = { min: V(-hx, -0.5, -hz), max: V(hx, 2, hz) } as const;
/** dusk under the coils: a little of the sky, red from above by what burns there, and the last sun over the western wall */
export const AIR = { sky: [0.42, 0.3, 0.24], ground: [0.1, 0.065, 0.05] } as const, SKY = [[0.62, 0.27, 0.14], [0.13, 0.13, 0.2], [0.035, 0.045, 0.085]] as const;
/** the yard's own z of a point that a shader knows in the city's metres */
export const zOf = (p: { x: unknown; z: unknown }): unknown => { const { at, out } = YARD_AT, s = Math.sin(out), c = Math.cos(out); return (p.x as { sub(n: number): { mul(n: number): { add(m: unknown): unknown } } }).sub(at.x).mul(s).add((p.z as { sub(n: number): { mul(n: number): unknown } }).sub(at.z).mul(c)); };

// Master Lo's workshop in the tenth mission: a dark brick room behind a door without a sign, over the furnace flue. The rack of thirty rough blades in the
// fire's mouth, the trough, one plain sword on the wall, her bench; and a floor of iron plates. It stands high in the open air over the Foundry's gate (where.ts), and one goes in at the small door in the hall.
//
// Metres, y up. He comes from +z and looks to -z, at the fire.
import * as THREE from 'three/webgpu';
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { openWorkshop, WORKSHOP, type WorkshopName } from '../../look/catalogue/workshop';
import { Green } from '../../look/green/green';
import { bakeNoise } from '../../look/noise';
import { steamMesh, type Steam } from '../../look/parts/steam';
import { dice } from '../../look/stand/street';
import { cameraPosition, positionWorld, smoothstep, uniform, vec3 } from '../../look/tsl';
import { Set4 } from '../../look/hall/build';
import { P, type Paint } from '../../look/hall/paints';
import { LO_ROOM } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0.03, z), facing });
/** half the room's width, its two ends, and how high; and all that her fight has to know (lo.ts, LoSetup) */
export const ROOM = {
  hx: 6.4, z0: -7, z1: 6.6, high: 4.7, half: 0.97, at: V(0, 0, -2), rack: V(0, 0, -5.75), trough: V(-3.7, 0, -5.5), wall: V(3.7, 0, -6.2), bench: V(-4.7, 0, 1.55), damper: V(1.75, 0, -5.9),
  plates: [-4, -2, 0, 2, 4].flatMap((x) => [-3.6, -1.6, 0.4, 2.4].map((z) => V(x, 0, z))),
} as const;
/** by name in the scene: the plain sword on its pegs, and the blades of the rack, one mesh */
export const GOOD = 'the good sword', BLADES = 'the thirty rough blades', WATER = 'the water in her trough';
/** the steam of the second part: how much light there is to see it by, 0 none of it, and its clock */
export const STEAM = { mesh: null as THREE.Object3D | null, light: { value: 0 }, time: { value: 0 }, /** m from the lens: nearer than that it thins out, so that he himself is always seen */ clear: { value: 4.4 } };

/** the blade in her hand, while it is bright: the fourth lamp of the room (city) */
export const GLOW = { power: 0, at: [0, 0, 0] as [number, number, number] };
/** the same places in the city, where her fight is */
const city = (p: Vec): Vec => LO_ROOM.to(p.x, p.y, p.z);
/** the floor of it, for who walks there: the city's own ways end on the roofs far below */
export const WALKS = { min: city({ x: -ROOM.hx, y: -0.4, z: ROOM.z0 }), max: city({ x: ROOM.hx, y: 1.8, z: ROOM.z1 }) };
export const THERE = { half: ROOM.half, at: city(ROOM.at), rack: city(ROOM.rack), trough: city(ROOM.trough), wall: city(ROOM.wall), damper: city(ROOM.damper), plates: ROOM.plates.map(city) };

/** a straight blade of her length with its tang, the point up; `rough`: as it comes out of the forge, thick and without an edge */
export function bladeGeo(rough = true, rows = 12): THREE.BufferGeometry {
  const L = 0.76, w = rough ? 0.027 : 0.0165, th = rough ? 0.0075 : 0.0036, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= rows; i++) { const t = i / rows, y = t * L, k = t < 0.86 ? 1 - 0.14 * t : 0.88 * Math.sqrt(Math.max(0, 1 - ((t - 0.86) / 0.14) ** 2)) + 0.012; pos.push(0, y, w * k, th * (1 - 0.4 * t), y, 0, 0, y, -w * k, -th * (1 - 0.4 * t), y, 0); if (i < rows) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4); idx.push(a, b, a + 4, b, b + 4, a + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat;
}
const TOOLS: readonly (readonly [WorkshopName, readonly [number, number, number], number])[] = [
  ['workbench', [-5.95, 0, 1.2], 90], ['vise', [-5.9, 0.94, 0.2], 80], ['chisel-rack', [-5.95, 0.94, 1.9], 90], ['pegboard', [-6.37, 1.5, 0.75], 90], ['wrench-rack', [-6.05, 0.94, 1.1], 95], ['apron', [-6.36, 1.05, 3.3], 90], ['boots', [-6, 0, 3.4], 70],
  ['repair-stool', [-4.9, 0, 2.7], 30], ['parts-cabinet', [6.2, 1.5, 1.2], -90], ['wall-ladder', [6.37, 0, -2.6], -90], ['apron', [6.36, 1.05, 3.6], -90], ['wire-spool', [-5.7, 0.94, 1.45], 0], ['bench-fan', [-5.95, 0.94, 2.35], 100],
];
/** her tools, from the catalogue */
export async function tools(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  try { const props = await openWorkshop(), g = new Green(); for (const [n, at, turn] of TOOLS) g.at(at, turn, () => { props.put(g, n, { dirt: 0.7 }); }); const m = props.mesh(g); m.frustumCulled = false; return [m]; } catch (e) { console.warn("Lo's tools do not come:", e); return []; }
}

/** all of it that stands still, drawn into `s`; and what is a thing of its own */
export function built(s: Set4): { things: THREE.Object3D[]; draw(dt: number): void } {
  const { shape } = s, r = dice(1010), { hx, z0, z1, high } = ROOM, FIRE = [1, 0.42, 0.12] as const, LAMP = [1, 0.7, 0.42] as const;
  const BRICK: Paint = { scan: 'paving-blocks', tint: [0.4, 0.25, 0.19], wet: 0, grime: 1 }, IRON: Paint = { ...P.iron, tint: [0.2, 0.2, 0.21] }, SOOT: Paint = { ...P.dark, tint: [0.14, 0.13, 0.13], grime: 1 }, EMBER: Paint = { scan: 'plain', tint: [1, 0.3, 0.05], glow: 0.85 };
  // brick with iron along its foot, a floor of plates with the seams between them, and beams under a black roof
  s.floor(-hx - 0.5, hx + 0.5, 0, z0 - 0.5, z1 + 0.5, { scan: 'metal-sheet', tint: [0.2, 0.2, 0.21], wet: 0.1, grime: 0.8 }, 0.6); for (const side of [-1, 1]) s.box(Math.min(side * hx, side * (hx + 0.4)), Math.max(side * hx, side * (hx + 0.4)), 0, high, z0 - 0.4, z1 + 0.4, BRICK);
  s.box(-hx, -0.62, 0, high, z1, z1 + 0.4, BRICK); s.box(0.62, hx, 0, high, z1, z1 + 0.4, BRICK); s.box(-0.62, 0.62, 2.15, high, z1, z1 + 0.4, BRICK); s.box(-0.62, 0.62, 0, 2.15, z1 + 0.16, z1 + 0.26, P.wood); for (const x of [-0.4, 0, 0.4]) shape.box([x - 0.012, 0.05, z1 + 0.13], [x + 0.012, 2.1, z1 + 0.16], IRON);
  for (const side of [-1, 1]) shape.box([side * (hx - 0.03) - 0.03, 0, z0], [side * (hx - 0.03) + 0.03, 0.5, z1], IRON);
  // (the holes in the roof: two shafts of noon on the plates, never on the rack)
  const roof: [number, number, number, number][] = [[-hx, hx, z0, -4.4], [-hx, hx, 4.4, z1 + 0.4], [-hx, -3.4, -4.4, 4.4], [3.6, hx, -4.4, 4.4], [-3.4, 3.6, -4.4, -0.2], [-2.3, 2.4, -0.2, 0.9], [-3.4, 3.6, 0.9, 4.4]]; for (const [a, b, c, d] of roof) s.box(a, b, high, high + 0.25, c, d, SOOT);
  for (let i = -3; i <= 3; i++) shape.box([-hx, high - 0.24, i * 1.9 - 0.09], [hx, high, i * 1.9 + 0.09], P.wood); for (const x of [-3.2, 3.2]) shape.tube([[x, high - 0.3, z0], [x, high - 0.3, z1]], 0.07, IRON, 8);
  // the fire: a mouth in the far wall as wide as the rack, and a hood over it
  const back = z0; s.box(-hx, -2.3, 0, high, back - 0.5, back, BRICK); s.box(2.3, hx, 0, high, back - 0.5, back, BRICK); s.box(-2.3, 2.3, 1.9, high, back - 0.5, back, SOOT); s.box(-2.3, 2.3, 0, 0.62, back - 1.1, back + 0.32, { scan: 'paving-blocks', tint: [0.46, 0.27, 0.19], wet: 0, grime: 1 }); s.box(-2.3, 2.3, 0, high, back - 1.5, back - 1.1, SOOT);
  shape.box([-2.2, 0.62, back - 1.05], [2.2, 0.7, back + 0.12], EMBER); for (let i = 0; i < 90; i++) { const x = -2.1 + r() * 4.2, z = back - 1 + r() * 1.05, k = 0.04 + r() * 0.07; shape.box([x - k, 0.68, z - k], [x + k, 0.72 + k * 1.3, z + k], r() < 0.55 ? { scan: 'plain', tint: [1, 0.2 + 0.25 * r(), 0.04], glow: 0.35 + 0.6 * r() } : SOOT); }
  for (const x of [-2.5, 2.3]) s.box(x, x + 0.2, 0, high, back - 1.5, back - 0.45, SOOT);
  { const f = back + 0.8, g = back + 0.02, lo = 1.95, hi = 3.7, w = 2.6, n = 1.5; shape.quad([-w, lo, f], [w, lo, f], [n, hi, g], [-n, hi, g], IRON); shape.quad([w, lo, f], [w, lo, g], [n, hi, g], [n, hi, g], IRON); shape.quad([-w, lo, g], [-w, lo, f], [-n, hi, g], [-n, hi, g], IRON); shape.box([-w - 0.03, lo - 0.1, f - 0.05], [w + 0.03, lo + 0.03, f + 0.03], IRON, { bevel: 0.015 }); for (const x of [-w, w]) shape.box([Math.min(x, x * 1.012), lo - 0.1, g], [Math.max(x, x * 1.012), lo + 0.03, f], IRON); s.box(-n, n, hi - 0.02, high, back, back + 0.3, IRON, { ghost: true }); }
  shape.lamp({ at: [-1.2, 1.15, back + 0.5], colour: FIRE, power: 120, reach: 13, kind: 'lamp' }); shape.lamp({ at: [1.2, 1.15, back + 0.5], colour: FIRE, power: 120, reach: 13, kind: 'lamp' });
  // the rack before it: two rails, and the blades stand in them with their points in the coals
  for (const [y, z] of [[0.86, back + 0.42], [1.32, back + 0.3]]) shape.tube([[-2.1, y, z], [2.1, y, z]], 0.022, IRON, 8); for (const x of [-2.1, 2.1]) shape.tube([[x, 0, back + 0.46], [x, 1.4, back + 0.28]], 0.03, IRON, 8); s.box(-2.2, 2.2, 0, 1.2, back + 0.32, back + 0.5, IRON, { unseen: true, clear: true });
  // (and the hood over it with all the air under it, or the lens stands in the chimney while they fight beside the fire)
  s.box(-2.65, 2.65, 1.2, high, back - 0.4, back + 0.86, IRON, { unseen: true, clear: true });
  const n = 30, blades = new THREE.InstancedMesh(bladeGeo(), new THREE.MeshStandardNodeMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.75 }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), hot = new THREE.Color();
  for (let i = 0; i < n; i++) { const x = -1.95 + (i / (n - 1)) * 3.9 + (r() - 0.5) * 0.05; blades.setMatrixAt(i, m.compose(new THREE.Vector3(x, 1.5, back + 0.24), q.setFromEuler(e.set(Math.PI + 0.42 + (r() - 0.5) * 0.12, r() * 0.6, (r() - 0.5) * 0.1)), new THREE.Vector3(1, 1, 1))); blades.setColorAt(i, hot.setRGB(0.5 + 0.5 * r(), 0.16 + 0.08 * r(), 0.07)); } blades.name = BLADES; blades.castShadow = true; blades.frustumCulled = false;
  // the damper's pedal beside it
  const { damper: d } = ROOM; shape.box([d.x + 0.35, 0, d.z - 0.3], [d.x + 0.55, 0.07, d.z + 0.25], { ...P.brass, tint: [0.5, 0.32, 0.12] }); shape.tube([[d.x + 0.45, 0.05, d.z - 0.3], [d.x + 0.45, 1.5, back + 0.03]], 0.02, IRON, 6);
  // the trough, against the wall to the left of the fire
  const { trough: t } = ROOM, tz0 = t.z - 1.05, tz1 = t.z - 0.4, STONE: Paint = { ...P.stone, tint: [0.34, 0.34, 0.34], wet: 0.6 }; s.box(t.x - 1.15, t.x + 1.15, 0, 0.62, tz0, tz1, STONE, { unseen: true, clear: true });
  for (const [a, b, c, f] of [[-1.15, 1.15, tz0, tz0 + 0.12], [-1.15, 1.15, tz1 - 0.12, tz1], [-1.15, -1.0, tz0, tz1], [1.0, 1.15, tz0, tz1]]) shape.box([t.x + a, 0, c], [t.x + b, 0.62, f], STONE, { bevel: 0.025 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.42).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x070a0a, roughness: 0.05, metalness: 0.2 })); water.position.set(t.x, 0.52, (tz0 + tz1) / 2); water.name = WATER;
  // the good one, on two pegs, with nothing else on that wall, and a lamp of its own
  const { wall: w } = ROOM; for (const x of [-0.12, 0.42]) shape.tube([[w.x + x, 1.66, back], [w.x + x, 1.66, back + 0.09], [w.x + x, 1.7, back + 0.1]], 0.012, P.brass, 6); s.lamp([w.x + 0.15, 2.5, back + 0.35], LAMP, 26, 5);
  const good = new THREE.Group(), steel = new THREE.Mesh(bladeGeo(false), new THREE.MeshStandardNodeMaterial({ color: 0xd4dade, roughness: 0.16, metalness: 1 })), hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.014, 0.17, 10).translate(0, -0.09, 0), new THREE.MeshStandardNodeMaterial({ color: 0x14100e, roughness: 0.85 })), guard = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.075), new THREE.MeshStandardNodeMaterial({ color: 0x6a6d70, roughness: 0.35, metalness: 1 }));
  for (const o of [steel, hilt, guard]) { o.castShadow = true; good.add(o); } good.name = GOOD; good.rotation.z = -Math.PI / 2; good.position.set(w.x - 0.14, 1.69, back + 0.06);
  // iron in bars along the right wall, an anvil by the bench, chains, buckets
  for (let i = 0; i < 14; i++) { const y = 0.35 + (i % 4) * 0.36, z = -4.9 + (i % 3) * 0.12; shape.tube([[hx - 0.16, y, z], [hx - 0.16 - (i % 2) * 0.05, y, z + 2 + r() * 0.8]], 0.018 + 0.012 * r(), IRON, 6, true); } for (const z of [-4.6, -3.2]) for (let k = 0; k < 4; k++) shape.box([hx - 0.32, 0.31 + k * 0.36, z - 0.03], [hx, 0.34 + k * 0.36, z + 0.03], IRON);
  s.box(-5.25, -4.95, 0, 0.55, -1.0, -0.7, P.wood); shape.box([-5.37, 0.55, -1.02], [-4.83, 0.62, -0.68], IRON); shape.box([-5.2, 0.62, -0.92], [-5, 0.72, -0.78], IRON); shape.box([-5.42, 0.72, -0.96], [-4.78, 0.84, -0.74], { ...P.iron, tint: [0.42, 0.43, 0.45], wet: 0.4 }, { bevel: 0.02 }); shape.sweep([[-0.06, 0], [0.06, 0], [0.04, 0.09], [-0.04, 0.09]], [[-4.8, 0.74, -0.85], [-4.62, 0.76, -0.85], [-4.48, 0.8, -0.85]], IRON, { ends: true });
  for (const [x, z] of [[-3.2, 5.2], [3.2, 5.4], [3.2, -4.9]]) for (let i = 0; i < 9; i++) shape.box([x - 0.02, high - 0.45 - i * 0.12, z - (i % 2 ? 0.035 : 0.012)], [x + 0.02, high - 0.36 - i * 0.12, z + (i % 2 ? 0.035 : 0.012)], IRON);
  s.lamp([-5.4, 2.55, 1.3], LAMP, 34, 7); s.lamp([4.9, 2.9, 4.4], LAMP, 26, 8); s.lamp([-1.6, 2.9, 5.9], LAMP, 18, 7);
  // steam: a wisp over the trough always; and all of the room full of it, dark until she dips the black one
  const wisps: Steam[] = [[t.x - 0.5, 0.6, t.z - 0.7], [t.x + 0.5, 0.6, t.z - 0.7]].map(([x, y, z]) => ({ at: [x, y, z], high: 2.2, wide: 0.35, thick: 0.3 })), much: Steam[] = []; for (let i = 0; i < 20; i++) { const a = i * 2.39996, u = Math.sqrt((i + 0.5) / 20); much.push({ at: [Math.cos(a) * u * 6, 0, Math.sin(a) * u * 6 - 0.3], high: 3, wide: 2.1, thick: 0.5 }); }
  const noise = bakeNoise(), light = uniform(0), clear = uniform(4.4), few = steamMesh(wisps, shape.lamps, noise), full = steamMesh(much, shape.lamps, noise, () => vec3(0.055, 0.05, 0.046)); { const mat = full.mesh.material as unknown as { opacityNode: { mul(x: unknown): { mul(x: unknown): unknown } } }; /* (it hides her from him, and never him from the lens, which is some four metres behind him) */ mat.opacityNode = mat.opacityNode.mul(light).mul(smoothstep(clear.mul(0.32), clear, positionWorld.distance(cameraPosition))) as never; } STEAM.light = light; STEAM.clear = clear; STEAM.time = full.time; STEAM.mesh = full.mesh; full.mesh.name = 'the steam of her trough';
  for (const [name, [x, y, z], turn] of TOOLS) { const [wide, tall, thick] = WORKSHOP[name].size, across = Math.abs(Math.sin((turn * Math.PI) / 180)) > 0.7, ax = (across ? thick : wide) / 2, az = (across ? wide : thick) / 2; if (y < 0.2 && name !== 'boots') s.box(x - ax, x + ax, y, y + tall, z - az, z + az, P.iron, { unseen: true }); }
  return { things: [blades, water, good, few.mesh, full.mesh], draw(dt) { few.time.value += dt; full.time.value += dt; } };
}
export const MARKS: Readonly<Record<string, Mark>> = { start: mark(0.6, 2.9), door: mark(0, 5.7), bench: { at: V(-3.35, 0.03, 1.75), facing: -Math.PI / 2 }, fight: mark(0, 3.6), lo: { at: ROOM.at, facing: 0 }, after: mark(0.4, -0.2) };

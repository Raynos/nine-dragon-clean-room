// The nave of the First Station, where Captain Yip stands in the way: two rows of stone piers as thick as a room hold up the river, three iron wheels 30 m
// tall turn in black water beside a walkway, every bulb is lit, and a wooden wall with double doors shuts it off. A place of its own till the district has it;
// its measures are walkway.ts's.
//
// Metres, y up, the walkway's iron at 0. He comes from +z.
import * as THREE from 'three/webgpu';
import { color, mix, mx_noise_float, positionLocal, smoothstep } from 'three/tsl';
import type { BuildPlace, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { dice } from '../../look/stand/street';
import { Shape } from '../../look/parts/shape';
import { givesWay } from '../../town/clearing';
import { Set4 } from '../m4/build';
import { P, type Paint } from '../m4/paints';
import { WALK } from './walkway';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), mark = (x: number, y: number, z: number, facing = Math.PI): Mark => ({ at: V(x, y, z), facing });
/** the water's top, the roof, the doors' half width and height, and the back door: half its width, and its height */
export const NAVE = { water: -1.9, roof: 34, door: 1.75, doorHigh: 3.4, back: { half: 0.75, high: 2.3 } } as const;
/** what moves here: how far each wheel is round (rad), as the fight has it, or by itself; and how far the double doors are open, 0 to 1 */
export const RUNS = { turns: null as readonly { readonly turn: number }[] | null, open: 0 };
const GOLD = [1, 0.66, 0.3] as const, BLOCK: Paint = { scan: 'concrete-cast', tint: [0.86, 0.74, 0.58], wet: 0.2, grime: 0.75 }, FOOT: Paint = { ...BLOCK, tint: [0.4, 0.36, 0.3], wet: 0.5, grime: 1 }, ROCK: Paint = { scan: 'concrete-dark', tint: [0.5, 0.45, 0.38], wet: 0.45, grime: 0.9 };
const PLATE: Paint = { scan: 'metal-sheet', tint: [0.42, 0.4, 0.38], wet: 0.6, grime: 0.6 }, GRATE: Paint = { scan: 'metal-flaking', tint: [0.2, 0.19, 0.18], wet: 0.7, grime: 0.9 }, EDGE: Paint = { scan: 'plain', tint: [0.72, 0.42, 0.06], wet: 0.3 }, BULB: Paint = { scan: 'plain', tint: [1, 0.72, 0.38], glow: 0.8 };

const IRON: Paint = { scan: 'metal-flaking', tint: [0.52, 0.42, 0.34], wet: 0.6, grime: 0.8 }, DARK: Paint = { scan: 'metal-sheet', tint: [0.3, 0.27, 0.25], wet: 0.7, grime: 0.7 };
/** One great wheel round its own middle, its axle along z: two rims with the buckets between them, and the hub */
export function wheel(): Shape {
  const s = new Shape(), { r, arms } = WALK.gaps[0], n = 60;
  const ring = (radius: number, z: number, thick: number): void => { s.tube(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * radius, Math.sin(a) * radius, z] as const; }), thick, IRON, 6); };
  // (its inner ring stays clear of the walkway's edge: only the arms come through)
  for (const z of [-0.5, 0.5]) { ring(r + 0.75, z, 0.17); ring(r - 0.2, z, 0.12); }
  for (let k = 0; k < arms * 4; k++) { const a = ((k + 0.5) / (arms * 4)) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), i = r - 0.2, q = r + 0.7, x = c * q - d * 0.42, y = d * q + c * 0.42; s.quad([c * i, d * i, -0.5], [c * i, d * i, 0.5], [x, y, 0.5], [x, y, -0.5], DARK); s.quad([x, y, -0.5], [x, y, 0.5], [c * i, d * i, 0.5], [c * i, d * i, -0.5], DARK); }
  s.tube([[0, 0, -1.5], [0, 0, 1.5]], 0.62, IRON, 20, true); s.tube([[0, 0, -0.62], [0, 0, 0.62]], 1.1, DARK, 24, true); return s;
}
/** Its arms, two rods and a lattice each, so that the light comes through. They go out in a fine grain where they would stand between the lens and her
 *  (clearWay, captain.ts), so they have an iron of their own */
function arms(): THREE.BufferGeometry {
  const s = new Shape(), { r, arms: n } = WALK.gaps[0];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), at = (u: number, z: number) => [c * u, d * u, z] as const;
    for (const z of [-1, 1]) s.tube([at(0.9, z * 0.2), at(r - 0.2, z * 0.3)], 0.1, IRON, 8); for (let u = 2.4; u < r - 1.8; u += 1.1) s.tube([at(u, -0.24), at(u + 0.55, 0.26), at(u + 1.1, -0.26)], 0.035, DARK, 5);
  }
  const g = s.build(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); return g;
}
const armIron = (): THREE.Material => {
  const m = givesWay(new THREE.MeshStandardNodeMaterial({ roughness: 0.62, metalness: 0.35 })), rust = smoothstep(-0.15, 0.35, mx_noise_float(positionLocal.mul(5)).add(mx_noise_float(positionLocal.mul(17)).mul(0.5)));
  m.colorNode = mix(color(0x2b2826), color(0x6a3a1e), rust); return m;
};

export const nave: BuildPlace = async () => {
  const s = new Set4(), { shape } = s, r = dice(1212), { hx, near, far, piers, pier, gaps } = WALK, { water, roof, door, doorHigh, back } = NAVE, h = pier / 2, WEST = hx + pier + 13, EAST = -hx - pier - 24;
  RUNS.turns = null; RUNS.open = 0;
  // the walkway: iron plates on two girders, a grating with yellow edges where the arms come through, and a rail that stops nobody's eye
  const cuts = [...gaps.map((g) => g.at.z)].sort((a, b) => b - a); let from: number = near + 1.2; const slot = 0.62;
  for (const z of [...cuts, null]) {
    const to = z === null ? far - 0.6 : z + slot; s.floor(-hx, hx, 0, to, from, PLATE, 0.12, { wet: true }); for (let y = to + 0.4; y < from - 0.4; y += 1.9) shape.box([-hx, 0.001, y], [hx, 0.012, y + 0.04], P.black);
    if (z === null) break; s.floor(-hx, hx, 0, z - slot, z + slot, GRATE, 0.05, { unseen: true }); for (let x = -hx + 0.06; x < hx; x += 0.16) shape.box([x, -0.05, z - slot], [x + 0.03, -0.004, z + slot], GRATE); for (const e of [-1, 1]) shape.box([-hx, -0.1, z + e * slot - 0.05], [hx, 0.014, z + e * slot + 0.05], EDGE); from = z - slot;
  }
  for (const x of [-hx + 0.25, hx - 0.25]) shape.box([x - 0.12, -0.75, far], [x + 0.12, -0.12, near + 1], P.iron);
  // (the rail is open where an arm comes through; over it stands a wall nobody sees, so that no blow of hers throws him into the race)
  for (const side of [-1, 1]) {
    const x = side * (hx - 0.05), ends = [near + 1, ...cuts.flatMap((c) => [c + slot, c - slot]), far]; for (let i = 0; i < ends.length; i += 2) { for (const y of [0.55, 1.05]) shape.tube([[x, y, ends[i]], [x, y, ends[i + 1]]], 0.028, P.iron, 6, true); for (let z = ends[i]; z > ends[i + 1] - 0.01; z -= (ends[i] - ends[i + 1]) / Math.max(1, Math.round((ends[i] - ends[i + 1]) / 1.4))) shape.tube([[x, 0, z], [x, 1.05, z]], 0.024, P.iron, 5); }
    s.box(Math.min(x, x + side * 0.4), Math.max(x, x + side * 0.4), 0, 6, far, near + 1, P.iron, { unseen: true, clear: true });
  }
  // the piers: two rows beside the walkway, and one further out on each side
  const rows = [piers[0] + 8.5, ...piers, piers[3] - 8.5]; for (const x of [hx + h + 0.4, -hx - h - 0.4, WEST - h, EAST + h]) for (const z of rows) { if (z < far && Math.abs(x) < 7) continue; s.box(x - h, x + h, water - 2, roof, z - h, z + h, BLOCK, { bevel: 0.12 }); shape.box([x - h - 0.18, water - 2, z - h - 0.18], [x + h + 0.18, 0.35, z + h + 0.18], FOOT, { bevel: 0.08 }); for (const y of [7.5, 16, 25]) shape.box([x - h - 0.1, y, z - h - 0.1], [x + h + 0.1, y + 0.5, z + h + 0.1], FOOT, { bevel: 0.05 }); }
  // the roof under the river: beams from row to row
  shape.box([EAST - 1, roof, far - 12], [WEST + 1, roof + 1, near + 12], ROCK); for (const z of rows) shape.box([EAST, roof - 1.6, z - 1.1], [WEST, roof, z + 1.1], BLOCK);
  // rock at both sides and behind him, and in it the warm wall's door, one person wide
  for (const [a, b] of [[EAST - 2, EAST], [WEST, WEST + 2]]) shape.box([a, water - 2, far - 12], [b, roof, near + 12], ROCK);
  const { half, high } = back; for (const [a, b, y0, y1] of [[EAST, -half, water - 2, roof], [half, WEST, water - 2, roof], [-half, half, high, roof], [-half, half, -1, 0]] as const) s.box(a, b, y0, y1, near + 1, near + 3, ROCK);
  s.box(-half - 0.3, half + 0.3, 0, high + 0.2, near + 3, near + 3.4, P.dark); for (const [a, b, y0, y1] of [[-half - 0.14, -half, 0, high + 0.14], [half, half + 0.14, 0, high + 0.14], [-half - 0.14, half + 0.14, high, high + 0.14]]) shape.box([a, y0, near + 0.9], [b, y1, near + 1.1], P.stone);
  // the wooden wall across the nave, planks as they came, and the double doors in it
  const PLANK: Paint = { ...P.planks, tint: [0.62, 0.44, 0.28] }; for (let x = EAST; x < WEST - 0.1; x += 0.62) { const b = Math.min(WEST, x + 0.6), y0 = Math.abs(x + 0.3) < door ? doorHigh : water - 0.4; shape.box([x, y0, far - 0.55 + 0.05 * r()], [b, 21 + 0.7 * r(), far - 0.4 + 0.08 * r()], PLANK); }
  s.box(EAST, -door, water - 1, 21, far - 0.6, far - 0.35, P.dark, { unseen: true }); s.box(door, WEST, water - 1, 21, far - 0.6, far - 0.35, P.dark, { unseen: true }); s.box(-door, door, 0, 5, far - 0.6, far - 0.35, P.dark, { unseen: true, clear: true });
  for (const y of [3.5, 9, 15, 20]) shape.box([EAST, y, far - 0.4], [WEST, y + 0.32, far - 0.12], P.wood, { bevel: 0.03 }); for (const x of [-door - 0.24, door]) shape.box([x, 0, far - 0.4], [x + 0.24, 3.5, far - 0.1], P.wood, { bevel: 0.03 });
  const leaf = (side: 1 | -1): Shape => { const l = new Shape(), w = door - 0.02, a = side > 0 ? -w : 0, b = side > 0 ? 0 : w; l.box([a, 0.09, -0.05], [b, doorHigh, 0.05], P.red, { bevel: 0.02 }); for (const y of [0.5, 1.7, 2.9]) l.box([a + 0.04, y, 0.05], [b - 0.04, y + 0.16, 0.09], P.wood, { bevel: 0.01 }); const x = side > 0 ? a + 0.16 : b - 0.16; l.box([x - 0.03, 1, 0.05], [x + 0.03, 1.4, 0.12], P.brass); return l; };
  // light under the doors: there is something behind them
  shape.box([-door, 0.012, far - 0.52], [door, 0.075, far - 0.5], { scan: 'plain', tint: [1, 0.72, 0.36], glow: 0.75 });
  // every bulb is lit: strings of them from pier to pier, and lamps on the piers at a hand's reach
  for (const side of [-1, 1]) for (const y of [3.7, 8.6, 14.5]) for (let i = 0; i < piers.length - 1; i++) { const x = side * (hx + 0.45), a = piers[i] - h, b = piers[i + 1] + h, line: [number, number, number][] = []; for (let k = 0; k <= 6; k++) line.push([x, y - 2.2 * (k / 6) * (1 - k / 6), a + ((b - a) * k) / 6]); shape.tube(line, 0.012, P.black, 4); for (const [bx, by, bz] of line.slice(1, 6)) shape.box([bx - 0.05, by - 0.16, bz - 0.05], [bx + 0.05, by - 0.03, bz + 0.05], BULB, { bevel: 0.03 }); }
  for (const z of piers) for (const side of [-1, 1]) { s.lamp([side * (hx + 0.25), 2.75, z], GOLD, 17, 10); if (z > -10) shape.lamp({ at: [side * (hx + 1.2), 9, z - 4.2], colour: GOLD, power: 60, reach: 18, kind: 'lamp' }); }
  for (const [x, y, z] of [[-15, 7, 2], [-15, 7, -10], [-22, 19, -4]] as const) shape.lamp({ at: [x, y, z], colour: GOLD, power: 130, reach: 26, kind: 'lamp' });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(WEST - EAST, near - far + 26).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x030404, roughness: 0.22, metalness: 0, envMapIntensity: 0.25 })); pool.position.set((WEST + EAST) / 2, water, (near + far) / 2); pool.name = 'the black water';
  const turnOf = (i: number, t: number): number => RUNS.turns?.[i]?.turn ?? (gaps[i].from + t / gaps[i].every) * ((Math.PI * 2) / gaps[i].arms), wheels = gaps.map((g, i) => ({ shape: wheel(), at: (t: number, m: THREE.Matrix4): void => { m.makeRotationZ(turnOf(i, t)); m.setPosition(g.at.x + g.aside, g.at.y + g.up, g.at.z); } }));
  const geo = arms(), iron = armIron(), spokes = gaps.map((g) => { const m = new THREE.Mesh(geo, iron); m.position.set(g.at.x + g.aside, g.at.y + g.up, g.at.z); m.castShadow = m.receiveShadow = true; m.name = 'the arms of a wheel'; return m; }); let seconds = 0;
  const doors = ([1, -1] as const).map((side) => ({ shape: leaf(side), at: (_: number, m: THREE.Matrix4): void => { m.makeRotationY(side * -RUNS.open * 1.9); m.setPosition(side * door, 0, far - 0.45); } }));
  return {
    look: { shapes: { all: shape }, wet: s.wet, movers: [...wheels, ...doors] }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, things: [pool, ...spokes], draw(dt) { seconds += dt; spokes.forEach((m, i) => { m.rotation.z = turnOf(i, seconds); }); }, lights: { clock: 21, open: 0.25, faces: 0.9 }, gone: water - 0.6,
    marks: { start: mark(0, 0, near), helmets: mark(0, 0, near - 5.4), yip: { at: WALK.at, facing: 0 }, doors: mark(0, 0, far + 4.4), after: mark(0.8, 0, far + 3.4) }, box: { min: V(-hx, -0.5, far), max: V(hx, 2, near + 1) },
  };
};

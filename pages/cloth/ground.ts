// The ground the projector is tried on: a yard with houses round it, a covered bridge across, and a sheet as big as a block of
// flats hanging from it. People eat their supper in front; behind it is a gantry with the projector and room to fight. A test
// ground: not the city, and not a plan of it.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WARM, coveredBridge, lantern, rail } from '../../src/look/parts/parts';
import { Shape, type Paint, type V3 } from '../../src/look/parts/shape';
import { solidsOf } from '../../src/look/light/air';
import { dice, house, type Kind } from '../../src/look/stand/street';
import type { Source } from '../../src/look/light/light';
import type { BeamOpts } from '../../src/screens/beam';
import { lampsOf, type Beam as Glow } from '../../src/screens/lamps';
import type { Screen } from '../../src/screens/screens';
import type { Ground } from '../screens/stage';

/** the boards of the gantry; the lens is 0.95 m over them, and the cloth 28 m from the lens */
export const BOARDS = 13.55, LENS: V3 = [0, BOARDS + 0.95, -28], CLOTH: V3 = [0, BOARDS + 0.95, 0];
export const THROW: BeamOpts = { from: LENS, to: CLOTH, wide: 39, behind: true, bright: 2.3, astray: 0.028 };
/** for the lamps of the cloth's light on the yard: the numbers of a screen of its size */
export const AS_SCREEN: Screen = { id: 'cloth', kind: 'lamps', at: [0, 2.6, 5], turn: 0, lean: 10, wide: 40, tall: 22, bright: 0.7 };
export interface Yard extends Ground { beams: Glow[]; seats: V3[] }

export function yard(): Yard {
  const s = new Shape(), street = new Shape(), r = dice(12), side: Kind[] = ['shop', 'shut', 'open', 'shop', 'closed', 'shop', 'blank'], STEEL: Paint = { scan: 'metal-flaking', tint: [0.42, 0.44, 0.48], wet: 0.9, grime: 0.8 }, PLATE: Paint = { scan: 'metal-sheet', tint: [0.34, 0.35, 0.38], wet: 0.9, grime: 1 };
  s.at([-27, 0, 46], 90, () => house(s, 14, 8, 71, side)); s.at([27, 0, -15.6], -90, () => house(s, 14, 9, 88, [...side].reverse())); s.at([-27, 0, -44], 0, () => house(s, 12, 8, 15, side));
  const deck: Paint = { scan: 'paving-slabs', tint: [0.62, 0.64, 0.7], wet: 1, grime: 0.5 }; street.quad([-28, 0, 70], [28, 0, 70], [28, 0, -45], [-28, 0, -45], deck);
  s.at([0, 26.9, -0.6], 0, () => coveredBridge(s, { long: 54, wide: 3, seed: 7 })); for (let x = -24; x <= 24; x += 6) s.lamp({ at: [x, 28.8, 0.6], colour: WARM, power: 14, reach: 8, kind: 'lamp' });
  // its ropes: to the bridge above, and to the houses, so that the wind does not take it
  const rope: Paint = { scan: 'plain', tint: [0.16, 0.13, 0.09] }; for (let x = -19.5; x <= 19.6; x += 3) s.tube([[x, 25.6, 0], [x, 27, 0]], 0.025, rope, 5); for (const x of [-1, 1]) for (const y of [4, 10, 17, 24]) s.tube([[x * 20, y, 0.05], [x * 23.6, y - 0.35, 0], [x * 27, y + 0.3, -0.2]], 0.022, rope, 5);
  // the gantry behind it
  s.at([0, BOARDS, -25.6], 0, () => {
    s.box([-7.5, -0.12, -4.4], [7.5, 0, 2.2], PLATE); for (const z of [-4.2, 2.0]) s.box([-7.5, -0.45, z - 0.1], [7.5, -0.12, z + 0.1], STEEL); for (const x of [-6.8, 0, 6.8]) for (const z of [-4.2, 2.0]) s.box([x - 0.13, -BOARDS, z - 0.13], [x + 0.13, -0.45, z + 0.13], STEEL);
    // (no rail where the light goes through)
    rail(s, [[-7.5, 0, -4.3], [7.5, 0, -4.3]], { paint: STEEL }); rail(s, [[-7.5, 0, 2.1], [-4.6, 0, 2.1]], { paint: STEEL }); rail(s, [[4.6, 0, 2.1], [7.5, 0, 2.1]], { paint: STEEL });
    s.lamp({ at: [-5.8, 2.6, -3.6], colour: WARM, power: 7, reach: 7, kind: 'lamp' }); s.at([-5.8, 2.75, -3.6], 0, () => lantern(s, { size: 0.42 })); s.tube([[-5.8, 0, -4.2], [-5.8, 3.05, -4.2], [-5.8, 3.05, -3.6]], 0.03, STEEL, 6);
    // the projector: a box on legs, two reels, and a pipe that lets its heat out
    s.at([0, 0, -2.4], 0, () => { const HOUSE: Paint = { scan: 'metal-sheet', tint: [0.2, 0.24, 0.22], wet: 0.4, grime: 0.6 }, BRASS: Paint = { scan: 'plain', tint: [0.55, 0.4, 0.16], metal: 1, wet: 0.7 }; s.box([-0.24, 0.62, -1.15], [0.24, 1.3, -0.24], HOUSE, { bevel: 0.03 }); for (const x of [-0.2, 0.2]) for (const z of [-1.05, -0.35]) s.tube([[x, 0.64, z], [x * 1.7, 0, z * 1.1]], 0.024, STEEL, 6); s.tube([[0, 0.95, -0.26], [0, 0.95, -0.03]], 0.085, BRASS, 14, true); s.tube([[0, 1.3, -0.9], [0, 2.1, -0.9], [0.4, 2.5, -1.2]], 0.07, HOUSE, 10); for (const [y, z] of [[1.62, -0.5], [0.42, -0.72]]) s.tube([[0.09, y, z], [0.13, y, z]], 0.26, HOUSE, 20, true); });
    // the steel cabinet with a cable to every street
    s.at([5.4, 0, -3.4], 0, () => { s.box([-0.7, 0, -0.35], [0.7, 2, 0.35], { scan: 'metal-sheet', tint: [0.36, 0.42, 0.4], wet: 0.6, grime: 0.8 }, { bevel: 0.02 }); for (let i = 0; i < 9; i++) s.tube([[-0.6 + i * 0.15, 2, 0], [-0.7 + i * 0.17, 2.9 + r() * 0.4, -0.3], [-3 + i * 0.8, 5.5 + r() * 2, -8]], 0.02, { scan: 'plain', tint: [0.02, 0.02, 0.022] }, 5); });
  });
  // benches in bent rows, with a way through the middle, and lanterns over them on two lines
  const seats: V3[] = [], WOOD: Paint = { scan: 'wood-dark', tint: [0.75, 0.6, 0.5], wet: 0.7 };
  for (let row = 0; row < 13; row++) { const z = 13 + row * 2.35; for (const m of [-1, 1]) for (let b = 0; b < 4; b++) { const x = m * (3.2 + b * 4.4), bend = (x * x) / 95; if (Math.abs(x) > 21) continue; s.at([x, 0, z - bend], (Math.atan((2 * x) / 95) * -180) / Math.PI, () => { s.box([-1.9, 0.38, -0.17], [1.9, 0.44, 0.17], WOOD); for (const k of [-1.6, 1.6]) s.box([k - 0.04, 0, -0.14], [k + 0.04, 0.38, 0.14], WOOD); }); for (let i = 0; i < 6; i++) if (r() < 0.86) seats.push([x - 1.6 + i * 0.64 + (r() - 0.5) * 0.12, 0.44, z - bend + (r() - 0.5) * 0.08]); } }
  for (const z of [22, 34]) { const line: V3[] = Array.from({ length: 13 }, (_, i) => [-26 + i * 4.33, 7.6 - Math.sin((i / 12) * Math.PI) * 1.5, z]); s.tube(line, 0.012, rope, 4); line.slice(1, -1).forEach((p, i) => { if (i % 2 || Math.abs(p[0]) < 14) return; s.at([p[0], p[1] - 0.3, z], 0, () => lantern(s, { size: 0.34 })); s.lamp({ at: [p[0], p[1] - 0.7, z], colour: [1, 0.45, 0.14], power: 3.2, reach: 6.5, kind: 'lamp' }); }); }
  const lamps = s.lamps.map((l): Source => ({ ...l, circuit: 1 })), glow = lampsOf([{ ...AS_SCREEN, circuit: 1 }]);
  return { shape: s, street, solids: solidsOf([[[-28, -2, -46], [28, -0.05, 70]], [[-42, 0, -46], [-29.4, 27, 47]], [[29.4, 0, -46], [42, 30, 47]], [[-42, 0, -58], [42, 27, -46.4]], [[-27, 26.6, -2.2], [27, 30, 1]], [[-7.5, BOARDS - 0.4, -30], [7.5, BOARDS, -23.4]]]),
    sources: [...lamps, ...glow.sources], first: lamps.length, beams: glow.beams, seats, districts: [{ id: 'yard', streets: [{ circuit: 1, lo: [-45, -3, -60], hi: [45, 40, 72] }] }],
    spots: { crowd: { eye: [2.2, 2.35, 45], yaw: 3, pitch: 13, fov: 54 }, table: { eye: [-6.5, 1.75, 29], yaw: -9, pitch: 21, fov: 74 }, foot: { eye: [-13, 1.65, 7.5], yaw: -38, pitch: 38, fov: 80 }, gantry: { eye: [-5.6, BOARDS + 1.75, -29.2], yaw: -128, pitch: 1, fov: 66 }, side: { eye: [-7.2, BOARDS + 1.6, -23.6], yaw: -70, pitch: 1, fov: 58 }, over: { eye: [22, 17, 40], yaw: 32, pitch: -6, fov: 60 } } };
}

const paint = (g: THREE.BufferGeometry, k: number): THREE.BufferGeometry => { const n = g.attributes.position.count, q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(k), 3)); void n; return q; };
const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, rz = 0): THREE.BufferGeometry => g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), new THREE.Vector3(1, 1, 1)));
/** People on benches with a bowl, seen from behind and dark: one draw, about 900 triangles each. They face -z. Stand-ins for the crowd's own. */
export function sitters(seats: readonly V3[], seed = 3): THREE.InstancedMesh {
  const parts = [paint(put(new THREE.CapsuleGeometry(0.17, 0.3, 4, 12).scale(1.18, 1, 0.78), 0, 0.3, 0, -0.1), 1), paint(put(new THREE.SphereGeometry(0.105, 14, 10).scale(0.88, 1.12, 1), 0, 0.745, -0.07), 0.22), paint(put(new THREE.CylinderGeometry(0.05, 0.058, 0.1, 8), 0, 0.61, -0.035), 1.5), paint(put(new THREE.CapsuleGeometry(0.05, 0.24, 3, 8), -0.215, 0.36, -0.06, 0.5, 0.12), 1), paint(put(new THREE.CapsuleGeometry(0.05, 0.24, 3, 8), 0.215, 0.36, -0.06, 0.5, -0.12), 1), paint(put(new THREE.CapsuleGeometry(0.042, 0.2, 3, 8), -0.14, 0.34, -0.24, 1.75), 1), paint(put(new THREE.CapsuleGeometry(0.042, 0.2, 3, 8), 0.14, 0.34, -0.24, 1.75), 1), paint(put(new THREE.CapsuleGeometry(0.075, 0.34, 3, 8), -0.1, 0.05, -0.2, Math.PI / 2), 0.7), paint(put(new THREE.CapsuleGeometry(0.075, 0.34, 3, 8), 0.1, 0.05, -0.2, Math.PI / 2), 0.7), paint(put(new THREE.CapsuleGeometry(0.052, 0.3, 3, 8), -0.1, -0.2, -0.4), 0.6), paint(put(new THREE.CapsuleGeometry(0.052, 0.3, 3, 8), 0.1, -0.2, -0.4), 0.6), paint(put(new THREE.SphereGeometry(0.065, 10, 5, 0, Math.PI * 2, 1.5, 1.6), 0, 0.42, -0.36), 3)];
  const mesh = new THREE.InstancedMesh(mergeGeometries(parts), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.85 }), Math.max(1, seats.length)), r = dice(seed), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  seats.forEach(([x, y, z], i) => { const k = 0.9 + r() * 0.16; q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.16, (r() - 0.5) * 0.7 + Math.atan(x / 48), (r() - 0.5) * 0.14)); mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y + 0.02, z), q, new THREE.Vector3(k * (0.94 + r() * 0.16), k, k))); mesh.setColorAt(i, c.setHSL([0.6, 0.06, 0.95, 0.12, 0.45][Math.floor(r() * 5)], 0.12 + r() * 0.35, 0.06 + r() * 0.13)); });
  mesh.name = 'Yard • people at supper'; mesh.frustumCulled = false; mesh.receiveShadow = true; return mesh;
}

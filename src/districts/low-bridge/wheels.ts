// The paper wind wheels of the low bridge: one on a stick every two metres of its rails, and two gates full of them. The draught out of the tower turns them all the same way, some faster than others.
import * as THREE from 'three/webgpu';
import { GATES, LOOT } from './deck';
import { BRIDGE, by, ring, SLANT, Y } from './where';

const SAILS = 6, COLOURS: readonly (readonly [number, number, number])[] = [[.72, .03, .02], [.86, .42, .03], [.03, .36, .3], [.75, .16, .24], [.05, .2, .5], [.8, .68, .42]];
/** a wheel one metre across: six folded sails, each darker where it bends, and a brass pin */
function wheel(): THREE.BufferGeometry {
  const at: number[] = [], tone: number[] = [], put = (x: number, y: number, z: number, c: number): void => { at.push(x, y, z); tone.push(c, c, c); };
  for (let k = 0; k < SAILS; k++) { const a = k / SAILS * Math.PI * 2, b = a + Math.PI * 2 / SAILS * .82, p = (t: number, r: number, z: number, c: number): void => put(Math.cos(t) * r, Math.sin(t) * r, z, c); p(a, .02, .02, .7); p(a, .5, 0, 1); p(b, .47, .1, .55); p(a, .02, .02, .7); p(b, .47, .1, .55); p(b, .2, .13, .95); }
  for (let k = 0; k < 6; k++) { const t = (n: number): number => n / 6 * Math.PI * 2; put(0, 0, .16, 1.6); put(Math.cos(t(k)) * .05, Math.sin(t(k)) * .05, .15, 1.2); put(Math.cos(t(k + 1)) * .05, Math.sin(t(k + 1)) * .05, .15, 1.2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.computeVertexNormals(); return g;
}
interface One { x: number; y: number; z: number; /** where it looks, degrees */ turn: number; size: number; speed: number; colour: number }
/** all wheels, and how high each stick is that carries one; those in the gates hang on cords */
function placed(): { all: One[]; sticks: (readonly [x: number, z: number, high: number])[] } {
  const all: One[] = [], sticks: (readonly [number, number, number])[] = []; let i = 0;
  const stick = (x: number, z: number, turn: number): void => { const high = 1.72 + ((i * 7) % 5) * .13; sticks.push([x, z, high]); all.push({ x, y: Y + high, z, turn, size: .52 + ((i * 5) % 4) * .09, speed: 1.3 + ((i * 11) % 7) * .32, colour: (i * 5 + (i >> 2)) % COLOURS.length }); i++; };
  for (const e of [-1, 1]) { for (let x = BRIDGE.x0 + 2; x < -50; x += 1.95) stick(x, BRIDGE.z + e * (BRIDGE.half + .02), -90); for (let k = 0; k < 7; k++) { const [x, z] = by(SLANT, -7.6 + k * 2.3, e * (SLANT.half + .02)); stick(x, z, -90 + SLANT.turn); } }
  for (const x of GATES) for (let k = -4; k <= 4; k++) for (const upper of [false, true]) all.push({ x: x - .1, y: Y + (upper ? 3.87 : 3.32), z: BRIDGE.z + k * .6 + (upper ? .3 : 0), turn: -90, size: .56, speed: 1.6 + ((k + 9) * 13 % 7) * .3, colour: (k + 4 + (upper ? 3 : 0)) % COLOURS.length });
  // the breakers' loot on their walls, close together and with gaps: they have the wind now, so these turn twice as fast
  for (const [w, deg] of LOOT.at.entries()) for (const [j, h] of LOOT.bars.entries()) for (let k = -4; k <= 4; k++) { const n = w * 60 + j * 9 + k + 4; if (n * 7 % 11 === 3 || (j === 0 && n * 5 % 3 === 0)) continue; const a = (deg + 180) * Math.PI / 180, u = k * .8 + (j % 2 ? .28 : -.06), [x, z] = ring(deg, LOOT.r - .1); all.push({ x: x + Math.cos(a) * u, y: Y + h, z: z - Math.sin(a) * u, turn: deg + 180, size: .58 + n * 5 % 4 * .11, speed: 2.8 + n * 11 % 7 * .5, colour: (n * 5 + (n >> 2)) % COLOURS.length }); }
  return { all, sticks };
}
export function wheels(): { things: THREE.Object3D[]; draw(dt: number): void } {
  const { all, sticks } = placed(), mesh = new THREE.InstancedMesh(wheel(), new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), all.length), wood = new THREE.InstancedMesh(new THREE.CylinderGeometry(.013, .016, 1, 5), new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(.42, .28, .11), roughness: .9 }), sticks.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), r = new THREE.Quaternion(), p = new THREE.Vector3(), size = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), OUT = new THREE.Vector3(0, 0, 1), base = all.map((w) => new THREE.Quaternion().setFromAxisAngle(UP, w.turn * Math.PI / 180)), c = new THREE.Color(); mesh.name = 'wind wheels'; wood.name = 'their sticks';
  for (const [i, w] of all.entries()) mesh.setColorAt(i, c.setRGB(...COLOURS[w.colour]!)); for (const [i, [x, z, high]] of sticks.entries()) wood.setMatrixAt(i, m.compose(p.set(x, Y + high - .5, z), q.identity(), size.set(1, 1, 1)));
  let t = 0; const lay = (): void => { const gust = t * .8 + Math.sin(t * .31) * .9 + Math.sin(t * .83) * .3; for (const [i, w] of all.entries()) mesh.setMatrixAt(i, m.compose(p.set(w.x, w.y, w.z), q.copy(base[i]!).multiply(r.setFromAxisAngle(OUT, -gust * w.speed - i)), size.setScalar(w.size))); mesh.instanceMatrix.needsUpdate = true; };
  lay(); mesh.computeBoundingSphere(); wood.computeBoundingSphere(); for (const o of [mesh, wood]) { o.castShadow = false; o.receiveShadow = true; }
  return { things: [mesh, wood], draw(dt) { t += dt; lay(); } };
}

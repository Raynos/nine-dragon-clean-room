// The wind on the Kite Roofs, made visible: scraps of paper that rise in every column as fast as the air does, ribbons on masts round it that stand
// upwards, and over each a kite that says how high it goes. All of it by formula and in few draws; the columns are those he flies in (air.ts).
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { positionLocal } from 'three/tsl';
import { instanceIndex, sin, uniform, uv, vec3 } from '../../look/tsl';
import { GUSTS, type Gust } from './air';
import { COURSE } from './race';
import { HALF, STREET, middle } from './where';

/** m: how high a mast is, and how long the ribbon that stands up from it */
export const MAST = 1.9, LONG = 3.6;
const SCRAPS = 90, MASTS = 7, /** streaks of dust in a column */ STREAKS = 16, luck = (n: number): number => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const PAPER = [0xd8431f, 0xe9b23a, 0xf0e6cf, 0x3b8f97] as const;
/** the masts round a column, where there is something to stand on */
export function mastsOf(g: Gust): { x: number; y: number; z: number; turn: number }[] {
  return Array.from({ length: MASTS }, (_, i) => { const a = (i + .5) / MASTS * Math.PI * 2, x = g.x + Math.cos(a) * (g.r + .25), z = g.z + Math.sin(a) * (g.r + .25); return { x, y: x < middle(z) + HALF ? STREET : 395, z, turn: a }; }).filter((m) => m.x > middle(m.z) - HALF + .1);
}
/** how far the upper end of a ribbon is from its mast after so many seconds: the same sums as its picture's */
export const tipOf = (i: number, s: number, turn: number): readonly [number, number] => { const x = Math.sin(7 - s * 9 + i * 1.9) * .34, z = Math.sin(5 - s * 7 + i) * .22; return [x * Math.cos(turn) + z * Math.sin(turn), z * Math.cos(turn) - x * Math.sin(turn)]; };
/** a swallow of paper on cane, a wing's span wide, nose up, facing +z; two long tails */
export function kiteShape(colour: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], c = new THREE.Color(colour), pale = new THREE.Color(0xf3ead2), ink = new THREE.Color(0x1c1a19);
  const sheet = (pts: readonly (readonly [number, number, number])[], by: THREE.Color): void => { const g = new THREE.BufferGeometry(), v: number[] = [], k: number[] = []; for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0]!, pts[i]!, pts[i + 1]!]) { v.push(...p); k.push(by.r, by.g, by.b); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k, 3)); g.computeVertexNormals(); parts.push(g); };
  sheet([[-.22, -.55, 0], [.22, -.55, 0], [.3, .35, .1], [0, .72, .12], [-.3, .35, .1]], pale);
  for (const e of [-1, 1]) { sheet([[e * .24, .34, .1], [e * 1.7, .78, -.18], [e * 1.25, .1, -.1], [e * .22, -.12, .06]], c); sheet([[e * .8, .42, .02], [e * 1.55, .7, -.13], [e * 1.2, .24, -.06]], ink); sheet([[e * .06, -.5, 0], [e * .22, -.5, 0], [e * .62, -1.75, -.05], [e * .4, -1.5, -.05]], c); }
  sheet([[-.1, .4, .125], [.1, .4, .125], [.07, .56, .13], [-.07, .56, .13]], ink); return mergeGeometries(parts)!;
}
export interface Blown { group: THREE.Group; draw(dt: number): void; end(): void }
export function blown(gusts: readonly Gust[] = GUSTS): Blown {
  const group = new THREE.Group(), t = uniform(0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), at = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0), colour = new THREE.Color(); group.name = 'the wind over the roofs';
  const soft = (): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ roughness: .85, side: THREE.DoubleSide });
  const scraps = new THREE.InstancedMesh(new THREE.PlaneGeometry(.3, .44), soft(), gusts.length * SCRAPS);
  // (positionLocal and not positionGeometry: by then each ribbon is in its own place)
  const ribbon = soft(), wave = uv().y, beat = sin(wave.mul(7).sub(t.mul(9)).add(instanceIndex.toFloat().mul(1.9))); ribbon.positionNode = positionLocal.add(vec3(beat.mul(wave).mul(.34), 0, sin(wave.mul(5).sub(t.mul(7)).add(instanceIndex.toFloat())).mul(wave).mul(.22)));
  const masts = gusts.flatMap((g) => mastsOf(g).map((x) => ({ ...x, g }))), ribbons = new THREE.InstancedMesh(mergeGeometries([0, Math.PI / 2].map((a) => new THREE.PlaneGeometry(.42, LONG, 1, 14).translate(0, LONG / 2, 0).rotateY(a)))!, ribbon, masts.length), poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .055, MAST + .1, 6).translate(0, MAST / 2, 0), new THREE.MeshStandardNodeMaterial({ color: 0x9a7236, roughness: .7 }), masts.length);
  gusts.forEach((g, i) => { for (let k = 0; k < SCRAPS; k++) scraps.setColorAt(i * SCRAPS + k, colour.setHex(k % 3 ? g.colour : PAPER[k % PAPER.length]!)); });
  masts.forEach((x, i) => { q.setFromAxisAngle(up, x.turn); poles.setMatrixAt(i, m.compose(at.set(x.x, x.y, x.z), q, one)); ribbons.setMatrixAt(i, m.compose(at.set(x.x, x.y + MAST, x.z), q, one)); ribbons.setColorAt(i, colour.setHex(x.g.colour)); });
  // dust: pale streaks, taller than a man, that thin out at both ends
  const air = new THREE.MeshBasicNodeMaterial({ color: 0xf2e6cc, transparent: true, depthWrite: false, side: THREE.DoubleSide }), thin = sin(uv().y.mul(Math.PI)).mul(sin(uv().x.mul(Math.PI))); air.opacityNode = thin.mul(.34);
  const dust = new THREE.InstancedMesh(mergeGeometries([0, Math.PI / 2].map((a) => new THREE.PlaneGeometry(.34, 5).rotateY(a)))!, air, gusts.length * STREAKS); dust.frustumCulled = false; group.add(dust);
  const string = new THREE.MeshStandardNodeMaterial({ color: 0xd9d2c0, roughness: .6 }), kites = gusts.map((g, i) => {
    const by = soft(); by.vertexColors = true; const kite = new THREE.Mesh(kiteShape(g.colour), by), line = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, 1, 4).translate(0, .5, 0), string); kite.scale.setScalar(1.9); kite.castShadow = true;
    const foot = mastsOf(g)[0] ?? { x: g.x, y: g.y0, z: g.z }; group.add(kite, line); return { g, kite, line, foot: new THREE.Vector3(foot.x, foot.y + MAST, foot.z), n: i * 2.3 };
  });
  // the hoops of the race hang on wires, and each wire on a kite (their ends: src/zone/open/races.ts)
  const held = COURSE.gates.filter((g) => g.flown).flatMap((g, i) => [-1, 1].map((e) => ({ x: g.at.x + Math.cos(g.yaw) * 4.6 * e, y: g.at.y + 3.1, z: g.at.z - Math.sin(g.yaw) * 4.6 * e, turn: g.yaw + Math.PI, n: i * 1.7 + e }))), paired = soft(); paired.vertexColors = true;
  const small = new THREE.InstancedMesh(kiteShape(0xd8431f), paired, held.length); small.frustumCulled = false; small.castShadow = true; group.add(small);
  for (const x of [scraps, ribbons, poles]) { x.frustumCulled = false; x.castShadow = x === poles; group.add(x); }
  let s = 0; const to = new THREE.Vector3();
  const draw = (dt: number): void => {
    s += dt; t.value = s;
    gusts.forEach((g, i) => { const high = g.y1 - g.y0; for (let k = 0; k < SCRAPS; k++) { const n = i * SCRAPS + k, way = (luck(n) + s * g.lift * (.8 + luck(n + 900) * .4) / high) % 1, r = g.r * Math.sqrt(luck(n + 300)) * (.75 + .25 * Math.sin(way * 5 + n)), a = luck(n + 600) * 6.283 + way * 7, size = Math.min(1, way * 9, (1 - way) * 6); m.compose(at.set(g.x + Math.cos(a) * r, g.y0 + way * high, g.z + Math.sin(a) * r), q.setFromEuler(e.set(s * 3.1 + n, s * 2.3 + n * 2, n)), one.setScalar(size)); scraps.setMatrixAt(n, m); } }); one.setScalar(1); scraps.instanceMatrix.needsUpdate = true;
    gusts.forEach((g, i) => { const high = g.y1 - g.y0; for (let k = 0; k < STREAKS; k++) { const n = 5000 + i * STREAKS + k, way = (luck(n) + s * g.lift / high) % 1, a = luck(n + 600) * 6.283 + way * 2, d = g.r * (.35 + .6 * luck(n + 300)); dust.setMatrixAt(i * STREAKS + k, m.compose(at.set(g.x + Math.cos(a) * d, g.y0 + way * high, g.z + Math.sin(a) * d), q.setFromAxisAngle(up, a), one.setScalar(Math.min(1, way * 6, (1 - way) * 6)))); } }); one.setScalar(1); dust.instanceMatrix.needsUpdate = true;
    held.forEach((h, i) => { small.setMatrixAt(i, m.compose(at.set(h.x, h.y + .3 + Math.sin(s * 1.1 + h.n) * .12, h.z), q.setFromEuler(e.set(-.5, h.turn + Math.sin(s * .6 + h.n) * .3, Math.sin(s * .9 + h.n) * .2)), one)); }); small.instanceMatrix.needsUpdate = true;
    for (const { g, kite, line, foot, n } of kites) { kite.position.set(g.x + Math.sin(s * .5 + n) * 1.6, g.y1 + 3 + Math.sin(s * .83 + n) * .8, g.z + Math.cos(s * .43 + n) * 1.6); kite.rotation.set(-.5 + Math.sin(s * 1.3 + n) * .1, Math.PI * .75 + Math.sin(s * .37 + n) * .5, Math.sin(s * .9 + n) * .22); to.copy(kite.position).sub(foot); const long = to.length(); line.position.copy(foot); line.quaternion.setFromUnitVectors(up, to.divideScalar(long)); line.scale.set(1, long, 1); }
  };
  draw(0); return { group, draw, end() { group.removeFromParent(); group.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); } };
}

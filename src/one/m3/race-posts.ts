// What the roof race puts on the roofs of the stair street (roofs.ts), and nothing of the street's own: iron posts with a green lantern that the hook
// bites, and at the lower end a scaffold with a net, which stops whoever comes in under the umbrella too fast.
import * as THREE from 'three/webgpu';
import type { Anchor, Vec } from '../../core/hook';
import type { Place, Solid } from '../../core/place';
import { boxesByCell } from '../../core/space';
import { block } from '../../kit/grey';
import { lanternShape, paper } from '../../life/hoops';
import type { Lamp } from '../../look/parts/shape';
import { max, step, uv, vec2 } from '../../look/tsl';
import { TOPS } from './roofs';

const OF = 'roof race';
/** where a post stands, which way its arm goes, and where he comes down. `HIGH`: how far up the lantern hangs (m) */
export interface Post { id: string; at: Vec; arm: readonly [x: number, z: number]; land: Vec }
const HIGH = 3.3;
const post = (id: string, x: number, y: number, z: number, arm: Post['arm'], lx: number, lz: number): Post => ({ id, at: { x, y, z }, arm, land: { x: lx, y: y + 0.05, z: lz } });
const side = (id: 'w1' | 'w2' | 'w4' | 'w5' | 'e3' | 'e4' | 'e6', z: number): Post => { const s = id[0] === 'w' ? -1 : 1; return post(id, s * 4.95, TOPS[id], z, [-s * 0.75, 0], s * 6.3, z); };
export const POSTS: readonly Post[] = [
  post('theatre', 1.6, TOPS.theatre, -0.55, [0, 0.75], 1.6, -2.1), post('foot', 0.9, TOPS.end, 47.6, [0, -0.75], 1.4, 49),
  side('w1', 7.1), side('w2', 10.8), side('w4', 24.6), side('w5', 31.2), side('e3', 15), side('e4', 25.4), side('e6', 38.2),
];
/** (the lantern hangs out over the street: from down there nothing is between it and him) */
const lanternAt = (p: Post): Vec => ({ x: p.at.x + p.arm[0], y: p.at.y + HIGH, z: p.at.z + p.arm[1] });
export const HOOKS: readonly Anchor[] = POSTS.map((p) => ({ id: `race ${p.id}`, ...lanternAt(p), land: p.land, of: OF, first: false }));
/** this one is taken before all others that are in reach, or none of them */
export const leads = (id: string | null): void => { for (const h of HOOKS) h.first = h.id === `race ${id}`; };
/** the two houses at the lower end: from x to x, and from which height the net goes up */
const NET = { x: [-6, 6], low: 2.13, high: TOPS.end + 6, z: 53 } as const;

/** (the posts are none: a pole as thin as that would stand between him and the next hook, and he would not see why it doesn't bite) */
export const raceSolids = (): Solid[] => [{ ...block(NET.x[0], NET.x[1], NET.low, NET.high, NET.z, NET.z + 0.12), of: OF }];
const has = new WeakSet<Place>();
/** solids and hooks, once for a place: he may leave it and come back */
export function putUp(place: Place): void {
  if (has.has(place)) return; has.add(place); const { phys } = place;
  for (const [id, boxes] of boxesByCell(raceSolids())) if (phys.hasCell(id)) phys.addBuilding(id, OF, boxes); else place.addCell(id, { boxes, anchors: [], updrafts: [] });
  place.anchors.add(HOOKS);
}
/** their light is the place's own (index.ts), for lamps are baked with the street */
export const raceLamps = (): Lamp[] => POSTS.map((p) => { const l = lanternAt(p); return { at: [l.x, l.y, l.z], colour: [0.2, 1, 0.72], power: 13, reach: 7, kind: 'lamp' }; });

function posts(): THREE.Object3D[] {
  const iron = new THREE.MeshStandardNodeMaterial({ color: 0x3b3733, roughness: 0.55, metalness: 0.7 }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), n = POSTS.length;
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, HIGH + 0.35, 8), iron, n), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), iron, n), lamp = new THREE.InstancedMesh(lanternShape(0.24), paper(0x3fd6a8, 1.5), n);
  POSTS.forEach((p, i) => {
    const l = lanternAt(p), [dx, dz] = p.arm, long = Math.hypot(dx, dz); pole.setMatrixAt(i, m.makeTranslation(p.at.x, p.at.y + (HIGH + 0.35) / 2, p.at.z)); q.setFromAxisAngle(up, Math.atan2(dx, dz));
    arm.setMatrixAt(i, m.compose(new THREE.Vector3(p.at.x + dx / 2, l.y + 0.3, p.at.z + dz / 2), q, new THREE.Vector3(1, 1, long + 0.1))); lamp.setMatrixAt(i, m.makeTranslation(l.x, l.y, l.z));
  });
  pole.castShadow = arm.castShadow = true; for (const x of [pole, arm, lamp]) x.frustumCulled = false; return [pole, arm, lamp];
}
/** bamboo, and a green builder's net tied to it */
function scaffold(): THREE.Object3D[] {
  const at: [number, number, number, number, number, number][] = [], { x: [x0, x1], low, high, z } = NET, T = 0.075;
  for (let i = 0; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8, up = 0.25 * ((i * 7) % 3); at.push([x, (low + high + up) / 2, z + 0.12, T, high + up - low, T]); }
  for (let y = low + 0.6; y < high; y += 1.35) at.push([(x0 + x1) / 2, y, z + 0.03, x1 - x0 + 0.7, T * 0.85, T * 0.85]);
  const canes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), new THREE.MeshStandardNodeMaterial({ color: 0x8d6a35, roughness: 0.6 }), at.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), s = new THREE.Vector3();
  at.forEach(([x, y, d, sx, sy, sz], i) => { const flat = sx > sy; q.setFromAxisAngle(axis, flat ? Math.PI / 2 : 0); canes.setMatrixAt(i, m.compose(v.set(x, y, d), q, flat ? s.set(sy, sx, sz) : s.set(sx, sy, sz))); }); canes.castShadow = true; canes.frustumCulled = false;
  const g = new THREE.PlaneGeometry(x1 - x0, high - low - 0.3, 48, 20), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(Math.sin(p.getX(i) * 2.05)) * Math.abs(Math.sin((p.getY(i) + 1) * 2.3)) * 0.13); g.computeVertexNormals();
  const thread = uv().mul(vec2(260, 150)).fract(), web = step(0.62, max(thread.x, thread.y)), cloth = new THREE.MeshStandardNodeMaterial({ color: 0x1f5a48, roughness: 0.9, side: THREE.DoubleSide, transparent: true }); cloth.opacityNode = web.mul(0.5).add(0.42);
  const net = new THREE.Mesh(g, cloth); net.position.set((x0 + x1) / 2, (low + high) / 2, z + 0.2); net.rotation.y = Math.PI; return [canes, net];
}
export interface RaceLook { group: THREE.Group; /** the lantern that he hooks up to next is larger, and beats; null: none */ next(id: string | null): void; draw(dt: number): void }
export function raceLook(): RaceLook {
  const group = new THREE.Group(), glow = paper(0x5cffce, 4), one = new THREE.Mesh(lanternShape(0.34), glow); let t = 0; group.name = 'posts and net of the roof race'; one.visible = false; group.add(...posts(), ...scaffold(), one);
  return { group, next(id) { const p = POSTS.find((q) => q.id === id); one.visible = !!p; if (p) { const l = lanternAt(p); one.position.set(l.x, l.y, l.z); } }, draw(dt) { t += dt; glow.power.value = 4 + 1.6 * Math.sin(t * 7); } };
}
export function dropLook(g: THREE.Object3D): void { g.removeFromParent(); g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }

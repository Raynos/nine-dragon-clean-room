// What a race over roofs puts up: iron posts with a green lantern that the hook bites, and, where he comes in fast under the umbrella, a scaffold with a
// net. Where they stand is the place's own data (Ground.races); this builds them and knows no place by name.
import * as THREE from 'three/webgpu';
import type { Anchor, Vec } from '../core/hook';
import type { Place, Solid } from '../core/place';
import { boxesByCell } from '../core/space';
import type { BaseId } from '../game/items';
import { block } from '../kit/grey';
import type { Lamp } from '../look/parts/shape';
import { max, step, uv, vec2 } from '../look/tsl';
import type { DashData } from './dash';
import { lanternShape, paper } from './hoops';
import type { Load } from './porter';

/** a post: where it stands, which way its arm goes, and where he comes down */
export interface Post { id: string; at: Vec; arm: readonly [x: number, z: number]; land: Vec; /** how far up its lantern hangs, where he has to come in over a rail (m; 3.3: his feet are 0.9 over the floor as he lets go, and he sinks from there) */ high?: number }
/** A race of a place. All of it is data: the course with its hoops and medals, and what is put up for it */
export interface RaceAt {
  course: DashData;
  /** a hoop that stands on a roof: its middle is this high over it */ stands: number;
  posts: readonly Post[];
  /** by which post he comes up to each of the hoops; null: he runs, jumps or flies there */ by: readonly (string | null)[];
  /** a net on a scaffold, from x to x and from one height to another, across the way */ net?: { x: readonly [number, number]; low: number; high: number; z: number };
  /** air that rises while the race is on, and holds him up */ air?: { x: number; z: number; r: number; y0: number; y1: number; lift: number };
  /** he has a pole with two full baskets on his shoulder, and what falls out costs time (porter.ts) */ load?: Load;
  /** only so many hoops are up at a time, the next one and those after it, and without a race just the last. Left out: all of them, all day (with a load: two) */ ahead?: number;
  /** falls before his feet at the first gold */ prize: BaseId;
}
/** how far up the lantern hangs (m) */
const HIGH = 3.3, highOf = (p: Post): number => p.high ?? HIGH, of = (r: RaceAt): string => `race ${r.course.id}`;
/** (the lantern hangs out over the street: from down there nothing is between it and him) */
const lanternAt = (p: Post): Vec => ({ x: p.at.x + p.arm[0], y: p.at.y + highOf(p), z: p.at.z + p.arm[1] });
const made = new WeakMap<RaceAt, Anchor[]>();
export function hooksOf(r: RaceAt): readonly Anchor[] {
  let all = made.get(r); if (!all) made.set(r, (all = r.posts.map((p) => ({ id: `race ${p.id}`, ...lanternAt(p), land: p.land, of: of(r), first: false })))); return all;
}
/** this one is taken before all others that are in reach, or none of them */
export const leads = (r: RaceAt, id: string | null): void => { for (const h of hooksOf(r)) h.first = h.id === `race ${id}`; };

const has = new WeakMap<Place, Set<string>>();
/** solids and hooks, once for a place: he may leave it and come back. (The posts are no solids: a pole as thin as that would stand between him and the
 *  next hook, and he would not see why it doesn't bite) */
export function putUp(place: Place, r: RaceAt): void {
  const had = has.get(place) ?? new Set<string>(), id = of(r), { net } = r; has.set(place, had); if (had.has(id)) return; had.add(id); const { phys } = place;
  const solids: Solid[] = net ? [{ ...block(net.x[0], net.x[1], net.low, net.high, net.z, net.z + 0.12), of: id }] : [];
  for (const [cell, boxes] of boxesByCell(solids)) if (phys.hasCell(cell)) phys.addBuilding(cell, id, boxes); else place.addCell(cell, { boxes, anchors: [], updrafts: [] });
  place.anchors.add(hooksOf(r));
}
/** their light goes to the place's own lamps, for those are baked with it */
export const raceLamps = (all: readonly RaceAt[]): Lamp[] => all.flatMap((r) => r.posts.map((p): Lamp => { const l = lanternAt(p); return { at: [l.x, l.y, l.z], colour: [0.2, 1, 0.72], power: 13, reach: 7, kind: 'lamp' }; }));

function posts(all: readonly Post[]): THREE.Object3D[] {
  const iron = new THREE.MeshStandardNodeMaterial({ color: 0x3b3733, roughness: 0.55, metalness: 0.7 }), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), n = all.length;
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.06, HIGH + 0.35, 8), iron, n), arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 1), iron, n), lamp = new THREE.InstancedMesh(lanternShape(0.24), paper(0x3fd6a8, 1.5), n);
  all.forEach((p, i) => {
    const l = lanternAt(p), [dx, dz] = p.arm, long = Math.hypot(dx, dz); const k = (highOf(p) + 0.35) / (HIGH + 0.35); pole.setMatrixAt(i, m.makeScale(1, k, 1).setPosition(p.at.x, p.at.y + (highOf(p) + 0.35) / 2, p.at.z)); q.setFromAxisAngle(up, Math.atan2(dx, dz));
    arm.setMatrixAt(i, m.compose(new THREE.Vector3(p.at.x + dx / 2, l.y + 0.3, p.at.z + dz / 2), q, new THREE.Vector3(1, 1, long + 0.1))); lamp.setMatrixAt(i, m.makeTranslation(l.x, l.y, l.z));
  });
  pole.castShadow = arm.castShadow = true; for (const x of [pole, arm, lamp]) x.frustumCulled = false; return [pole, arm, lamp];
}
/** bamboo, and a green builder's net tied to it */
function scaffold(net: NonNullable<RaceAt['net']>): THREE.Object3D[] {
  const at: [number, number, number, number, number, number][] = [], { x: [x0, x1], low, high, z } = net, T = 0.075;
  for (let i = 0; i <= 8; i++) { const x = x0 + (x1 - x0) * i / 8, up = 0.25 * ((i * 7) % 3); at.push([x, (low + high + up) / 2, z + 0.12, T, high + up - low, T]); }
  for (let y = low + 0.6; y < high; y += 1.35) at.push([(x0 + x1) / 2, y, z + 0.03, x1 - x0 + 0.7, T * 0.85, T * 0.85]);
  const canes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), new THREE.MeshStandardNodeMaterial({ color: 0x8d6a35, roughness: 0.6 }), at.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), axis = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3(), s = new THREE.Vector3();
  at.forEach(([x, y, d, sx, sy, sz], i) => { const flat = sx > sy; q.setFromAxisAngle(axis, flat ? Math.PI / 2 : 0); canes.setMatrixAt(i, m.compose(v.set(x, y, d), q, flat ? s.set(sy, sx, sz) : s.set(sx, sy, sz))); }); canes.castShadow = true; canes.frustumCulled = false;
  const g = new THREE.PlaneGeometry(x1 - x0, high - low - 0.3, 48, 20), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(Math.sin(p.getX(i) * 2.05)) * Math.abs(Math.sin((p.getY(i) + 1) * 2.3)) * 0.13); g.computeVertexNormals();
  const thread = uv().mul(vec2(260, 150)).fract(), web = step(0.62, max(thread.x, thread.y)), cloth = new THREE.MeshStandardNodeMaterial({ color: 0x1f5a48, roughness: 0.9, side: THREE.DoubleSide, transparent: true }); cloth.opacityNode = web.mul(0.5).add(0.42);
  const sheet = new THREE.Mesh(g, cloth); sheet.position.set((x0 + x1) / 2, (low + high) / 2, z + 0.2); sheet.rotation.y = Math.PI; return [canes, sheet];
}
export interface RaceLook { group: THREE.Group; /** the lantern that he hooks up to next is larger, and beats; null: none */ next(id: string | null): void; draw(dt: number): void }
export function raceLook(r: RaceAt): RaceLook {
  const group = new THREE.Group(), glow = paper(0x5cffce, 4), one = new THREE.Mesh(lanternShape(0.34), glow); let t = 0; group.name = of(r); one.visible = false; group.add(...(r.posts.length ? posts(r.posts) : []), ...(r.net ? scaffold(r.net) : []), one);
  return { group, next(id) { const p = r.posts.find((q) => q.id === id); one.visible = !!p; if (p) { const l = lanternAt(p); one.position.set(l.x, l.y, l.z); } }, draw(dt) { t += dt; glow.power.value = 4 + 1.6 * Math.sin(t * 7); } };
}
export function dropLook(g: THREE.Object3D): void { g.removeFromParent(); g.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }

// What people hold at work, and where it sits on them. Near by it is a small mesh on the body; far off it is a piece of the
// figure that folds away when it is not used (figures.ts), so it costs no draw there. Furniture stays where it stands.
import * as THREE from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STALL } from './ground';
import { LOOP, SEAT, type Doll, type Job } from './jobs';

export type Prop = 'pole' | 'parcel' | 'pan' | 'ladle' | 'sticks';
interface Held { jobs: readonly Job[]; make(): THREE.BufferGeometry; /** where it is on somebody at work, `t` seconds into it */ at(d: Doll, t: number, pos: THREE.Vector3, q: THREE.Quaternion): void }

export function tint(g: THREE.BufferGeometry, c: number): THREE.BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g, k = new THREE.Color(c), full = new Float32Array(out.attributes.position.count * 3);
  for (let i = 0; i < full.length; i += 3) k.toArray(full, i);
  out.setAttribute('color', new THREE.BufferAttribute(full, 3));
  out.deleteAttribute('uv');
  return out;
}
const join = (...g: THREE.BufferGeometry[]): THREE.BufferGeometry => mergeGeometries(g)!;
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: number): THREE.BufferGeometry => tint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
const can = (r1: number, r0: number, h: number, n: number, x: number, y: number, z: number, c: number, open = false): THREE.BufferGeometry => tint(new THREE.CylinderGeometry(r1, r0, h, n, 1, open).translate(x, y, z), c);
const greens = (z: number, c: number): THREE.BufferGeometry => tint(new THREE.SphereGeometry(0.2, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.7, 1).translate(0, -0.7, z), c);

const _a = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
/** along a forearm, out of the hand */
const fromHand = (d: Doll, side: 'L' | 'R', pos: THREE.Vector3, q: THREE.Quaternion): void => { const id = d.rig.id; _a.copy(d.wp[id['hand' + side]]).sub(d.wp[id['fore' + side]]).normalize(); q.setFromUnitVectors(Z, _a); pos.copy(d.wp[id['hand' + side]]).addScaledVector(_a, 0.07); };

export const PROPS: Readonly<Record<Prop, Held>> = {
  // a bamboo over the right shoulder, a basket of greens hung from each end
  pole: {
    jobs: ['carry'],
    make: () => join(tint(new THREE.CylinderGeometry(0.017, 0.017, 1.6, 5).rotateX(Math.PI / 2), 0xc9a25a), ...[-1, 1].flatMap((k) => [can(0.23, 0.16, 0.24, 9, 0, -0.8, k * 0.72, 0xb98a4a), greens(k * 0.72, k > 0 ? 0x6fae3c : 0xd9602e), ...[-1, 1].map((s) => tint(new THREE.CylinderGeometry(0.006, 0.006, 0.72, 3).rotateZ(s * 0.3).translate(s * 0.1, -0.35, k * 0.72), 0xd8c9a0))])),
    at(d, t, pos, q) { const id = d.rig.id; pos.copy(d.wp[id.armR]); pos.x *= 0.72; pos.y += 0.1; q.setFromAxisAngle(X, 0.03 * Math.sin((t / LOOP) * Math.PI * 4)); },
  },
  parcel: {
    jobs: ['parcel'],
    make: () => join(box(0.38, 0.27, 0.28, 0, 0, 0.04, 0xc08a4e), box(0.05, 0.28, 0.29, 0, 0, 0.04, 0xd9483b), box(0.39, 0.28, 0.05, 0, 0, 0.04, 0xd9483b)),
    at(d, _t, pos, q) { const id = d.rig.id; pos.copy(d.wp[id.handL]).add(d.wp[id.handR]).multiplyScalar(0.5); pos.z += 0.06; q.identity(); },
  },
  pan: {
    jobs: ['cook'],
    make: () => join(tint(new THREE.SphereGeometry(0.2, 12, 3, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38).scale(1, 0.75, 1).translate(0, 0.07, 0.3), 0x2b2b2e), tint(new THREE.CircleGeometry(0.165, 10).rotateX(-Math.PI / 2).translate(0, -0.025, 0.3), 0xd98a2e), tint(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 5).rotateX(Math.PI / 2).translate(0, 0.02, 0.05), 0x8a5a30)),
    at(d, t, pos, q) { const toss = Math.max(0, Math.sin((t / LOOP) * Math.PI * 4)) ** 2; pos.copy(d.wp[d.rig.id.handL]); q.setFromAxisAngle(X, 0.1 - 0.35 * toss); },
  },
  ladle: {
    jobs: ['cook'],
    make: () => join(tint(new THREE.CylinderGeometry(0.009, 0.009, 0.34, 4).rotateX(Math.PI / 2).translate(0, 0, 0.12), 0x9a6a3a), can(0.05, 0.035, 0.03, 7, 0, 0, 0.3, 0xb9bcc0)),
    at(d, _t, pos, q) { fromHand(d, 'R', pos, q); },
  },
  sticks: {
    jobs: ['drum'],
    make: () => tint(new THREE.CylinderGeometry(0.013, 0.013, 0.36, 5).rotateX(Math.PI / 2).translate(0, 0, 0.14), 0xe8cf9a),
    at(d, _t, pos, q) { fromHand(d, 'R', pos, q); },
  },
};
export const usedBy = (p: Prop, job: string | null | undefined): boolean => !!job && (PROPS[p].jobs as readonly string[]).includes(job);

/** what stands in a place: a stall, a stool to sit on, the big drum */
export type Piece = { kind: 'stall' | 'stool' | 'drum'; x: number; y: number; z: number; face: number; seed: number };
const CANVAS = [0xd9483b, 0x2f8f9a, 0xe8a83a, 0x4a9a5a, 0xf0e2c0], STOOL = [0xd9483b, 0x3f8fc4, 0xe8b13a, 0x4a9a5a];
/** all of it in one mesh, in world space */
export function furniture(list: readonly Piece[]): THREE.BufferGeometry {
  const turn = new THREE.Matrix4();
  return join(...list.map((p) => (p.kind === 'stall' ? stall(p.seed) : p.kind === 'stool' ? stool(p.seed) : drum()).applyMatrix4(turn.makeRotationY(p.face).setPosition(p.x, p.y, p.z))));
}
function stool(seed: number): THREE.BufferGeometry {
  const c = STOOL[Math.floor(seed * STOOL.length) % STOOL.length];
  return join(can(0.15, 0.16, 0.04, 10, 0, SEAT - 0.02, 0, c), can(0.14, 0.2, SEAT - 0.04, 4, 0, (SEAT - 0.04) / 2, 0, c, true));
}
function drum(): THREE.BufferGeometry {
  return join(can(0.36, 0.36, 0.04, 16, 0, 0.94, 0, 0xf0e2c0), can(0.38, 0.44, 0.28, 16, 0, 0.78, 0, 0xc42d22, true), can(0.44, 0.36, 0.28, 16, 0, 0.5, 0, 0xc42d22, true), can(0.385, 0.385, 0.05, 16, 0, 0.9, 0, 0xe8b13a, true), ...[0, 1, 2, 3].map((k) => { const a = Math.PI / 4 + (k * Math.PI) / 2; return box(0.06, 0.4, 0.06, Math.sin(a) * 0.36, 0.2, Math.cos(a) * 0.36, 0x7a3a22); }));
}
/** counter, two posts, a striped canopy and what is sold, from the back (z 0) out */
function stall(seed: number): THREE.BufferGeometry {
  const { long, high, deep, canopy: top, reach } = STALL, cloth = CANVAS[Math.floor(seed * CANVAS.length) % CANVAS.length], n = 6, w = (long + 0.5) / n, hot = seed * 7 % 1 < 0.6;
  const roof = Array.from({ length: n }, (_, i) => { const x = -(long + 0.5) / 2 + (i + 0.5) * w, c = i % 2 ? 0xf4ead2 : cloth; return [tint(new THREE.BoxGeometry(w, 0.025, reach + 0.1).rotateX(0.14).translate(x, top + 0.05, reach / 2), c), box(w, 0.2, 0.02, x, top - 0.2, reach + 0.04, c)]; }).flat();
  const goods = hot ? [can(0.21, 0.21, 0.13, 10, -0.5, high + 0.07, deep - 0.28, 0xd2a463), can(0.21, 0.21, 0.13, 10, -0.5, high + 0.21, deep - 0.28, 0xc2934f), can(0.17, 0.17, 0.12, 9, 0.02, high + 0.06, deep - 0.28, 0x6a6d72)] : [box(0.45, 0.12, 0.34, -0.5, high + 0.06, deep - 0.28, 0xe8862e), box(0.45, 0.12, 0.34, 0.02, high + 0.06, deep - 0.28, 0x7ab545)];
  return join(box(long, high - 0.06, 0.5, 0, (high - 0.06) / 2, deep - 0.27, 0xa8552f), box(long + 0.1, 0.06, 0.6, 0, high - 0.03, deep - 0.28, 0xc99a62), box(long - 0.2, 0.3, 0.02, 0, 0.5, deep - 0.01, cloth), ...[-1, 1].flatMap((k) => [box(0.06, top, 0.06, (k * long) / 2, top / 2, deep - 0.02, 0x7a5233), box(0.06, top, 0.06, (k * long) / 2, top / 2, 0.06, 0x7a5233)]), ...goods, box(0.5, 0.1, 0.32, 0.54, high + 0.05, deep - 0.28, 0xd9483b), ...roof);
}

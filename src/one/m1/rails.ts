// The railing round the roof of mission 1's cable car. A new player was dodging there and went over the side: some fifty metres down into The Well, and a long way back up. It holds him on foot, in a dodge and under a blow, and him
// alone: he can leap over it, his hook and his umbrella carry him over it, and the men come up, and go over the side, as before.
//
// One length of it on either side is a leaf that folds down over the edge: on the side of the other car for the plank and for Ho, on the far one for himself, in the first defeat (its film is turned round: src/film/scenes/c03.ts). Three draws; all
// in the car's own frame.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { G_EDGE, groups, type Physics } from '../../core/physics';
import { Shape, type V3 } from '../../look/parts/shape';
import { CABLE_CAR } from '../../move/cars';
import { PAINTS, type CableLook } from '../../rides/cable-look';

const { hx, hz, roof } = CABLE_CAR;
/** m: how high it is, and how far in from the roof's edge; the leaf, from where to where along the car (on the far side the same, turned round); s it takes to fold; and the open middle of both ends, where chains hang (half, m) */
export const RAIL = { high: 1.1, in: .06, leaf: [.95, 3.95], folds: .45, chains: 1.75 } as const;
const X = hx - RAIL.in, Z = hz - RAIL.in, CUT = .42, [L0, L1] = RAIL.leaf;
/** a side of it: its middle, half its length and height, and which way the drop is. `leaf`: only while that one stands up */
interface Side { x: number; z: number; hx: number; hz: number; nx: number; nz: number; leaf?: 0 | 1 }
const T = .05, along = (nx: number, a: number, b: number, leaf?: 0 | 1): Side => ({ x: nx * (X + T), z: (a + b) / 2, hx: T, hz: (b - a) / 2, nx, nz: 0, ...(leaf === undefined ? {} : { leaf }) });
export const SIDES: readonly Side[] = [along(1, -Z, L0), along(1, L0, L1, 0), along(1, L1, Z), along(-1, -Z, -L1), along(-1, -L1, -L0, 1), along(-1, -L0, Z), ...[-1, 1].map((nz): Side => ({ x: 0, z: nz * (Z + T), hx: X, hz: T, nx: 0, nz }))];

/** pipes from post to post, on the floor of the shape */
function pipes(s: Shape, line: readonly V3[], posts: readonly V3[]): void { for (const h of [.56, RAIL.high]) s.tube(line.map(([x, , z]): V3 => [x, h, z]), .027, PAINTS.red, 8, true); for (const [x, , z] of posts) { s.tube([[x, 0, z], [x, RAIL.high, z]], .024, PAINTS.red, 7, true); s.box([x - .05, 0, z - .05], [x + .05, .014, z + .05], PAINTS.iron, { bevel: .004 }); } }
function chain(s: Shape, z: number, h: number): void { const n = 46, at = (i: number): V3 => { const u = i / n * 2 - 1; return [u * RAIL.chains, h - .13 * (1 - u * u), z]; }; for (let i = 0; i < n; i++) { const [x, y] = at(i + .5), a = i % 2 ? .014 : .005, b = i % 2 ? .005 : .014; s.box([x - .042, y - a, z - b], [x + .042, y + a, z + b], PAINTS.bright, { bevel: .003 }); } }

export class Rails {
  readonly group = new THREE.Group(); private readonly leaves = [new THREE.Group(), new THREE.Group()] as const; private readonly body: RAPIER.RigidBody; private readonly sides: { s: Side; c: RAPIER.Collider; on: boolean }[]; /** each leaf: 0 it stands, 1 it hangs folded over the edge */ private readonly folded: [number, number] = [0, 0]; /** and whether it is to be folded */ readonly open: [boolean, boolean] = [false, false];
  constructor(private readonly phys: Physics, look: CableLook) {
    this.body = phys.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -900, 0)); phys.riding++;
    this.sides = SIDES.map((s) => ({ s, on: true, c: phys.world.createCollider(RAPIER.ColliderDesc.cuboid(s.hx, RAIL.high / 2, s.hz).setTranslation(s.x, roof + RAIL.high / 2, s.z).setCollisionGroups(groups(G_EDGE, 0xffff)), this.body) }));
    const all = new Shape(), post = (x: number, zs: readonly number[]): V3[] => zs.map((z): V3 => [x, 0, z]), q = Z - CUT, p = X - CUT;
    // (one half of it, and the same turned round)
    for (const e of [1, -1]) {
      const to = (l: readonly V3[]): V3[] => l.map(([x, y, z]): V3 => [x * e, y, z * e]); pipes(all, to([[RAIL.chains, 0, -Z], [p, 0, -Z], [X, 0, -q], [X, 0, L0 - .06]]), to([[RAIL.chains, 0, -Z], ...post(X, [-q, -5.2, -3.4, -1.6, -.3, L0 - .06])]));
      pipes(all, to([[X, 0, L1 + .06], [X, 0, q], [p, 0, Z], [RAIL.chains, 0, Z]]), to([[RAIL.chains, 0, Z], ...post(X, [L1 + .06, 5.5, q])]));
    }
    for (const z of [-Z, Z]) for (const h of [.6, 1.04]) chain(all, z, h);
    const add = (s: Shape, to: THREE.Group): void => { const m = look.mesh(s); m.material = look.thin; to.add(m); }; add(all, this.group);
    this.leaves.forEach((g, i) => { const s = new Shape(), e = i ? -1 : 1, z = (k: number): V3 => [0, 0, e * k]; pipes(s, [z(L0 + .04), z(L1 - .04)], [z(L0 + .04), z((L0 + L1) / 2), z(L1 - .04)]); add(s, g); g.position.x = e * X; this.group.add(g); }); this.group.position.y = roof; this.group.name = 'the railing on the roof';
  }
  /** once a tick, after the car has moved: `at` its middle, `him` where he stands in its own frame. A side holds him only from within, so that he can climb back up; and none holds him far under it */
  tick(at: Vec, him: Vec): void {
    this.body.setTranslation(at, false);
    for (const x of this.sides) { const { s } = x, inside = (him.x - s.x) * s.nx + (him.z - s.z) * s.nz < 0, on = inside && !(s.leaf !== undefined && (this.open[s.leaf] || this.folded[s.leaf] > .5)); if (on !== x.on) { x.on = on; x.c.setCollisionGroups(groups(on ? G_EDGE : 0, 0xffff)); } }
  }
  draw(dt: number): void { this.leaves.forEach((g, i) => { const k = this.folded[i] = Math.min(1, Math.max(0, this.folded[i]! + (this.open[i] ? dt : -dt) / RAIL.folds)); g.rotation.z = (i ? 1 : -1) * k * k * (3 - 2 * k) * 3.02; }); }
  stop(): void { this.phys.riding--; this.phys.world.removeRigidBody(this.body); }
}

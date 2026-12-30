// The railing round the roof of mission 1's cable car. A new player was dodging there and went over the side: some fifty metres down into The Well, and a long way back up. It holds him on foot, in a dodge and under a blow, and him
// alone: he can leap over it, his hook and his umbrella carry him over it, and the men come up, and go over the side, as before.
//
// One length of it on either side is a leaf that folds down over the edge: on the side of the other car for the plank and for Ho, on the far one for himself, in the first defeat (its film is turned round: src/film/scenes/c03.ts). Three draws; all
// in the car's own frame.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { G_EDGE, groups, type Physics } from '../../core/physics';
import { toCar } from '../../core/rides';
import type { Foe } from '../../foes/foe';
import { Shape, type V3 } from '../../look/parts/shape';
import { M } from '../../metrics';
import { CABLE_CAR, END_CHAIN, HANDRAIL, linkHeight } from '../../move/cars';
import type { DeckFight } from '../../move/deck';
import { PAINTS, type CableLook } from '../../rides/cable-look';
import { surfaceWater } from '../../zone/city/now';
import { Flex } from './flex';

const { hx, hz, roof } = CABLE_CAR;
/** m: how high it is, and how far in from the roof's edge; the leaf, from where to where along the car (on the far side the same, turned round); s it takes to fold; and the open middle of both ends, where chains hang (half, m) */
export const RAIL = { ...HANDRAIL, leaf: [.95, 3.95], folds: .45, chains: END_CHAIN.half } as const;
const X = hx - RAIL.in, Z = hz - RAIL.in, CUT = .42, [L0, L1] = RAIL.leaf;
/** a side of it: its middle, half its length and height, and which way the drop is. `leaf`: only while that one stands up */
interface Side { x: number; z: number; hx: number; hz: number; nx: number; nz: number; leaf?: 0 | 1 }
/** m a tick he is moved out of it */ const OUT = .03;
const T = .05, along = (nx: number, a: number, b: number, leaf?: 0 | 1): Side => ({ x: nx * (X + T), z: (a + b) / 2, hx: T, hz: (b - a) / 2, nx, nz: 0, ...(leaf === undefined ? {} : { leaf }) });
export const SIDES: readonly Side[] = [along(1, -Z, L0), along(1, L0, L1, 0), along(1, L1, Z), along(-1, -Z, -L1), along(-1, -L1, -L0, 1), along(-1, -L0, Z), ...[-1, 1].map((nz): Side => ({ x: 0, z: nz * (Z + T), hx: X, hz: T, nx: 0, nz }))];

/** pipes from post to post, on the floor of the shape */
function pipes(s: Shape, line: readonly V3[], posts: readonly V3[]): void {
  // A long span needs a few rings between its ends to flex locally.
  const points: V3[] = [line[0]!];
  for (let i = 1; i < line.length; i++) {
    const [x, , z] = line[i - 1]!, dx = line[i]![0] - x, dz = line[i]![2] - z;
    const n = Math.ceil(Math.hypot(dx, dz) / .54);
    for (let j = 1; j <= n; j++) points.push([x + j / n * dx, 0, z + j / n * dz]);
  }
  for (const h of [.56, RAIL.high]) s.tube(points.map(([x, , z]): V3 => [x, h, z]), RAIL.tube, PAINTS.red, 8, true);
  for (const [x, , z] of posts) { s.tube([[x, 0, z], [x, RAIL.high, z]], .024, PAINTS.red, 7, true); s.box([x - .05, 0, z - .05], [x + .05, .014, z + .05], PAINTS.iron, { bevel: .004 }); }
}
function chain(s: Shape, z: number, h: number): void { const n = 46, at = (i: number): V3 => { const x = (i / n * 2 - 1) * RAIL.chains; return [x, linkHeight(x, h), z]; }; for (let i = 0; i < n; i++) { const [x, y] = at(i + .5), a = i % 2 ? .014 : .005, b = i % 2 ? .005 : .014; s.box([x - .042, y - a, z - b], [x + .042, y + a, z + b], PAINTS.bright, { bevel: .003 }); } }

export class Rails {
  private readonly flex: Flex[] = [];
  private readonly prior = new WeakMap<object, { p: Vec; vx: number; vy: number; vz: number; held: boolean }>();
  readonly group = new THREE.Group(); private readonly leaves = [new THREE.Group(), new THREE.Group()] as const; private readonly body: RAPIER.RigidBody; private readonly sides: { s: Side; c: RAPIER.Collider; on: boolean }[]; /** each leaf: 0 it stands, 1 it hangs folded over the edge */ private readonly folded: [number, number] = [0, 0]; /** and whether it is to be folded */ readonly open: [boolean, boolean] = [false, false];
  /** while he is up here the city's own unseen edges let him be */ private lets: { x: number; z: number; end(): void } | null = null;
  constructor(private readonly phys: Physics, look: CableLook) {
    this.body = phys.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -900, 0)); phys.riding++;
    this.sides = SIDES.map((s) => ({ s, on: true, c: phys.world.createCollider(RAPIER.ColliderDesc.cuboid(s.hx, RAIL.high / 2, s.hz).setTranslation(s.x, roof + RAIL.high / 2, s.z).setCollisionGroups(groups(G_EDGE, 0xffff)), this.body) }));
    const all = new Shape(), post = (x: number, zs: readonly number[]): V3[] => zs.map((z): V3 => [x, 0, z]), q = Z - CUT, p = X - CUT;
    // (one half of it, and the same turned round)
    for (const e of [1, -1]) {
      const to = (l: readonly V3[]): V3[] => l.map(([x, y, z]): V3 => [x * e, y, z * e]); pipes(all, to([[RAIL.chains, 0, -Z], [p, 0, -Z], [X, 0, -q], [X, 0, L0 - .06]]), to([[RAIL.chains, 0, -Z], ...post(X, [-q, -5.2, -3.4, -1.6, -.3, L0 - .06])]));
      pipes(all, to([[X, 0, L1 + .06], [X, 0, q], [p, 0, Z], [RAIL.chains, 0, Z]]), to([[RAIL.chains, 0, Z], ...post(X, [L1 + .06, 5.5, q])]));
    }
    for (const z of [-Z, Z]) for (const h of [END_CHAIN.low, END_CHAIN.top]) chain(all, z, h);
    const add = (s: Shape, to: THREE.Group): void => { const m = look.mesh(s); m.material = look.thin; to.add(m); this.flex.push(new Flex(m)); }; add(all, this.group);
    this.leaves.forEach((g, i) => { const s = new Shape(), e = i ? -1 : 1, z = (k: number): V3 => [0, 0, e * k]; pipes(s, [z(L0 + .04), z(L1 - .04)], [z(L0 + .04), z((L0 + L1) / 2), z(L1 - .04)]); add(s, g); g.position.x = e * X; this.group.add(g); }); this.group.position.y = roof; this.group.name = 'the railing on the roof';
  }
  /** once a tick, after the car has moved: `at` its middle, `him` where he stands in its own frame. A side holds him only from within, so that he can climb back up; and none holds him far under it.
   *  Given back: how far he has to be moved in the car's frame, for whoever comes down out of a leap in the middle of the railing: it held him there, and a man's height of railing is no place to stand in */
  tick(at: Vec, him: Vec): { x: number; z: number } | null {
    this.body.setTranslation(at, false);
    // (where the car hangs at its lookout, two edges over the lookout's railings reach a metre in over the roof's southern end, a storey over their own floor. With the railing they made a corner there which his body did not come out of again, and the men beat him in it)
    const up = him.y > roof - .3 && Math.abs(him.x) < hx + .4 && Math.abs(him.z) < hz + .4, { lets } = this;
    if (lets && (!up || Math.hypot(at.x - lets.x, at.z - lets.z) > 1)) { lets.end(); this.lets = null; } if (up && !this.lets) this.lets = { x: at.x, z: at.z, end: this.phys.opens({ x: at.x, y: at.y + roof + 1, z: at.z }, hz + 4, true) };
    for (const x of this.sides) { const { s } = x, inside = (him.x - s.x) * s.nx + (him.z - s.z) * s.nz < 0, on = inside && !(s.leaf !== undefined && (this.open[s.leaf] || this.folded[s.leaf] > .5)); if (on !== x.on) { x.on = on; x.c.setCollisionGroups(groups(on ? G_EDGE : 0, 0xffff)); } }
    if (!up || him.y > roof + RAIL.high - .1) return null; let x = 0, z = 0;
    for (const { s, on } of this.sides) { if (!on || Math.abs((him.x - s.x) * s.nz - (him.z - s.z) * s.nx) > Math.max(s.hx, s.hz)) continue; const deep = (him.x - s.x) * s.nx + (him.z - s.z) * s.nz + T + M.bodyRadius + .005; if (deep > .02) { x -= s.nx * Math.min(deep, OUT); z -= s.nz * Math.min(deep, OUT); } }
    return x || z ? { x, z } : null;
  }
  /** Read both bodies after the deck has carried them. A shoulder hits
   *  once on approach, not once per tick pressed against the pipe. */
  contacts(all: DeckFight): void {
    this.contact(all);
    for (const f of all.fight.foes) if (f.nav === all.deck && f.alive && !f.gone) this.contact(all, f);
  }
  private contact({ fight, deck }: DeckFight, foe?: Foe): void {
    const actor = foe ?? fight.hero, p = toCar(deck.pose, actor.pos), old = this.prior.get(actor);
    const held = !!foe?.line?.held;
    if (!old) { this.prior.set(actor, { p, vx: 0, vy: 0, vz: 0, held }); return; }
    const vx = (p.x - old.p.x) / M.tick, vy = (p.y - old.p.y) / M.tick, vz = (p.z - old.p.z) / M.tick;
    const last = old.p, ux = old.vx, uy = old.vy, uz = old.vz, caught = held && !old.held;
    old.p = p; old.held = held;
    if (Math.abs(vx) > 30 || Math.abs(vz) > 30 || Math.abs(vy) > 45) { old.vx = old.vy = old.vz = 0; return; }
    old.vx = vx; old.vy = vy; old.vz = vz;
    const guide = foe?.line?.guide;
    if (held && (!caught || !guide)) return;
    if (!held && (p.y < roof - .2 || p.y > roof + RAIL.high + .08)) return;
    const q = caught && guide ? toCar(deck.pose, guide) : p;
    // Closest face of the actual railing, including the mitred corners.
    const side = X - Math.abs(q.x), end = Z - Math.abs(q.z), bevel = (side + end - CUT) * Math.SQRT1_2;
    const d = Math.min(side, end, bevel);
    const nx = Math.sign(q.x) * (d === side ? 1 : d === bevel ? Math.SQRT1_2 : 0);
    const nz = Math.sign(q.z) * (d === end ? 1 : d === bevel ? Math.SQRT1_2 : 0);
    const x = q.x + d * nx, z = q.z + d * nz;
    const chain = d === end && Math.abs(x) < RAIL.chains;
    const leaf = d === side && z * nx >= L0 && z * nx <= L1 ? (nx > 0 ? 0 : 1) : undefined;
    if (leaf !== undefined && (this.open[leaf] || this.folded[leaf] > .5)) return;
    const speed = caught ? -uy * .45 : Math.max(vx * nx + vz * nz, ux * nx + uz * nz);
    if (speed < 1.5) return;
    if (!caught) {
      const airborne = p.y - roof > .32;
      const radius = airborne ? RAIL.tube : (foe?.kind.radius ?? M.bodyRadius) + M.bodySkin + .02;
      if (d > radius || (x - last.x) * nx + (z - last.z) * nz <= radius) return;
      if (airborne && (!foe || foe.st !== 'air' || vy < 0 || p.y > roof + RAIL.high + RAIL.tube)) return;
    }
    const at = deck.point(x, z), wet = surfaceWater(at, deck);
    at.y += chain ? linkHeight(x) : RAIL.high;
    const c = Math.cos(deck.pose.yaw), s = Math.sin(deck.pose.yaw);
    this.flex[leaf === undefined ? 0 : leaf + 1]!.strike(leaf === undefined ? x : 0, z, nx, nz, speed, chain);
    fight.emit({ type: 'rail_hit', at, deck, foe, speed, wet, chain, caught, dx: c * nx + s * nz, dz: c * nz - s * nx });
  }
  draw(dt: number): void {
    for (const f of this.flex) f.draw(dt);
    this.leaves.forEach((g, i) => { const k = this.folded[i] = Math.min(1, Math.max(0, this.folded[i]! + (this.open[i] ? dt : -dt) / RAIL.folds)); g.rotation.z = (i ? 1 : -1) * k * k * (3 - 2 * k) * 3.02; });
  }
  stop(): void { this.lets?.end(); this.lets = null; this.phys.riding--; this.phys.world.removeRigidBody(this.body); }
}

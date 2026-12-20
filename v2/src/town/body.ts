// One real person of the street: the hero kit's body in clothes dyed for whoever wears them now, at work with both hands.
import * as THREE from 'three/webgpu';
import { givesWay } from './clearing';
import { create, type CreateOptions, type Hero } from '../hero/hero';
import type { Outfit } from '../hero/garments';
import type { HeroState } from '../hero/state';
import { ornaments } from './portrait';
import { armRoom, dyed, mannerOf, type Dye } from './clothes';
import { Doll, LOOP, modeOf, work, type Job } from './jobs';
import type { LookId } from './looks';
import { PROPS, usedBy, type Prop } from './props';
import { Shapes, Shared } from './shared';
import { headOf, type Made, type Order } from './tailor';

/** s from one job to the next */
const TURN = 0.45;
let wood: THREE.Material | null = null;
const things = new Map<Prop, THREE.BufferGeometry>();

export class Body {
  readonly hero: Hero;
  readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
  who: string | null = null;
  /** frames since it was handed over: hidden for the first, so the cloth is at rest; and seconds since it was last moved */
  age = 0; due = 0;
  /** the pose of what carried them in the last picture */
  on: { x: number; y: number; z: number; yaw: number } | null = null;
  job: Job | null = null;
  private now: Job | null = null;
  private fresh = false;
  private readonly settle: (dt: number) => void;
  private full = 0;
  private t = 0;
  private readonly doll: Doll;
  private readonly shapes: Shapes | null;
  private readonly held: { p: Prop; mesh: THREE.Mesh }[] = [];
  private readonly cloths: { a: THREE.BufferAttribute; at: number[]; how: number[] }[] = [];

  constructor(o: Order, made: Made, face: THREE.Texture, shared: Shared, readonly look: LookId | null, props: readonly Prop[] = []) {
    const opts: CreateOptions & { head: unknown } = { outfit: o.outfit as Outfit, face, head: headOf(made), oneBody: true, fittings: look ? w => ornaments(w, look, o.variation ?? 0) : undefined }, hero = (this.hero = create(o.params, o.seed, o.tier, opts));
    if (look) {
      hero.anim.armOut = armRoom(o.outfit);
      hero.anim.street = mannerOf(o.seed, o.params.age ?? 35);
    }
    shared.dress(hero, face, look);
    this.shapes = hero.head?.geometry.morphAttributes.position ? new Shapes(hero.head) : null;
    this.doll = new Doll(hero.rig);
    // what the hands do goes in between the walk and the cloth, so a lap pushes a coat up as a leg does
    const { anim } = hero, walk = anim.update.bind(anim);
    this.settle = (dt) => walk(dt, this.st, null);
    anim.update = (dt, st, ground) => { walk(dt, st, ground); this.labour(dt); };
    for (const p of props) {
      if (!things.has(p)) things.set(p, PROPS[p].make());
      const mesh = new THREE.Mesh(things.get(p), (wood ??= givesWay(new THREE.MeshStandardNodeMaterial({ roughness: 0.8, vertexColors: true }), 'body')));
      mesh.visible = false; mesh.castShadow = true; mesh.frustumCulled = false;
      hero.group.add(mesh); this.held.push({ p, mesh });
    }
    for (const m of hero.meshes as THREE.Mesh[]) {
      const a = m.geometry.attributes.color as THREE.BufferAttribute | undefined, at: number[] = [], how: number[] = [];
      if (!a || (m.name !== 'skin' && m.name !== 'gear' && m.name !== 'cloth')) continue;
      for (let i = 0; i < a.count; i++) { const d = dyed(a.getX(i), a.getY(i), a.getZ(i)); if (d) { at.push(i); how.push(...d); } }
      this.cloths.push({ a, at, how });
    }
  }
  /** everything they could have in their hands, or nothing: to have it all drawn once before it is needed */
  laden(on: boolean): void { for (const h of this.held) h.mesh.visible = on; }
  /** what they wear, in somebody's colours */
  dye(d: Dye): void {
    for (const { a, at, how } of this.cloths) {
      at.forEach((i, n) => { const [c, t, l] = [how[n * 3], how[n * 3 + 1], how[n * 3 + 2]]; a.setXYZ(i, d.coat[0] * c + d.trim[0] * t + d.legs[0] * l, d.coat[1] * c + d.trim[1] * t + d.legs[1] * l, d.coat[2] * c + d.trim[2] * t + d.legs[2] * l); });
      a.needsUpdate = true;
    }
  }
  /** how far into their work they are, where something else moves with it */
  beat(t: number): void { this.t = t; }
  /** handed to somebody else */
  give(who: string): void { this.who = who; this.age = 0; this.due = 0; this.on = null; this.now = this.job; this.full = 1; this.fresh = true; }
  update(dt: number, close: boolean): void {
    const { st } = this, was = st.mode;
    st.mode = st.down ? 'down' : modeOf(this.job);
    // (whoever is handed a body sits there already: nobody sits down as they come into sight)
    if (this.fresh && (st.mode !== 'move' || was !== 'move')) this.settle(0.6);
    this.fresh = false;
    this.hero.update(dt, st); if (close) this.shapes?.apply();
  }

  private labour(dt: number): void {
    const { hero: { anim: { S } }, doll } = this;
    this.t += dt;
    if (this.now !== this.job && (this.full = Math.max(0, this.full - dt / TURN)) === 0) this.now = this.job;
    else if (this.now === this.job) this.full = Math.min(1, this.full + dt / TURN);
    for (const h of this.held) h.mesh.visible = usedBy(h.p, this.now) && this.full > 0.6;
    if (!this.now) return;
    const t = this.t % LOOP, k = this.full * this.full * (3 - 2 * this.full);
    doll.set(S.localQ, S.hipsPos); doll.solve(); work(doll, this.now, t);
    S.localQ.forEach((q, i) => q.slerp(doll.q[i], k)); S.hipsPos.lerp(doll.hips, k);
    for (const h of this.held) if (h.mesh.visible) PROPS[h.p].at(doll, t, h.mesh.position, h.mesh.quaternion);
  }
}

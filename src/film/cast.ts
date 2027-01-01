// The people of a scene on the game's own bodies (hero/hero.ts), with their finished heads (faces/worn.ts). A body walks, stands
// and strikes by its own clips; what the scene says on top of that (bent, crouched, tipped over, a hand on a collar) is laid over
// the skeleton before the cloth is worked out, so the clothes go along. The same calls as the grey stand-ins (people.ts).
import * as THREE from 'three/webgpu';
import { ZHEN } from '../duel/body';
import type { Touch } from './straighten';
import { Workwear } from '../look/light/workwear';
import { Worn } from '../faces/worn';
import { CREW, HO, lidOn, ringOn } from '../foes/clips/crew';
import { HIM } from '../hero/him';
import { partsOf } from '../yard/parts';
import type { GangRole } from '../hero/gang';
import { create, type Hero } from '../hero/hero';
import type { BlowName } from '../hero/anim/blows';
import { basis } from '../hero/skeleton';
import type { HeroState } from '../hero/state';
import type { P3 } from '../scene/data';
import type { ActorPose } from '../scene/score';
import { type Held, stands } from '../scene/stance';
import type { Kind } from './people';

type Side = 'L' | 'R';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const RAD = Math.PI / 180, UP = V(0, 1, 0), ACROSS = V(1, 0, 0);

/** who has which body, and which finished head */
const WHO: Record<Kind, { role: Pick<GangRole, 'params' | 'seed' | 'outfit'>; head: string | null }> = {
  tao: { role: HIM, head: 'ren-tao' },
  zhen: { role: ZHEN, head: 'zhen' },
  ho: { role: HO, head: 'ho' },
  guard: { role: CREW[0], head: null },
};
const CLIP: Record<string, BlowName> = { cut: 'cut', back: 'back', thrust: 'thrust', club: 'cleave' };

/** the red tassel on the pommel of her sword. It hangs by its own weight, a moment late, whoever moves the body */
function tassel(body: Hero): void {
  if (!body.sword) return;
  const red = new THREE.MeshStandardNodeMaterial({ color: 0xb0141c, roughness: 0.75 }), hang = new THREE.Group(), threads = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.02, 0.17, 12, 1).translate(0, -0.135, 0), red), knot = new THREE.Mesh(new THREE.SphereGeometry(0.0125, 12, 10).translate(0, -0.042, 0), red), cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.045, 5).translate(0, -0.02, 0), red);
  hang.add(threads, knot, cord); hang.position.y = -0.115; hang.traverse((o) => { o.castShadow = true; }); body.sword.add(hang);
  const way = V(0, -1, 0), v = V(), was = V(), at = V(), q = Q(), own = body.update.bind(body); let begun = false;
  body.update = (dt, st) => {
    own(dt, st); body.sword!.updateWorldMatrix(true, false); at.copy(hang.position).applyMatrix4(body.sword!.matrixWorld);
    if (!begun || at.distanceTo(was) > 0.6) { way.set(0, -1, 0); v.set(0, 0, 0); } else if (dt > 0) {
      // (a weight on a short string: pulled down, dragged after where it hangs from)
      const pull = V(0, -1, 0).addScaledVector(at.clone().sub(was), Math.min(6, 0.09 / dt)); v.addScaledVector(pull.sub(way), dt * 70).multiplyScalar(Math.exp(-5 * dt)); way.addScaledVector(v, dt).normalize();
    }
    begun = true; was.copy(at); body.sword!.getWorldQuaternion(q).invert(); hang.quaternion.setFromUnitVectors(V(0, -1, 0), way.clone().applyQuaternion(q));
  };
}

export class RealPerson {
  readonly mesh: THREE.Group;
  readonly blade = { grip: V(), tip: V() };
  readonly tall: number;
  /** her sword is in her hand */
  drawn = false;
  /** his helmet, 0 straight to 1 over one ear */
  askew = 0;
  private readonly st: HeroState = { pos: { x: 0, y: 0, z: 0 }, facing: 0, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move' };
  private held: Held = stands();
  private touch?: Touch;
  private readonly lid: THREE.Object3D | null = null;
  private readonly uniform?: Workwear;
  private readonly at: THREE.Vector3[]; private readonly turn: THREE.Quaternion[];
  private readonly feet = V();
  private fresh = true;
  /** the film is drawing it, this moment */
  private films = false;

  private constructor(readonly kind: Kind, readonly body: Hero, private readonly worn: Worn | null) {
    this.mesh = body.group; this.tall = body.rig.m.H;
    this.at = body.rig.names.map(() => V()); this.turn = body.rig.names.map(() => Q());
    // (between the clip and the cloth: hero.ts takes the skeleton from here as it is. And only while the film draws it: in the duel this body is
    // somebody else's, and turned back to where the film had left her she stood with her back to him)
    const { anim } = body, own = anim.update.bind(anim);
    anim.update = (dt, st, ground) => { own(dt, st, ground); if (this.films) this.pose(); };
    if (kind === 'ho') { this.lid = lidOn(body); ringOn(body); this.uniform = new Workwear(body, this.lid.children[0], 32); }
    if (kind === 'zhen') { tassel(body); this.uniform = new Workwear(body, null, 0); }
  }
  static async make(kind: Kind): Promise<RealPerson> {
    const { role, head } = WHO[kind], body = create(role.params, role.seed, 'hero', { outfit: role.outfit, ...await partsOf(role, 'hero', !!head) });
    return new RealPerson(kind, body, head ? await Worn.on(body, head, { close: true }) : null);
  }
  /** Rain reaches the cloth and face at different rates. The roll of
   * the loose helmet brings one side of the brim down towards the eye. */
  roof(dt: number, scene: THREE.Object3D): void {
    if (!this.uniform) return;
    this.uniform.duty(scene, this.lid ? 'ho' : 'zhen');
    if (this.lid) this.uniform.peak = 32 + 8 * this.askew;
    this.uniform.outside(dt, scene);
  }
  /** where every bone is and how it is turned, in the body's own space, from one bone on */
  private walk(): void {
    const { rig, anim } = this.body, { localQ, hipsPos } = anim.S, { at, turn } = this;
    for (let i = 0; i < at.length; i++) {
      const p = rig.parent[i];
      if (p < 0) { at[i].copy(hipsPos); turn[i].copy(localQ[i]); } else { at[i].copy(rig.localPos[i]).applyQuaternion(turn[p]).add(at[p]); turn[i].copy(turn[p]).multiply(localQ[i]); }
    }
  }
  /** that bone is turned so, in the body's own space */
  private set(bone: number, q: THREE.Quaternion): void { const { rig, anim } = this.body, p = rig.parent[bone]; anim.S.localQ[bone].copy(this.turn[p]).invert().multiply(q); this.turn[bone].copy(q); }
  /** two bones from where the first hangs to a point, bent the way of `pole`; the third keeps the turn it is given */
  private limb(a: number, b: number, c: number, to: THREE.Vector3, pole: THREE.Vector3, end: THREE.Quaternion | null): void {
    const { rig } = this.body, from = this.at[a], l1 = rig.localPos[b].length(), l2 = rig.localPos[c].length(), way = to.clone().sub(from), l = Math.min(way.length(), (l1 + l2) * 0.998);
    way.normalize();
    const x = (l1 * l1 - l2 * l2 + l * l) / (2 * Math.max(l, 1e-4)), side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize(), mid = from.clone().addScaledVector(way, x).addScaledVector(side, Math.sqrt(Math.max(0, l1 * l1 - x * x))), tip = from.clone().addScaledVector(way, l);
    const held = this.turn[b].clone().invert().multiply(this.turn[c]);
    this.set(a, basis(mid.clone().sub(from), side)); this.at[b].copy(mid);
    this.set(b, basis(tip.clone().sub(mid), side)); this.at[c].copy(tip);
    this.set(c, end ?? this.turn[b].clone().multiply(held));
  }

  /** what the scene says, over what the clip does */
  private pose(): void {
    const h = this.held, { rig, anim, group } = this.body, { id } = rig, { S } = anim, k = this.tall / 1.75, tip = Math.hypot(h.lean.x, h.lean.z);
    // tipped over about his feet, all of him
    const yaw = Q().setFromAxisAngle(UP, this.st.facing), lean = tip > 0.01 ? Q().setFromAxisAngle(V(h.lean.z / tip, 0, -h.lean.x / tip), tip * RAD) : Q();
    group.quaternion.copy(lean).multiply(yaw);
    const own = group.quaternion.clone().invert(), local = (p: P3): THREE.Vector3 => V(p.x, p.y, p.z).sub(group.position).applyQuaternion(own);
    const still = !h.crouch && !h.bend && !h.twist && !h.right?.k && !h.left?.k && !h.footL?.k && !h.footR?.k && !h.fistL && !h.fistR && tip < 0.01;
    this.walk();
    if (still) return;
    const feet = (['L', 'R'] as const).map((s) => ({ s, at: this.at[id[`foot${s}`]].clone(), turn: this.turn[id[`foot${s}`]].clone() }));
    S.hipsPos.y -= h.crouch * k; if (h.crouch > 0) S.hipsPos.z -= h.crouch * 0.22 * k;
    // the back takes it in two halves, and the neck gives most of it back: he looks where he looked
    const bend = (h.bend + Math.max(0, h.crouch) * 25) * RAD, half = Q().setFromAxisAngle(UP, (h.twist * RAD) / 2).multiply(Q().setFromAxisAngle(ACROSS, bend / 2));
    this.walk();
    const [spine, chest, neck] = [this.turn[id.spine].clone(), this.turn[id.chest].clone(), this.turn[id.neck].clone()];
    this.set(id.spine, half.clone().multiply(spine)); this.walk();
    this.set(id.chest, half.clone().multiply(half).multiply(chest)); this.walk();
    this.set(id.neck, Q().slerp(half.clone().multiply(half), 0.3).multiply(neck)); this.walk();
    // the legs: the feet stay where they stood, or go where they are put; flat on the floor, though he tips
    const level = Q().slerp(lean.clone().invert().premultiply(yaw.clone().invert()).multiply(yaw), 0.75);
    for (const { s, at, turn } of feet) {
      const put = s === 'L' ? h.footL : h.footR, thigh = id[`thigh${s}`];
      if (h.crouch < 0) at.y += -h.crouch * k * 0.4;
      if (put?.k) at.lerp(local(put.at).add(V(0, rig.m.ankleY, 0)), put.k);
      this.limb(thigh, id[`shin${s}`], id[`foot${s}`], at, V(s === 'L' ? 0.22 : -0.22, 0, 1), level.clone().multiply(turn));
    }
    // the arms: the palm is what is put there, so the wrist stops short of it
    for (const s of ['L', 'R'] as const) {
      const hand = s === 'L' ? h.left : h.right, wrist = id[`hand${s}`], arm = id[`arm${s}`], bound = s === 'L' && this.st.tied;
      if (hand?.k && !bound) {
        const to = local(hand.at), from = this.at[arm], way = to.clone().sub(from); to.addScaledVector(way.normalize(), -0.07 * k);
        const x = s === 'L' ? 1 : -1;
        this.limb(arm, id[`fore${s}`], wrist, this.at[wrist].clone().lerp(to, hand.k), V(x * 0.55, -0.8, -0.55), null);
      }
      const fist = s === 'L' ? h.fistL : h.fistR;
      if (fist > 0.01 && !bound) for (let f = 1; f < 5; f++) for (let j = 0; j < 3; j++) { const b = rig.finger(s, f, j); S.localQ[b].copy(rig.localQ[b]).multiply(Q().setFromAxisAngle(ACROSS, -[1.25, 1.5, 0.95][j] * fist)); }
    }
    if (this.touch) {
      const { wrist, palm, fingers, reach, left } = this.touch;
      const hand = left ? id.handL : id.handR, forearm = left ? id.foreL : id.foreR;
      const turn = this.turn[hand].clone().slerp(own.clone().multiply(palm), reach);
      const point = this.at[hand].clone().lerp(local(wrist), reach);
      const elbow = left ? V(.55, -.8, -.55).lerp(left, reach) :
        V(-.55, -.8, -.55).lerp(V(0, -1, 0).applyQuaternion(turn), .8 * Math.sin(reach * Math.PI / 2));
      // Lifting the wrist to the brim does not mean lifting the whole
      // elbow past her eyes. It travels forward and opens underneath.
      if (this.touch.low) elbow.lerp(V(-.35, .05, .72), this.touch.low);
      this.limb(left ? id.armL : id.armR, forearm, hand, point, elbow, turn);
      if (this.touch.loose) {
        const fore = this.at[hand].clone().sub(this.at[forearm]).normalize();
        const along = V(0, 1, 0).applyQuaternion(turn), bend = along.angleTo(fore);
        if (bend > .91) this.set(hand, Q().setFromAxisAngle(along.cross(fore).normalize(), (bend - .91) * this.touch.loose).multiply(turn));
      }
      for (const { joint, q } of fingers) S.localQ[joint].slerp(q, reach);
    }
  }
  /** `air`: how the wind blows here (m/s). `dt` 0 draws the same moment again */
  show(a: ActorPose, dt: number, air: P3, shot = false, touch?: Touch): void {
    this.touch = touch;
    const { st } = this, blow = a.strike, cut = this.fresh || shot || this.feet.distanceToSquared(V(a.pos.x, a.pos.y, a.pos.z)) > 1.5;
    this.feet.set(a.pos.x, a.pos.y, a.pos.z); this.held = a.held ?? stands();
    st.pos = a.pos; st.facing = a.facing; st.vel = a.vel; st.grounded = !a.air; st.lookAt = a.lookAt; st.gaze = a.gaze; st.face = a.face; st.wind = air; st.talk = (a as { talk?: number }).talk ?? 0;
    st.silentFace = !a.line && !st.talk;
    st.mode = a.air?.how === 'haul' || a.air?.how === 'reel' ? 'zip' : 'move'; st.hookTarget = a.air?.hook ?? null;
    st.armed = this.kind === 'tao' || this.drawn || !!blow; st.tied = this.kind === 'zhen';
    st.clip = null; st.action = null;
    if (blow?.clip === 'block') st.action = { name: 'parry', t: Math.min(0.28, blow.u * 0.2) }; else if (blow) st.clip = { name: CLIP[blow.clip] ?? blow.clip, u: blow.u };
    // (what a shot begins with has been so for a while: the springs, the scarf and the skirt are at rest in it)
    this.films = true;
    if (cut) for (let i = 0; i < 40; i++) this.body.update(1 / 60, { ...st, vel: a.air ? a.vel : { x: 0, y: 0, z: 0 } });
    this.body.update(dt, st); this.films = false; if (cut) this.worn?.cut();
    if (this.lid) this.lid.rotation.set(0.1 - this.askew * 0.12, 0, 0.05 + this.askew * 0.3);
    if (this.body.sword) { this.body.sword.updateWorldMatrix(true, false); this.blade.grip.setFromMatrixPosition(this.body.sword.matrixWorld); this.blade.tip.set(0, 0.83, 0).applyMatrix4(this.body.sword.matrixWorld); }
    this.fresh = false;
  }
  get head(): Worn | null { return this.worn; }
  /** the scene is over: the body does its own clips again and no more, for whoever has it next */
  let(): void { this.held = stands(); this.askew = 0; this.touch = undefined; this.fresh = true; }
  /** when it goes, what the graphics card holds of it goes too */
  dispose(): void { for (const m of this.body.meshes) (m as THREE.Mesh).geometry.dispose(); }
}

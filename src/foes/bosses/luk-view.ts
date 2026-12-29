// Luk as he is seen: his body, his pole, and the two cans that hang on it. The pole goes where his right hand has it (foes/clips/luk.ts). The cans are weights on a rope, so they lag behind, fly out in a turn, and roll away when their rope is cut.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { emptyHands } from '../../hero/anim/pose';
import type { HeroState } from '../../hero/state';
import { FoeBody } from '../../yard/bodies';
import type { Parts } from '../../yard/parts';
import type { Foe } from '../foe';
import { MIDDLE } from '../clips/luk';
import { LUK, lukThings, POLE, type LukThings } from './bodies';
import type { Luk } from './luk';

const G = 9.8, HALF = POLE.long / 2 - 0.05, CAN = POLE.can[1] + 0.11;
/** a weight on a rope, and what is left of it when there is no rope */
class Can {
  readonly at = new THREE.Vector3(); private readonly was = new THREE.Vector3(); private new = true;
  /** the rope is cut */ loose = false; private lies = 0; /** how far it has rolled (radians) */ private turned = 0; private readonly roll = new THREE.Vector3(1, 0, 0); private readonly q = new THREE.Quaternion(); private readonly r = new THREE.Quaternion(); private readonly m = new THREE.Matrix4(); private readonly d = new THREE.Vector3();
  constructor(private readonly can: THREE.Object3D, private readonly rope: THREE.Object3D) {}
  /** cut: it goes on the way it was going, and a little outwards */
  cut(out: THREE.Vector3): void { if (this.loose) return; this.loose = true; this.rope.visible = false; this.was.addScaledVector(out, -0.025); }
  draw(dt: number, end: THREE.Vector3, floor: number): void {
    const { at, was, d } = this; if (this.new) { this.new = false; at.copy(end); at.y -= POLE.rope; was.copy(at); }
    // (small steps of the same length, whatever the picture takes)
    const n = Math.max(1, Math.round(dt * 120)), h = dt / n;
    for (let i = 0; i < n; i++) {
      d.subVectors(at, was).multiplyScalar(this.loose ? 1 : 1 - 1.1 * h); was.copy(at); at.add(d); at.y -= G * h * h;
      if (!this.loose) { d.subVectors(at, end); if (d.length() > POLE.rope) at.copy(end).addScaledVector(d.normalize(), POLE.rope); if (at.y < floor + CAN) at.y = floor + CAN; continue; }
      const low = floor + POLE.can[0] / 2; if (at.y <= low) { d.subVectors(at, was); at.y = low; was.y = low + Math.min(0, d.y) * 0.25; const k = 1 - Math.min(1, 2.2 * h); was.x = at.x - d.x * k; was.z = at.z - d.z * k; }
    }
    const { can, rope } = this; can.position.copy(at);
    if (!this.loose) {
      // (on the floor the rope goes slack: it is only drawn shorter, and the can stands)
      d.subVectors(end, at); const l = d.length(); this.q.setFromUnitVectors(UP, d.normalize()); rope.position.copy(end); rope.quaternion.copy(this.q); rope.scale.y = Math.max(0.05, l / POLE.rope);
      if (at.y <= floor + CAN + 0.01) this.q.identity(); can.quaternion.slerp(this.q, Math.min(1, dt * 18)); return;
    }
    // over on its side, and then it rolls. It is square: slow enough, it goes down on the side that is nearest
    d.subVectors(at, was); d.y = 0; const v = d.length(); if (v > 1e-4) this.roll.set(d.z, 0, -d.x).normalize();
    this.lies = Math.min(1, this.lies + dt / 0.35); this.turned += v * n / (POLE.can[0] / 2);
    if (v / h < 0.35) { const flat = Math.round(this.turned / (Math.PI / 2)) * (Math.PI / 2); this.turned += (flat - this.turned) * Math.min(1, dt * 9); }
    this.r.setFromRotationMatrix(this.m.makeBasis(UP, this.roll, d.crossVectors(UP, this.roll))).premultiply(this.q.setFromAxisAngle(this.roll, this.turned)); can.quaternion.slerp(this.r, this.lies);
  }
}
const UP = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3(1, 0, 0);

/** The same man does the weighing and accepts a challenge. These dimensions
 * also place the wooden cradle under the pole when he sits down. */
export const REST = { up: 1.11, out: .751, stool: .427, back: .36 } as const;
export type YardWork = 'check' | 'price' | 'sit';
export class LukView {
  readonly group = new THREE.Group(); readonly body: FoeBody; private readonly things: LukThings; private readonly left: Can; private readonly right: Can;
/** how far along the pole its middle is from his right hand (m) */ private along: number = MIDDLE.across; /** where on the pole the last can hangs: 1 the end his hand points to, which is the heavy one */ private end = 0; private after = ''; private down = 0;
  private readonly mid = new THREE.Vector3(); private readonly dir = new THREE.Vector3(1, 0, 0); private readonly a = new THREE.Vector3(); private readonly b = new THREE.Vector3(); private readonly q = new THREE.Quaternion();
  constructor(private readonly foe: Foe, private readonly luk: Luk, parts?: Parts) {
    this.body = new FoeBody(foe, 'npc', { ...LUK, holds: true }, parts); const t = this.things = lukThings(this.body.body); this.left = new Can(t.canLeft, t.ropeLeft); this.right = new Can(t.canRight, t.ropeRight);
    this.group.add(this.body.body.group, t.pole, t.canLeft, t.canRight, t.ropeLeft, t.ropeRight); this.group.name = 'luk';
  }
  /** how far before him he can set the pole down (m) without a can in its way */ private lays = 0.75;
  private clear({ pos, facing }: Foe): number {
    const s = Math.sin(facing), c = Math.cos(facing), free = (d: number): boolean => [this.left, this.right].every(({ at }) => { const x = at.x - pos.x, z = at.z - pos.z; return Math.abs(x * s + z * c - d) > POLE.can[0] * 0.75 || Math.abs(x * c - z * s) > POLE.long / 2 + POLE.can[0]; });
    return [0.75, 0.55, 1, 0.4, 1.25].find(free) ?? 0.75;
  }
  /** which can has gone: 1 his left, -1 his right */
  cut(side: 1 | -1): void { (side === 1 ? this.left : this.right).cut(this.a.copy(this.dir).multiplyScalar(side)); }
  work: YardWork | null = null;
  private resting = 0;
  private readonly gaze = new THREE.Vector3();
  private readonly idle: HeroState = { pos: new THREE.Vector3(), vel: new THREE.Vector3(),
    facing:0, grounded:true, mode:'move', armed:false, seat:REST.stool };
  private attend(dt:number, him: Vec, work:YardWork) {
    const {facing,pos} = this.foe, st=this.idle, s=Math.sin(facing), c=Math.cos(facing);
    const sits=work==='sit', price=work==='price';
    this.resting=Math.max(0,Math.min(1,this.resting+(sits?dt:-dt)/.45));
    st.facing=facing;st.mode=sits?'sit':'move';
    st.pos.x=pos.x-s*REST.back*this.resting;st.pos.y=pos.y;st.pos.z=pos.z-c*REST.back*this.resting;
    st.stance=sits?null:price?'luk_cans':'luk_cans_spent';
    st.talk=price ? .79 : 0;
    st.lookAt=price
      ? this.gaze.set(him.x,him.y+1.51,him.z)
      : this.gaze.set(pos.x+s+c*.78,pos.y+.81,pos.z+c-s*.78);
    emptyHands(this.body.body,true);
    this.body.body.update(dt,st);
  }
  draw(dt: number, him: Vec): void {
    const { body: { body }, things: t, luk, foe, mid, dir, a, b, q } = this, { part } = luk;
    if (this.work && foe.waits && !foe.yielded && part===1) this.attend(dt,him,this.work);
    else { this.resting=0; this.body.draw(dt, him, ''); }
    this.group.updateMatrixWorld(true);
    const { stance = 'cans' } = luk.look, act = foe.act?.a.id; if (act) this.after = act;
    const across = part === 1 || act === 'yoke' || part === 3 && stance === 'spent' && this.after === 'yoke', to = across ? MIDDLE.across : part === 2 ? MIDDLE.shoulder : MIDDLE.held, step = dt * 3;
    this.along += Math.max(-step, Math.min(step, to - this.along));
    const { gripR } = body.sockets; dir.set(0, 1, 0).transformDirection(gripR.matrixWorld); gripR.getWorldPosition(mid).addScaledVector(dir, this.along * body.body.s);
    if(this.resting>0){
      const k=Math.min(1,this.resting*1.88), s=Math.sin(foe.facing), c=Math.cos(foe.facing);
      mid.lerp(a.set(foe.pos.x+s*REST.out,foe.pos.y+REST.up,foe.pos.z+c*REST.out),k);
      dir.lerp(b.set(c,0,-s),k).normalize();
    }
    // (with one can left that one is the heavy end, whichever side it hung on)
    const left = !this.left.loose; if (part === 1) this.end = 0; else this.end = Math.min(1, this.end + dt / 0.5); const last = left ? 1 : -1 + 2 * this.end;
    // beaten: he sets it down before him
    if (stance === 'knee') { if (!this.down) this.lays = this.clear(foe); this.down = Math.min(1, this.down + dt / 0.9); const k = this.down * this.down * (3 - 2 * this.down), s = Math.sin(foe.facing), c = Math.cos(foe.facing); mid.lerp(a.set(foe.pos.x + s * this.lays, foe.pos.y + POLE.thick / 2 + 0.005, foe.pos.z + c * this.lays), k); dir.lerp(b.set(c, 0, -s), k).normalize(); }
    else this.down = 0;
    t.pole.position.copy(mid); t.pole.quaternion.copy(q.setFromUnitVectors(ACROSS, dir));
    this.left.draw(dt, a.copy(mid).addScaledVector(dir, HALF), foe.pos.y); this.right.draw(dt, b.copy(mid).addScaledVector(dir, HALF * (part === 1 ? -1 : last)), foe.pos.y);
    t.towelLeft.visible = luk.side === 1; t.towelRight.visible = luk.side === -1;
  }
}

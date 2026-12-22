// What a stand looks and sounds like, besides the people in it: the brass sill he stands on, his heel going back over the
// floor, a click for each one stopped, what is behind him, and the threads off her tassel.
// Cost: three to six draws, one lamp without a shadow; the people behind him are the four draws of Crowd.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { Crowd } from './crowd';
import type { Holds } from './bouts/stands';
import { Sounds } from './sounds';

const WHO = 'student'; // (plain people, until the crowd has its own)
export class StandView {
  private readonly crowd: Crowd; private readonly bits: THREE.InstancedMesh; private readonly dust: THREE.InstancedMesh; private readonly goods: THREE.Mesh[];
  private readonly live: { p: THREE.Vector3; v: THREE.Vector3; t: number; dust: boolean }[] = [];
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly s = new THREE.Vector3();
  constructor(private readonly g: Holds, scene: THREE.Scene) {
    const { stand } = g, { plan } = stand, brass = new THREE.MeshStandardNodeMaterial({ color: 0xb8923c, roughness: 0.32, metalness: 0.9 });
    const sill = new THREE.Mesh(new THREE.BoxGeometry(plan.wide * 2, 0.02, 0.09), brass);
    sill.position.set(plan.at.x, plan.at.y + 0.01, plan.at.z); sill.rotation.y = plan.out; sill.receiveShadow = true;
    this.goods = stand.goods.map((_, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(...([[0.7, 0.25, 0.5], [0.5, 0.45, 0.4], [0.22, 0.5, 0.22]] as const)[i % 3]), new THREE.MeshStandardNodeMaterial({ color: [0x8a6f45, 0x5d6a63, 0xffc56a][i % 3], emissive: i % 3 === 2 ? 0xff9a30 : 0, emissiveIntensity: 1.2 })); b.castShadow = true; return b; });
    this.bits = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.014, 0.24), new THREE.MeshBasicNodeMaterial({ color: 0xc02418, side: THREE.DoubleSide }), 40);
    this.dust = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), new THREE.MeshBasicNodeMaterial({ color: 0xa89f92, transparent: true, opacity: 0.35, depthWrite: false }), 40);
    this.bits.frustumCulled = this.dust.frustumCulled = false; this.bits.count = this.dust.count = 0;
    this.crowd = new Crowd(WHO);
    // a warm lamp over it, inside: his back has to be seen
    const lamp = new THREE.PointLight(0xffc68a, 14, 9, 2), in_ = stand.spot(-1.5, 0); lamp.position.set(in_.x, plan.at.y + 2.7, in_.z);
    if (plan.wide < 2) scene.add(lamp);
    scene.add(sill, ...this.goods, this.bits, this.dust, this.crowd.group);
    const { hero } = g.s;
    stand.onEvent((e) => {
      const at = hero.pos, play = Sounds.now;
      if (e.type === 'stopped') {
        play?.play('table_tap', { pitch: 1.9, volume: 0.9 }); // Kang's counter
        if (e.into) play?.play('land_heavy', { volume: 0.6 });
        if (e.heavy && e.foe.kind.id as string === 'zhen-practice') for (let i = 0; i < 7; i++) this.throw({ x: (at.x + e.foe.pos.x) / 2, y: at.y + 1.25, z: (at.z + e.foe.pos.z) / 2 }, false);
      }
      if (e.type === 'back') { play?.play('slide', { volume: 0.7 }); play?.play('step_stone', { volume: 1, pitch: 0.75 }); for (let i = 0; i < 9; i++) this.throw({ x: at.x, y: at.y + 0.04, z: at.z }, true); }
      if (e.type === 'takes') play?.play('ui_deny', { volume: 0.8 });
    });
  }
  private throw(p: Vec, dust: boolean): void {
    const a = Math.random() * 6.28, v = Math.random();
    this.live.push({ p: new THREE.Vector3(p.x, p.y, p.z), v: dust ? new THREE.Vector3(Math.cos(a) * v * 0.9, 0.2 + v * 0.35, Math.sin(a) * v * 0.9) : new THREE.Vector3(Math.cos(a) * (0.3 + v), 0.3 + v * 0.7, Math.sin(a) * (0.3 + v)), t: 0, dust });
    if (this.live.length > 70) this.live.shift();
  }
  draw(dt: number, _feet?: Vec, eye?: { position: Vec }): void {
    const { stand } = this.g;
    stand.goods.forEach((g, i) => { const b = this.goods[i], h = stand.holds[i]; b.visible = h !== 'gone'; b.position.set(g.x, g.y + (h ? 0.3 : 0.24), g.z); });
    let bits = 0, dust = 0;
    for (let i = this.live.length - 1; i >= 0; i--) {
      const l = this.live[i], long = l.dust ? 0.7 : 3.4;
      if ((l.t += dt) > long) { this.live.splice(i, 1); continue; }
      l.p.addScaledVector(l.v, dt); l.v.multiplyScalar(Math.exp(-(l.dust ? 3 : 1.4) * dt)); if (!l.dust) l.v.y -= 0.16 * dt;
      const u = l.t / long, k = l.dust ? (0.5 + 2.2 * u) * (1 - u) + 0.01 : u > 0.8 ? (1 - u) / 0.2 : 1;
      this.q.setFromEuler(this.e.set(Math.sin(l.t * 2.1 + i) * 1.2, l.t * 1.7 + i, Math.cos(l.t * 1.6 + i) * 1.1));
      this.m.compose(l.p, this.q, this.s.setScalar(k));
      if (l.dust) this.dust.setMatrixAt(dust++, this.m); else this.bits.setMatrixAt(bits++, this.m);
      if (dust >= 40 || bits >= 40) break;
    }
    this.bits.count = bits; this.dust.count = dust; this.bits.instanceMatrix.needsUpdate = this.dust.instanceMatrix.needsUpdate = true;
    // (nobody right in front of the lens)
    this.crowd.draw(eye ? this.g.people.filter((p) => Math.hypot(p.x - eye.position.x, p.z - eye.position.z) > 1.5) : this.g.people, dt);
  }
}

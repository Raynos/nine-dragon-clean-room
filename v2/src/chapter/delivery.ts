// The same little case turns up in the Courier's hand, on the dining table
// and on the outside of the left sleeve. Keep it attached to the skeleton.
import * as T from 'three/webgpu';
import type { Hero } from '../hero/hero';
import { SQUARE_Y as F } from '../ground/atlas';

const clamp = (n: number) => Math.min(1, Math.max(n, 0));
export class DeliveryProps {
  readonly parcel = new T.Group();
  private signal = new T.MeshBasicMaterial({ color: 0xf45124 });
  private bullet = new T.Mesh(new T.BoxGeometry(1, .009, .008), new T.MeshBasicMaterial({ color: 0xffede0 }));
  private debris = new T.InstancedMesh(new T.TetrahedronGeometry(.073), new T.MeshBasicMaterial({ color: 0xf6fcff }), 33);
  private scratch = new T.Object3D();
  private ready = false;
  constructor(private scene: T.Scene, private courier: Hero) {
    const parts = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: .38, metalness: .27 }), 60);
    let n = 0;
    const fit = (x: number, y: number, z: number, a: number, b: number, c: number, colour: number, turn = 0) => {
      const o = this.scratch;
      o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.set(a, b, c); o.updateMatrix();
      parts.setMatrixAt(n, o.matrix);
      parts.setColorAt(n++, new T.Color(colour));
    };
    const enamel = 0x183b39, gold = 0xe5a454;
    fit(0, 0, 0, .355, .12, .188, enamel);
    fit(0, .061, 0, .31, .018, .172, 0x862d1d);
    fit(0, .005, 0, .358, .009, .193, gold);
    for (const s of [-1, 1]) {
      fit(s * .157, .013, 0, .023, .138, .202, gold);
      fit(s * .158, .014, 0, .012, .142, .206, 0x7c3d23);
      for (const v of [-1, 1]) {
        fit(s * .077, .082, v * .064, .091, .012, .006, gold);
        fit(s * .131, .082, v * .036, .006, .013, .053, gold);
        fit(s * .127, 0, v * .098, .006, .04, .01, gold);
        for (let i = 0; i < 4; i++) fit(s * (.061 + i * .016), .079, v * .019, .008, .01, .039, gold, v * s * .33);
      }
    }
    fit(0, .076, 0, .092, .019, .092, gold, .785);
    fit(0, .083, 0, .076, .018, .076, enamel, .785);
    parts.count = n;
    const core = new T.Mesh(new T.CylinderGeometry(.031, .031, .019, 16), this.signal);
    core.position.y = .097;
    this.parcel.add(parts, core);
    scene.add(this.parcel, this.bullet, this.debris);
    this.debris.frustumCulled = false;
    this.bullet.visible = this.debris.visible = false;
    this.carry(false, 0);
  }

  carry(bound: boolean, time: number) {
    this.debris.visible = this.bullet.visible = false;
    const socket = bound ? this.courier.sockets.hook : this.courier.sockets.back;
    if (socket !== this.parcel.parent) {
      socket.add(this.parcel);
      this.parcel.position.set(bound ? .006 : .09, bound ? -.018 : -.12, bound ? .064 : .105);
      this.parcel.rotation.set(Math.PI / 2, 0, bound ? Math.PI / 2 : -.31);
      this.parcel.scale.setScalar(bound ? .79 : 1);
    }
    this.ready = bound;
    this.signal.color.setHex(bound ? 0xff4314 : 0x213933).multiplyScalar(bound ? 1.2 + 2.7 * Math.pow(Math.max(0, Math.cos(time * 6)), 9) : 1);
  }
  stand(shot: number, hand: number, time: number) {
    if (shot > 1.12 || this.ready) this.carry(true, time);
    else {
      if (this.parcel.parent !== this.scene) this.scene.add(this.parcel);
      const u = clamp(hand * .61);
      this.parcel.position.set(-27.05, F + .822, -57.85 - u * .36);
      this.parcel.rotation.set(0, -.17 + .31 * u, 0);
      this.signal.color.setHex(shot > -.29 ? 0xff5418 : 0x23e5c1);
    }
    this.bullet.visible = shot >= -.19 && shot < -.035 || shot >= .39 && shot < .57;
    if (this.bullet.visible) {
      const u = clamp((shot < 0 ? shot + .19 : shot - .39) / .18);
      this.bullet.position.set(-40.3 + u * 13.3, F + 2.46 - u * 1.16, -59.51 + u * (shot < 0 ? .22 : 2.45));
      this.bullet.scale.x = 3.94; this.bullet.rotation.set(0, shot < 0 ? -.016 : -.18, -.083);
    }
    this.debris.visible = shot > -.16 && shot < 2.21;
    if (this.debris.visible) {
      const o = this.scratch;
      for (let i = 0; i < this.debris.count; i++) {
        const u = shot + .16, a = 2.4 * i;
        o.position.set(-41.8 + u * (i * .32 + 6), F + Math.max(.05, 2.7 + u * 3.84 * Math.cos(a) - 4.9 * u * u), -59.2 + u * Math.sin(a) * 2);
        o.scale.set(.38, 1.2, .058); o.rotation.set(a, u * (9 + i), u * 17 + a); o.updateMatrix();
        this.debris.setMatrixAt(i, o.matrix);
      }
      this.debris.instanceMatrix.needsUpdate = true;
    }
  }
}

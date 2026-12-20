// The same little case turns up in the Courier's hand, on the dining table
// and on the outside of the left sleeve. Keep it attached to the skeleton.
import * as T from 'three/webgpu';
import { deliveryCase } from '../hero/delivery-case';
import type { Hero } from '../hero/hero';
import { SQUARE_Y as F } from '../ground/atlas';

const clamp = (n: number) => Math.min(1, Math.max(n, 0));
export class DeliveryProps {
  private readonly delivery: ReturnType<typeof deliveryCase>;
  get parcel() { return this.delivery.parcel; }
  private bullet = new T.Mesh(new T.BoxGeometry(1, .009, .008), new T.MeshBasicMaterial({ color: 0xffede0 }));
  private debris = new T.InstancedMesh(new T.TetrahedronGeometry(.073), new T.MeshBasicMaterial({ color: 0xf6fcff }), 33);
  private scratch = new T.Object3D();
  private ready = false;
  constructor(private scene: T.Scene, courier: Hero) {
    this.delivery = deliveryCase(courier);
    scene.add(this.bullet, this.debris);
    this.debris.frustumCulled = false;
    this.bullet.visible = this.debris.visible = false;
    this.carry(false, 0);
  }

  carry(bound: boolean, time: number) {
    this.debris.visible = this.bullet.visible = false;
    this.delivery.carry(bound, time);
    this.ready = bound;
  }
  stand(shot: number, hand: number, time: number) {
    if (shot > 1.12 || this.ready) this.carry(true, time);
    else {
      if (this.parcel.parent !== this.scene) this.scene.add(this.parcel);
      const u = clamp(hand * .61);
      this.parcel.position.set(-27.1, F + .83, -58.09 - u * .16);
      this.parcel.rotation.set(0, -.17 + .31 * u, 0);
      this.delivery.signal.color.setHex(shot > -.29 ? 0xff5418 : 0x23e5c1);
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

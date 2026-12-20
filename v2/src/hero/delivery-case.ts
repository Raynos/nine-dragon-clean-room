// The delivery has one physical case per Courier, shared between the handoff,
// free movement and the portrait. The cinematic owns the table animation.
import * as T from 'three/webgpu';
import type { Hero } from './hero';

const strappedAt = new T.Vector3(.006, -.029, .072);
const strappedQ = new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI / 2, Math.PI / 2));
const strapScale = .79;

class DeliveryCase {
  readonly parcel = new T.Group();
  readonly signal = new T.MeshBasicMaterial({ color: 0xf45124 });
  private readonly parts: T.InstancedMesh;
  private readonly closed: number;
  private readonly strapped: number;

  constructor(private courier: Hero) {
    this.parcel.name = 'sealed-case';
    const scratch = new T.Object3D();
    const parts = this.parts = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: .34, metalness: .37 }), 88);
    let n = 0;
    const fit = (x: number, y: number, z: number, a: number, b: number, c: number, colour: number, turn = 0, roll = 0) => {
      const o = scratch;
      o.position.set(x, y, z); o.rotation.set(roll, turn, 0); o.scale.set(a, b, c); o.updateMatrix();
      parts.setMatrixAt(n, o.matrix);
      parts.setColorAt(n++, new T.Color(colour));
    };
    const enamel = 0x1c393b, gold = 0xbc8747;
    fit(0, 0, 0, .355, .12, .188, enamel);
    fit(0, .061, 0, .31, .018, .172, 0x862d1d);
    fit(0, .005, 0, .358, .009, .193, gold);
    for (const s of [-1, 1]) {
      fit(0, -.047, s * .095, .316, .007, .006, 0x747d74);
      fit(s * .091, -.060, 0, .041, .012, .192, 0x495051);
      fit(s * .091, -.060, 0, .025, .016, .198, 0x212b2a);
      fit(s * .157, .013, 0, .023, .138, .202, gold);
      // Recessed steel rail along the short edge, with two enamel bolts.
      fit(s * .179, .024, 0, .006, .042, .155, 0x656965);
      for (const v of [-1, 1]) fit(s * .183, .024, v * .055, .006, .014, .016, 0x242725);
      fit(s * .158, .014, 0, .012, .142, .206, 0x7c3d23);
      for (const v of [-1, 1]) {
        fit(s * .091, -.033, v * .098, .039, .043, .009, 0x67402b);
        fit(s * .091, -.031, v * .104, .028, .012, .005, gold);
        fit(s * .077, .082, v * .064, .091, .012, .006, gold);
        fit(s * .131, .082, v * .036, .006, .013, .053, gold);
        fit(s * .127, 0, v * .098, .006, .04, .01, gold);
        for (let i = 0; i < 4; i++) fit(s * (.061 + i * .016), .079, v * .019, .008, .01, .039, gold, v * s * .33);
      }
    }
    fit(0, .076, 0, .092, .019, .092, gold, .785);
    fit(0, .083, 0, .076, .018, .076, enamel, .785);
    this.closed = n;
    // Two leather loops engage after the release. They share the box draw.
    // The hook is offset from the forearm axis. Bring the twist bone's
    // centre into case coordinates before cutting both leather loops.
    const hook = courier.sockets.hook;
    const centre = hook.position.clone().negate().applyQuaternion(hook.quaternion.clone().invert())
      .sub(strappedAt).applyQuaternion(strappedQ.clone().invert()).divideScalar(strapScale);
    for (const side of [-1, 1]) {
      const ring = courier.body.limbRing('arm', 'L', side < 0 ? 1.27 : 1.84, side < 0 ? .029 : .017);
      const r = (ring.rx + ring.rz) / (2 * strapScale);
      for (let j = 0; j < 12; j++) {
        const a = j * Math.PI / 6;
        fit(side * .091, centre.y + r * Math.cos(a), centre.z + r * Math.sin(a), .035, .011, .56 * r, 0x5a3522, 0, a);
      }
      fit(side * .091, centre.y - r, centre.z, .043, .017, .034, gold);
      fit(side * .091, centre.y - r - .01, centre.z, .027, .006, .021, 0x3e2318);
    }
    this.strapped = n;
    parts.count = this.closed;
    parts.frustumCulled = false;
    const core = new T.Mesh(new T.CylinderGeometry(.031, .031, .019, 16), this.signal);
    core.position.y = .097;
    this.parcel.add(parts, core);
  }

  carry(bound: boolean, time: number) {
    const socket = bound ? this.courier.sockets.hook : this.courier.sockets.back;
    if (socket !== this.parcel.parent) {
      socket.add(this.parcel);
      this.parts.count = bound ? this.strapped : this.closed;
      if (bound) this.parcel.position.copy(strappedAt);
      else this.parcel.position.set(.09, -.12, -.105);
      // The long axis follows the launcher. Its seal faces away from the
      // sleeve, and the back mount sits outside the coat.
      if (bound) this.parcel.quaternion.copy(strappedQ);
      else this.parcel.rotation.set(-Math.PI / 2, .31, 0);
      this.parcel.scale.setScalar(bound ? strapScale : 1);
    }
    this.signal.color.setHex(bound ? 0xff4314 : 0x213933).multiplyScalar(bound ? 1.2 + 2.7 * Math.pow(Math.max(0, Math.cos(time * 6)), 9) : 1);
  }
}

const cases = new WeakMap<Hero, DeliveryCase>();
export function deliveryCase(hero: Hero): DeliveryCase {
  let prop = cases.get(hero);
  if (!prop) { prop = new DeliveryCase(hero); cases.set(hero, prop); }
  return prop;
}

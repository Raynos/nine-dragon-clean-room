import { Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import type { Pose } from '../core/rides';
import { smooth } from '../core/rng';
import { FloorShade } from '../crowd/floor-shade';
import type { Hero } from '../hero/hero';
import { T3 } from './scenes/c03';

// Use tenths of a metre for the floor stamps. The usual 30 cm soft
// end then fits the strip of cane and stands 1.2 mm off the steel.
const UNIT = .1;

/** A contact on the sloping sheet follows the moving car and stays
 * under the planted part of each boot. The soft edge opens as the
 * fingers lift the chip. One batch for the whole roof. */
export class RoofShade {
  private readonly shade = new FloorShade(16);
  readonly mesh = this.shade.mesh;
  private readonly frame = new Matrix4();
  private readonly rotation = new Quaternion();
  private readonly a = new Vector3();
  private readonly b = new Vector3();
  private readonly spot = new Vector3();

  constructor() {
    this.mesh.name = 'Roof contacts';
    this.mesh.scale.setScalar(UNIT);
  }

  /** The parent is centred on top of the car, turned round for the shot. */
  draw(t: number, deck: Pick<Pose, 'rot'>, tao: Hero, zhen: Hero, ho: Hero, cane: Vector3) {
    const { shade, mesh } = this;
    shade.begin();
    if (t < T3.hat || (t >= T3.cut && t < T3.near) || (t >= T3.ho && t < T3.black)) {
      const { x, y, z, w } = deck.rot;
      mesh.parent!.getWorldQuaternion(mesh.quaternion).invert().multiply(this.rotation.set(x, y, z, w));
      mesh.updateWorldMatrix(false, false);
      this.frame.copy(mesh.matrixWorld).invert();
      if (t < T3.ho) { this.boots(tao); this.boots(zhen); }
      else {
        this.boots(ho);
        const p = this.spot.copy(cane).applyMatrix4(this.frame);
        const h = Math.max(0, p.y * UNIT - .014);
        const down = 1 - smooth(0, .14, h);
        // 64 by 49 mm when the binding rests on the roof.
        this.put(p, .064 + h, .049 + h, .76 * down * down);
        ho.sockets.gripL.getWorldPosition(p).applyMatrix4(this.frame);
        this.put(p, .29, .2, .48 * (1 - smooth(.04, .29, p.y * UNIT)));
      }
    }
    shade.end();
  }

  private put(p: Vector3, size: number, width: number, dark: number, dx = 1, dz = 0) {
    this.shade.put(p.x, 0, p.z, dx, dz, .3 - size / UNIT, dark, width / UNIT);
  }

  private boots(body: Hero) {
    const { rig, bones } = body;
    for (const side of ['L', 'R'] as const) {
      const a = bones[rig.id[`foot${side}`]].getWorldPosition(this.a).applyMatrix4(this.frame);
      const b = bones[rig.id[`toe${side}`]].getWorldPosition(this.b).applyMatrix4(this.frame);
      const dx = b.x - a.x, dz = b.z - a.z;
      const heel = 1 - smooth(.015, .12, a.y * UNIT - rig.m.ankleY);
      const toe = 1 - smooth(.015, .12, b.y * UNIT - rig.m.sole - .018);
      this.put(a, .216, .149, .91 * heel, dx, dz);
      this.put(b, .241, .161, .85 * toe, dx, dz);
      this.put(this.spot.lerpVectors(a, b, .42), .55, .33, .43 * Math.max(heel, toe), dx, dz);
    }
  }
}

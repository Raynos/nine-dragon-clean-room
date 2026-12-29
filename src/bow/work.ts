// Parts of the smith's work that do not move against one another share a
// vertex-coloured mesh. Everything is in metres in the light of the street.
import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Point = [number, number, number];
export const OAK = 0x6d3621, END = 0x301b19, HORN = 0x1a2631, STEEL = 0x546977, EDGE = 0x9fb5c0;
export const BRASS = 0xcca056, WIRE = 0xd87739, CORD = 0x862c1a, LINEN = 0xd0b581;
const Y = new T.Vector3(0, 1, 0);
export class Work {
  private parts: T.BufferGeometry[] = [];
  private add(g: T.BufferGeometry, colour: number, x = 0, y = 0, z = 0): void {
    const a = g.index ? g.toNonIndexed() : g;
    a.translate(x, y, z);
    const p = a.getAttribute('position'), c = new T.Color(colour), rgb = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      // Small variations on the same plank, including its cut ends.
      const v = .96 + .04 * Math.sin(p.getX(i) * 100 + p.getY(i) * 51 + p.getZ(i) * 8);
      rgb[i * 3] = c.r * v; rgb[i * 3 + 1] = c.g * v; rgb[i * 3 + 2] = c.b * v;
    }
    a.setAttribute('color', new T.BufferAttribute(rgb, 3));
    this.parts.push(a);
  }
  block(c: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0): void {
    this.add(new T.BoxGeometry(w, h, d).rotateX(tilt), c, x, y, z);
  }
  bead(c: number, x: number, y: number, z: number, w: number, h = w, d = w): void {
    this.add(new T.SphereGeometry(1, 9, 6).scale(w, h, d), c, x, y, z);
  }
  rod(c: number, a: Point, b: Point, r: number, end = r, sides = 9): void {
    const pos = new T.Vector3(...a), v = new T.Vector3(...b).sub(pos), len = v.length();
    if (len < 1e-5) return;
    const centre = pos.addScaledVector(v, .5);
    const q = new T.Quaternion().setFromUnitVectors(Y, v.normalize());
    this.add(new T.CylinderGeometry(end, r, len, sides).applyQuaternion(q), c, centre.x, centre.y, centre.z);
  }
  hoop(c: number, x: number, y: number, z: number, r: number, wire: number, arc = Math.PI * 2, angle = 0, tilt = 0): void {
    this.add(new T.TorusGeometry(r, wire, 6, 28, arc).rotateZ(angle).rotateY(tilt), c, x, y, z);
  }
  finish(roughness = .48, metalness = .32): T.Mesh<T.BufferGeometry, T.MeshStandardNodeMaterial> {
    const geo = mergeGeometries(this.parts)!;
    this.parts = [];
    return new T.Mesh(geo, new T.MeshStandardNodeMaterial({ vertexColors: true, roughness, metalness }));
  }
}

export function free(group: T.Object3D): void {
  group.removeFromParent();
  group.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose();
  });
}

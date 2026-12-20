// Small forged parts of a fighter's kit. Built once in the bind pose.
// Axes in metres on a 1.75 m figure. On a grip +Y is along the bore or blade.
import { Quaternion, Vector3 } from 'three/webgpu';
import { MAT, Skin } from './geo';
import { prism, type Wardrobe } from './garments';
import { sockets, type Side } from './skeleton';

export type Pt = [number, number, number];
export type Finish = number[];
export const IRON = [0.039, 0.037, 0.042, 1],
  INK = [0.011, 0.015, 0.021, 1],
  LEAD = [0.124, 0.148, 0.16, 1],
  STEEL = [0.33, 0.38, 0.38, 1],
  SILVER = [0.63, 0.64, 0.56, 1],
  OXIDE = [0.176, 0.039, 0.015, 1],
  BRASS = [0.56, 0.26, 0.042, 1],
  GOLD = [0.86, 0.495, 0.104, 1],
  RED = [0.43, 0.014, 0.012, 1],
  WINE = [0.105, 0.006, 0.011, 1],
  HIDE = [0.067, 0.024, 0.009, 1],
  BONE = [0.67, 0.546, 0.32, 1],
  JADE = [0.021, 0.172, 0.143, 1],
  INDIGO = [0.017, 0.034, 0.082, 1],
  ICE = [0.035, 0.56, 0.96, 1],
  CORAL = [0.97, 0.106, 0.027, 1],
  LIME = [0.45, 0.85, 0.025, 1];

const up = new Vector3(0, 1, 0);
const axis = (a: Pt, b: Pt) => new Quaternion().setFromUnitVectors(up, new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize());

export class Forge {
  private skin = new Skin();
  private origin = new Vector3();
  private q = new Quaternion();
  private signal = 0;
  constructor(
    private W: Wardrobe,
    bone: string
  ) {
    this.on(bone);
  }

  /** Bone origin, body axes. */
  on(bone: string) {
    const r = this.W.B.rig,
      id = r.id[bone];
    this.origin.copy(r.restPos[id]);
    this.q.identity();
    this.skin.one(id);
    this.signal = 0;
    return this;
  }
  /** The same handle frame as the IK constraints and the weapons in gang.ts. */
  grip(side: Side) {
    const r = this.W.B.rig,
      hand = 'hand' + side,
      joint = r.id[hand];
    const handle = sockets(r)['grip' + side];
    this.on(hand);
    this.origin.add(handle.pos.clone().applyQuaternion(r.restQ[joint]));
    this.q.copy(r.restQ[joint]).multiply(handle.q);
    return this.warn(1);
  }
  /** Elbow towards wrist. */
  forearm(side: Side) {
    const r = this.W.B.rig;
    this.on('fore' + side);
    this.q.setFromUnitVectors(up, r.restPos[r.id['hand' + side]].clone().sub(this.origin).normalize());
    return this.warn(0.83);
  }
  warn(amount: number) {
    this.signal = amount;
    return this;
  }
  private point(x: number, y: number, z: number) {
    return new Vector3(x, y, z).multiplyScalar(this.W.B.s).applyQuaternion(this.q).add(this.origin);
  }
  private finish(from: number) {
    const g = this.W.gear;
    if (this.signal) for (let i = from; i < g.verts; i++) g.uv1[i * 2] = -this.signal;
  }
  /** Each row gives height, half-width, half-depth and optional centre offsets. */
  plate(rows: [number, number, number, number?, number?][], finish: Finish, mat: number = MAT.metal) {
    const g = this.W.gear,
      start = g.verts;
    prism(
      g,
      rows.map(([y, w, d, x = 0, z = 0]) => [
        this.point(x - w, y, z - d),
        this.point(x - w, y, z + d),
        this.point(x + w, y, z + d),
        this.point(x + w, y, z - d),
      ]),
      this.skin,
      mat,
      finish
    );
    this.finish(start);
  }
  /** Bevels keep the shoulder plates from becoming black rectangles when
   * viewed against a hot lamp. */
  shell(rows: [number, number, number, number][], finish: Finish) {
    const g = this.W.gear,
      start = g.verts;
    prism(
      g,
      rows.map(([y, w, d, x]) => [
        this.point(x - w, y, -0.48 * d),
        this.point(x - w, y, 0.48 * d),
        this.point(x - 0.57 * w, y, d),
        this.point(x + 0.57 * w, y, d),
        this.point(x + w, y, 0.48 * d),
        this.point(x + w, y, -0.48 * d),
        this.point(x + 0.57 * w, y, -d),
        this.point(x - 0.57 * w, y, -d),
      ]),
      this.skin,
      MAT.metal,
      finish
    );
    this.finish(start);
  }
  box([x, y, z]: Pt, w: number, h: number, d: number, finish: Finish, mat: number = MAT.metal) {
    this.plate(
      [
        [y - h * 0.5, w * 0.5, d * 0.5, x, z],
        [y + h * 0.5, w * 0.5, d * 0.5, x, z],
      ],
      finish,
      mat
    );
  }
  /** Forged shafts, angled inlay or rivets. */
  rod(a: Pt, b: Pt, r: number, finish: Finish, n = 6, mat: number = MAT.metal, r1 = r) {
    const g = this.W.gear,
      start = g.verts,
      q = axis(a, b);
    // Round stock has a burnished edge. Share each rim between the cap and
    // the wall, with its normal biased slightly towards the machined end.
    // A round fitting now occupies 2n vertices instead of six per segment.
    if (n > 4) {
      const v = new Vector3(),
        normal = new Vector3(),
        scale = this.W.B.s;
      const length = Math.max(0.0001, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])),
        slope = (r - r1) / length;
      const oq = this.q.clone().multiply(q);
      for (let i = 0; i < n; i++) {
        const t = (-i * 2 * Math.PI) / n,
          x = Math.cos(t),
          z = Math.sin(t);
        for (let k = 0; k < 2; k++) {
          const c = k ? b : a,
            rad = k ? r1 : r;
          v.set(rad * x, 0, rad * z).applyQuaternion(q);
          const vert = g.vert(
            this.point(c[0] + v.x, c[1] + v.y, c[2] + v.z),
            this.skin,
            x * rad * scale,
            (k * length + z * rad) * scale,
            mat,
            finish
          );
          g.setNormal(
            vert,
            normal
              .set(x, slope + (k ? 0.4 : -0.4), z)
              .normalize()
              .applyQuaternion(oq)
          );
        }
        const s = start + i * 2,
          next = start + ((i + 1) % n) * 2;
        g.quad(s, next, next + 1, s + 1);
        if (i > 0 && i < n - 1) {
          g.tri(start, next, s);
          g.tri(start + 1, s + 1, next + 1);
        }
      }
      this.finish(start);
      return;
    }
    const section = ([x, y, z]: Pt, rad: number) =>
      Array.from({ length: n }, (_, i) => {
        const t = (-i * 2 * Math.PI) / n;
        const v = new Vector3(rad * Math.cos(t), 0, rad * Math.sin(t)).applyQuaternion(q);
        return this.point(x + v.x, y + v.y, z + v.z);
      });
    prism(g, [section(a, r), section(b, r1)], this.skin, mat, finish);
    this.finish(start);
  }
  collar(y: number, h: number, r: number, finish: Finish, mat: number = MAT.metal, n = 8) {
    this.rod([0, y - h * 0.5, 0], [0, y + h * 0.5, 0], r, finish, n, mat);
  }
}

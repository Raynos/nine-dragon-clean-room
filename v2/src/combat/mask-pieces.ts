// The Red Mask breaks along the edges of its actual lacquer triangles. Build
// the pieces with the pooled fighter, including a turned lining and torn edges.
// His face, flags, weapon and clothing stay on the same rig throughout.
import * as T from 'three/webgpu';
import type { Hero } from '../hero/hero';
import { MAT } from '../hero/geo';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const UP = V(0, 1, 0);
const FRONT = V(0, 0, 1);
const G = 9.81, SPLIT = .14;

interface Piece {
  mesh: T.Mesh;
  centre: T.Vector3;
  velocity: T.Vector3;
  axis: T.Vector3;
  spin: number;
  landed: boolean;
}

/** Cut in head coordinates, so the breaks run through the same features
 * on the sparse phone mesh and the much denser close-up. */
function region(x: number, y: number): number {
  const seam = .008 * Math.sin(y * 78) + .004 * Math.cos(221 * y);
  const across = .005 * Math.sin(227 * x);
  if (y > .096 + .19 * x + across) return x < seam - .028 ? 0 : 1;
  if (y < -.037 - .29 * x + across) return x < seam + .013 ? 4 : 5;
  return x < seam ? 2 : 3;
}

function fracture(hero: Hero): Piece[] {
  const shell = hero.mask!;
  const g = shell.geometry, src = g.index!, p = g.getAttribute('position'), n = g.getAttribute('normal');
  const col = g.getAttribute('color'), mat = g.getAttribute('mat');
  const head = hero.rig.id.head, pivot = hero.rig.restPos[head], unit = hero.rig.m.hk;
  const inverse = hero.rig.restQ[head].clone().invert();
  const buckets = Array.from({ length: 6 }, () => [] as number[]);
  for (let i = shell.start; i < src.count; i += 3) {
    const a = src.getX(i), b = src.getX(i + 1), c = src.getX(i + 2);
    const x = ((p.getX(a) + p.getX(b) + p.getX(c)) / 3 - pivot.x) / unit;
    const y = ((p.getY(a) + p.getY(b) + p.getY(c)) / 3 - pivot.y) / unit;
    // The two eye lamps fall with the cheek they are fastened to.
    const id = mat.getX(a) === MAT.glow ? (x < 0 ? 2 : 3) : region(x, y);
    buckets[id].push(a, b, c);
  }
  const material = new T.MeshStandardNodeMaterial({ vertexColors: true, metalness: .13, roughness: .34 });
  return buckets.map((indices, id) => {
    const geo = new T.BufferGeometry(), centre = V();
    const position: number[] = [], normal: number[] = [], color: number[] = [], faces: number[] = [];
    const vertex = new Map<number, number>(), boundary = new Map<number, [number, number]>();
    const point = (i: number) => V(p.getX(i), p.getY(i), p.getZ(i)).sub(pivot).applyQuaternion(inverse);
    const out = (i: number) => V(n.getX(i), n.getY(i), n.getZ(i)).applyQuaternion(inverse);
    for (const i of indices) if (!vertex.has(i)) {
      vertex.set(i, position.length / 3);
      const v = point(i), u = out(i);
      centre.add(v);
      position.push(v.x, v.y, v.z);
      normal.push(u.x, u.y, u.z);
      color.push(col.getX(i), col.getY(i), col.getZ(i));
      v.addScaledVector(u, -.0035 * unit);
      position.push(v.x, v.y, v.z);
      normal.push(-u.x, -u.y, -u.z);
      color.push(.105, .036, .015);
    }
    centre.divideScalar(vertex.size);
    const edge = (a: number, b: number) => {
      const key = Math.min(a, b) * p.count + Math.max(a, b);
      if (!boundary.delete(key)) boundary.set(key, [a, b]);
    };
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i], b = indices[i + 1], c = indices[i + 2];
      const x = vertex.get(a)!, y = vertex.get(b)!, z = vertex.get(c)!;
      faces.push(x, y, z, z + 1, y + 1, x + 1);
      edge(a, b); edge(b, c); edge(c, a);
    }
    // The pale wood beneath the paint catches a highlight on a fresh break.
    for (const [a, b] of boundary.values()) {
      const x = point(a), y = point(b), na = out(a), nb = out(b);
      const side = y.clone().sub(x).cross(na).normalize();
      const k = position.length / 3;
      for (const v of [x, y, x.clone().addScaledVector(na, -.0035 * unit), y.clone().addScaledVector(nb, -.0035 * unit)]) {
        position.push(v.x, v.y, v.z);
        normal.push(side.x, side.y, side.z);
        color.push(.85, .46, .17);
      }
      faces.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    geo.setIndex(faces);
    geo.translate(-centre.x, -centre.y, -centre.z);
    const mesh = new T.Mesh(geo, material);
    mesh.name = 'Scarlet lacquer ' + id;
    return { mesh, centre, velocity: V(), axis: V(), spin: 0, landed: false };
  });
}

/** Lowest point of the actual rotated piece, measured from its own origin.
 * Only needed near the floor and while a shard is still tumbling. */
function support(piece: Piece, inverse: T.Quaternion, local: T.Vector3): number {
  const { mesh } = piece, p = mesh.geometry.getAttribute('position');
  local.copy(UP).applyQuaternion(inverse.copy(mesh.quaternion).invert()).multiply(mesh.scale);
  let y = 0;
  for (let i = 0; i < p.count; i++) y = Math.min(y, local.x * p.getX(i) + local.y * p.getY(i) + local.z * p.getZ(i));
  return -y;
}

export class MaskBreak {
  readonly group = new T.Group();
  private readonly parts: Piece[];
  private readonly scratch = V();
  private readonly turn = new T.Quaternion();
  private readonly head: T.Bone;
  private floor = 0;
  private age = 0;
  private broken = false;

  constructor(private readonly hero: Hero) {
    this.head = hero.bones[hero.rig.id.head];
    this.group.name = 'Fallen Red Mask';
    this.parts = fracture(hero);
    this.group.add(...this.parts.map(p => p.mesh));
    this.reset(false);
  }

  /** Assigning the pool slot to an already exposed fighter, including after a
   * save reload, must never fire a second break. */
  reset(exposed: boolean): void {
    this.age = 0;
    this.broken = exposed;
    this.group.visible = false;
    this.hero.wearMask(!exposed);
  }

  expose(ground: number, animate: boolean): void {
    if (this.broken) return;
    this.reset(true);
    if (!animate) return;
    this.floor = ground;
    this.group.visible = true;
    this.split(0);
  }

  // Retain the head transform for the first few frames. If the pole swings
  // through the parry, the crack must still open on the moving face.
  private split(t: number): void {
    this.head.updateWorldMatrix(true, false);
    const gap = .00055 + t * t * .006;
    for (let i = 0; i < this.parts.length; i++) {
      const part = this.parts[i], { mesh } = part;
      const side = i % 2 ? 1 : -1;
      this.head.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
      // First open hairline gaps on the face, then let the lacquer clear the chin.
      mesh.position.copy(part.centre).add(this.scratch.set(gap * side, gap * (1 - Math.floor(i / 2)), gap * 1.7))
        .applyMatrix4(this.head.matrixWorld);
      if (t < 1) continue;
      part.velocity.set(side * (.65 + .16 * (i % 3)), .94 - i * .19, 1.18 + .16 * (i % 4)).applyQuaternion(mesh.quaternion);
      part.velocity.y += .49;
      part.axis.set(.84 - i * .27, side * (.43 + .09 * i), -.65 * side).normalize().applyQuaternion(mesh.quaternion);
      part.spin = 6.4 + .89 * i;
      part.landed = false;
    }
  }

  tick(dt: number): void {
    if (!this.group.visible || this.age >= 2.4 || dt <= 0) return;
    dt = Math.min(dt, 2.4 - this.age);
    if (this.age < SPLIT) {
      const step = Math.min(dt, SPLIT - this.age);
      this.age += step;
      dt -= step;
      this.split(this.age / SPLIT);
    }
    // Resolve the bounces in small steps even at the lower phone frame rates.
    while (dt > 1e-6) {
      const step = Math.min(dt, 1 / 90);
      this.age += step;
      dt -= step;
      for (const p of this.parts) this.move(p, step);
    }
  }

  private move(p: Piece, dt: number): void {
    const { mesh, velocity } = p;
    if (!p.landed) {
      mesh.position.addScaledVector(velocity, dt);
      mesh.position.y -= .5 * G * dt * dt;
      velocity.y -= G * dt;
      mesh.quaternion.premultiply(this.turn.setFromAxisAngle(p.axis, p.spin * dt));
      if (mesh.position.y > this.floor + .24) return;
      const y = this.floor + support(p, this.turn, this.scratch) + .001;
      if (mesh.position.y > y || velocity.y > 0) return;
      mesh.position.y = y;
      velocity.x *= .51;
      velocity.z *= .51;
      velocity.y *= -.24;
      p.spin *= .52;
      p.landed = velocity.y < .5;
    } else {
      // Let the shell rock flat on whichever face struck the floor.
      const n = this.scratch.copy(FRONT).applyQuaternion(mesh.quaternion);
      if (n.y < 0) n.negate();
      this.turn.setFromUnitVectors(n, UP).multiply(mesh.quaternion);
      mesh.quaternion.slerp(this.turn, 1 - Math.exp(-14 * dt));
      velocity.multiplyScalar(Math.exp(-12 * dt));
      mesh.position.x += velocity.x * dt;
      mesh.position.z += velocity.z * dt;
      mesh.position.y = this.floor + support(p, this.turn, this.scratch) + .001;
    }
  }
}

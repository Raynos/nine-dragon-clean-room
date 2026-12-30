import { BufferGeometry, DynamicDrawUsage, Float32BufferAttribute, Mesh, MeshStandardNodeMaterial, Vector3 } from 'three/webgpu';
import type { Hero } from '../../hero/hero';

// The carry loop is sewn into the two shoulder straps at the nape.
// Under the weight of the wearer the webbing goes taut and the rolled
// leather sleeve lifts away from the top edge of the plate.
const material = new MeshStandardNodeMaterial({ vertexColors: true, roughness: .71 });
const handles = new WeakMap<Hero, Collar>();

export class Collar {
  readonly centre = new Vector3();
  private readonly position: Float32BufferAttribute;
  private readonly geo = new BufferGeometry();
  private readonly rest: Float32Array;
  private readonly toward: Float32Array;
  private load = -1;

  constructor(body: Hero) {
    const rest: number[] = [], toward: number[] = [], colours: number[] = [], index: number[] = [];
    const ring = (n: number, join: boolean, point: (c: number, s: number, i: number) => void) => {
      const base = rest.length / 3;
      for (let i = 0; i < n; i++) {
        const a = i * 2 * Math.PI / n;
        point(Math.cos(a), Math.sin(a), i);
        if (join) {
          const a = base + i, b = base + (i + 1) % n;
          index.push(a - n, b - n, a, b - n, b, a);
        }
      }
    };
    for (const sign of [-1, 1]) {
      // The doubled edges keep their weave in silhouette when the
      // middle of the strap turns flat against the plate.
      for (let j = 0; j <= 12; j++) {
        const t = Math.max(0, (j - 4) / 8), x = sign * (.084 - .031 * t) + .004 * t;
        const y = .109 + Math.min(j, 4) * .009;
        ring(8, j > 0, (c, s, i) => {
          rest.push(x + .013 * c, y + .04 * t, -.161 - .031 * t - .003 * s);
          toward.push(0, -.024 * t - .003 * s * t, -.046 * t + .003 * s * t);
          const stitch = (i === 1 || i === 3) && j % 2 === 0 || j === 3;
          const k = stitch ? .19 : .046 + .016 * s;
          colours.push(k, k * .78, k * .48);
        });
      }
    }
    // Raised bindings and worn edges at either end of a leather sleeve.
    const profile = [[-.062, .001], [-.061, .009], [-.058, .010], [-.056, .010],
      [-.055, .0086], [-.047, .0086], [-.046, .0092], [-.045, .0086],
      [.045, .0086], [.046, .0092], [.047, .0086], [.055, .0086],
      [.056, .010], [.058, .010], [.061, .009], [.062, .001]];
    profile.forEach(([x, radius], j) => {
      ring(12, j > 0, (c, s, i) => {
        rest.push(x + .004, .185 + radius * c, -.192 + radius * s);
        toward.push(0, -.024, -.046);
        const k = (radius === .0092 || i === 5 && j > 5 && j < 11) ? .24 : .087 + .014 * Math.sin(i * 2 + j);
        colours.push(k, k * .57, k * .29);
      });
    });
    this.rest = new Float32Array(rest);
    this.toward = new Float32Array(toward);
    this.position = new Float32BufferAttribute(rest, 3).setUsage(DynamicDrawUsage);
    this.geo.setAttribute('position', this.position);
    this.geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
    this.geo.setIndex(index);
    this.pull(0);
    const mesh = new Mesh(this.geo, material);
    mesh.name = 'collar'; mesh.castShadow = mesh.receiveShadow = true;
    body.bones[body.rig.id.chest].add(mesh);
  }

  pull(load: number): void {
    if (load === this.load) return;
    this.load = load;
    this.centre.set(.004, .185 - .024 * load, -.192 - .046 * load);
    const { array } = this.position;
    for (let i = 0; i < array.length; i++) array[i] = this.rest[i] + this.toward[i] * load;
    // Each free end is folded double at rest. Straighten the crease
    // without stretching the strap as the load changes hands.
    const rise = .04 - .024 * load, depth = .031 + .046 * load;
    const length = Math.hypot(rise, depth);
    const fold = .5 * Math.sqrt(Math.max(0, .016 ** 2 + .077 ** 2 - length ** 2)) / length;
    for (let n = 0; n < 2; n++) for (let j = 5; j < 12; j++) {
      const k = fold * (1 - Math.abs(j - 8) / 4);
      for (let i = 0; i < 8; i++) {
        const v = ((13 * n + j) * 8 + i) * 3;
        array[v + 1] += depth * k;
        array[v + 2] += rise * k;
      }
    }
    this.position.needsUpdate = true;
    this.geo.computeVertexNormals();
    this.geo.computeBoundingSphere();
  }
}

export function collar(body: Hero): Collar {
  let part = handles.get(body);
  if (!part) { part = new Collar(body); handles.set(body, part); }
  return part;
}

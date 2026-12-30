// A hook in flight, then the first transverse oscillation as the line takes
// the courier's weight. Both ends follow the same frame as the hand and car.
import * as THREE from 'three/webgpu';
import type { Vec } from '../core/hook';
import { M } from '../metrics';

const SIDES = 8, STEPS = 32, COUNT = (STEPS + 1) * SIDES;
const directions = Array.from({ length: SIDES }, (_, i) => [Math.cos(i * 2 * Math.PI / SIDES), Math.sin(i * 2 * Math.PI / SIDES)]);
const ferrule = [0.014, 0.029, 0.029, 0.003];

export class HookCable {
  private readonly points = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  private readonly normals = new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3);
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardNodeMaterial>;
  private readonly direction = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly down = new THREE.Vector3();
  private readonly center = new THREE.Vector3();
  private readonly radial = new THREE.Vector3();

  constructor() {
    const geometry = new THREE.BufferGeometry(), indices: number[] = [], colors: number[] = [];
    for (let i = 0; i <= STEPS; i++) for (let j = 0; j < SIDES; j++) {
      // Copper tracer in wire rope and a bright crimp at the end, all in one draw.
      if (i > STEPS - 4) colors.push(.72, .49, .26);
      else if ((j + i) % 4 === 0) colors.push(.52, .19, .062);
      else colors.push(.21, .235, .25);
      if (i === STEPS) continue;
      const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES;
      indices.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
    geometry.setIndex(indices);
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('position', this.points);
    geometry.setAttribute('normal', this.normals);
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: .39, metalness: .42 }));
    this.mesh.castShadow = true;
    this.mesh.visible = false;
  }

  update(hand: Vec, zip: { a: Vec; t: number } | null): void {
    const { mesh, side, down, direction, center, radial } = this;
    mesh.visible = false;
    if (!zip) return;
    const { a, t } = zip, out = Math.min(t / M.grappleWindup, 1);
    direction.set(a.x - hand.x, a.y - hand.y, a.z - hand.z);
    const length = direction.length() * out;
    if (length < .055) return;
    mesh.visible = true;
    mesh.position.set(hand.x, hand.y, hand.z);
    mesh.scale.setScalar(1); // the warm-up pass draws it in miniature
    direction.normalize();
    // Project gravity into the plane across the wire. A vertical throw has no sag.
    side.set(-direction.z, 0, direction.x);
    const horizontal = side.length();
    if (horizontal < .0001) side.set(1, 0, 0);
    else side.divideScalar(horizontal);
    down.crossVectors(direction, side).normalize();
    const loaded = Math.max(0, t - M.grappleWindup);
    const flight = 4.905 * out * (1 - out) * M.grappleWindup ** 2;
    const sag = Math.min(.24, length * .014) * horizontal;
    const ring = sag * Math.exp(-11 * loaded);
    const drop = ring * Math.cos(42 * loaded) + .04 * sag;
    const whip = ring * .55 * Math.sin(42 * loaded);
    for (let i = 0; i <= STEPS; i++) {
      // Keep the crimp the same size as the line runs in.
      const end = i - STEPS + 3;
      const u = end < 0 ? i / STEPS : 1 - Math.min(.11, .12 / length) * (3 - end) / 3;
      const bend = 4 * u * (1 - u);
      center.copy(direction).multiplyScalar(length * u).addScaledVector(down, bend * drop).addScaledVector(side, bend * whip);
      center.y += flight * u;
      const radius = end < 0 ? .013 : ferrule[end];
      for (let j = 0; j < SIDES; j++) {
        const [x, y] = directions[j];
        radial.copy(side).multiplyScalar(x).addScaledVector(down, y);
        this.points.setXYZ(i * SIDES + j, center.x + radius * radial.x, center.y + radius * radial.y, center.z + radius * radial.z);
        this.normals.setXYZ(i * SIDES + j, radial.x, radial.y, radial.z);
      }
    }
    this.points.needsUpdate = this.normals.needsUpdate = true;
    mesh.geometry.computeBoundingSphere();
  }
}

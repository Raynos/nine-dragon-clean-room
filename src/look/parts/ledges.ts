// Wall hardware between the detailed street and the painted skyline.
// One draw in the city's lighting. Each placement is from the same
// worker and occupancy record as the balcony that takes over at street level.
import * as THREE from 'three/webgpu';
import { time } from 'three/tsl';
import { cellMid, type CellId } from '../../core/space';
import { PART, STRIDE } from '../../fronts/eaves';
import {
  abs, attribute, cameraPosition, cameraViewMatrix, float, fract, max, mix,
  normalGeometry, positionGeometry, sin, smoothstep, step, uv, vec3,
} from '../tsl';

const small = .635;
function metal(limit: number) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: .69, metalness: .13 });
  m.name = 'Weathered balcony edges';
  const at = attribute('iWall', 'vec4'), size = attribute('iSize', 'vec4'), dye = attribute('iWash', 'vec4');
  const is = (kind: number) => step(abs(dye.w.sub(kind)), .25);
  const hood = is(PART.hood);
  const where = positionGeometry.z.add(.5);
  const distance = cameraPosition.sub(at.xyz).length();
  const reach = mix(limit, limit * small, step(PART.pipe, dye.w));
  const depth = size.z.mul(smoothstep(reach, reach.mul(.74), distance));
  const fade = smoothstep(reach, reach.mul(.89), distance);
  // Parapets stand on the outer edge of the projecting slab.
  const cloth = is(PART.linen), loose = cloth.mul(float(.5).sub(positionGeometry.y));
  const breeze = sin(time.mul(2.43).add(at.x.mul(1.4)).add(at.z.mul(1.63)).add(at.y)).mul(loose);
  const thin = max(max(is(PART.parapet), is(PART.rail)), is(PART.post));
  const outside = mix(where, where.mul(.105).add(.895), thin);
  const linen = where.mul(.046).add(.954).add(breeze.mul(.091));
  const z = mix(outside, linen, max(cloth, is(PART.rod))).mul(depth);
  const x = positionGeometry.x.mul(size.x).add(breeze.mul(.041)).mul(fade);
  const y = positionGeometry.y.mul(size.y).sub(hood.mul(where.sub(.5)).mul(.125)).mul(fade);
  m.positionNode = at.xyz.add(vec3(x.mul(size.w).add(z.mul(at.w)), y, z.mul(size.w).sub(x.mul(at.w))));
  const n = normalGeometry, up = n.y;
  const outer = n.z.add(hood.mul(up).mul(.24));
  const normal = vec3(n.x.mul(size.w).add(outer.mul(at.w)), up, outer.mul(size.w).sub(n.x.mul(at.w)));
  m.normalNode = cameraViewMatrix.transformDirection(normal).toVarying();
  const ambient = up.mul(.285).add(.73).mul(where.mul(.46).add(.54)).mul(positionGeometry.y.mul(.17).add(.915));
  const light = dye.rgb.mul(ambient).mul(loose.mul(-.18).add(1)).toVarying();
  // The compressor's slatted grille and socket, with the light edge of the casing.
  const face = is(PART.cooler).mul(n.z).toVarying();
  const p = uv().sub(.5), fan = p.x.add(.09).mul(1.55).pow2().add(p.y.pow2());
  const ribs = step(.37, fract(p.y.mul(8)));
  const screen = smoothstep(.18, .115, fan).mul(ribs.mul(.32).add(.52));
  const socket = smoothstep(.29, .34, p.x).mul(smoothstep(.42, .32, abs(p.y))).mul(.38);
  const paint = max(is(PART.parapet), is(PART.end)).toVarying();
  const rims = smoothstep(.32, .5, abs(p.x)).mul(.17).add(smoothstep(.29, .5, p.y.negate()).mul(.2));
  const streak = sin(p.x.mul(49).add(dye.r.toVarying().mul(34))).mul(.028);
  m.colorNode = light.mul(float(1).sub(max(screen, socket).mul(face)).sub(rims.add(streak).mul(paint)));
  return m;
}

interface Block {
  id: CellId; x: number; y: number; z: number; near: boolean;
  rank: number; items?: Float32Array;
}

export class Ledges {
  private readonly cells = new Map<CellId, Block>();
  private readonly nearby: Block[] = [];
  private readonly from = new THREE.Vector3(Infinity, 0, 0);
  private readonly last = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly lastRight = new THREE.Vector3();
  private readonly up = new THREE.Vector3();
  private halfWidth = 0;
  private halfHeight = 0;
  private readonly data: THREE.InstancedInterleavedBuffer;
  private dirty = true;
  private request?: Block;
  private readonly limit: number;
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.MeshStandardNodeMaterial>;

  constructor(private readonly camera: THREE.PerspectiveCamera, phone: boolean, private readonly ask: (id: CellId) => void) {
    this.limit = phone ? 145 : 201;
    const g = new THREE.InstancedBufferGeometry(), cube = new THREE.BoxGeometry(1, 1, 1);
    // Never the back of a box. The wall it is fastened to is already there.
    g.setIndex(Array.from(cube.index!.array).filter(i => cube.attributes.normal.getZ(i) > -.5));
    for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, cube.attributes[k]);
    const batch = this.data = new THREE.InstancedInterleavedBuffer(new Float32Array((phone ? 3100 : 8750) * STRIDE), STRIDE, 1);
    batch.setUsage(THREE.DynamicDrawUsage);
    for (const [i, name] of ['iWall', 'iSize', 'iWash'].entries())
      g.setAttribute(name, new THREE.InterleavedBufferAttribute(batch, 4, i * 4));
    g.instanceCount = 0;
    this.mesh = new THREE.Mesh(g, metal(this.limit));
    this.mesh.name = 'Fronts • distant ledges';
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = false;
    this.mesh.visible = false;
  }

  stands(id: CellId, any: boolean): void {
    if (any) this.cells.set(id, { ...cellMid(id), id, near: false, rank: 0 });
    else this.cells.delete(id);
    this.from.x = Infinity;
  }
  near(id: CellId, yes: boolean): void {
    const c = this.cells.get(id);
    if (c && c.near !== yes) { c.near = yes; this.from.x = Infinity; }
  }
  answer(parts?: Float32Array): void {
    // A home may have gone, or new rooms in this cell opened, while it was being drawn.
    const c = this.request;
    this.request = undefined;
    if (!c || this.cells.get(c.id) !== c) return;
    c.items = parts ?? new Float32Array();
    if (c.items.length) this.dirty = true;
  }

  private select(eye: THREE.Vector3): void {
    this.nearby.length = 0;
    for (const c of this.cells.values()) {
      const x = c.x - eye.x, y = c.y - eye.y, z = c.z - eye.z;
      const d = Math.sqrt(x*x + y*y + z*z);
      if (d > this.limit + 113) c.items = undefined;
      if (c.near || d > this.limit + 79) continue;
      const front = x*this.look.x + y*this.look.y + z*this.look.z;
      if (front < -83) continue;
      if (Math.abs(x*this.right.x + y*this.right.y + z*this.right.z) > this.halfWidth*front + this.across) continue;
      if (Math.abs(x*this.up.x + y*this.up.y + z*this.up.z) > this.halfHeight*front + this.above) continue;
      c.rank = d - front * .52;
      this.nearby.push(c);
    }
    this.nearby.sort((a, b) => a.rank - b.rank);
    this.from.copy(eye); this.last.copy(this.look); this.lastRight.copy(this.right);
    this.dirty = true;
  }
  private across = 0;
  private above = 0;
  draw(eye: THREE.Vector3, canAsk: boolean): void {
    this.camera.getWorldDirection(this.look);
    this.right.setFromMatrixColumn(this.camera.matrixWorld, 0);
    this.up.setFromMatrixColumn(this.camera.matrixWorld, 1);
    // Pad each plane for a small camera turn plus the distance walked before we repack.
    const fov = Math.tan(this.camera.fov * Math.PI / 360) / this.camera.zoom;
    const w = Math.ceil(fov * this.camera.aspect * 32) / 32, h = Math.ceil(fov * 32) / 32;
    if (eye.distanceToSquared(this.from) > 6.25 || this.look.dot(this.last) < .9986 ||
        this.right.dot(this.lastRight) < .9986 || w !== this.halfWidth || h !== this.halfHeight) {
      this.halfWidth = w; this.halfHeight = h;
      this.across = 83 * Math.sqrt(1 + w*w); this.above = 83 * Math.sqrt(1 + h*h);
      this.select(eye);
    }
    if (!this.request && canAsk) {
      this.request = this.nearby.find(c => !c.items);
      if (this.request) this.ask(this.request.id);
    }
    if (!this.dirty) return;
    this.dirty = false;
    const a = this.data.array, max2 = this.limit * this.limit;
    const fine2 = small * small * max2;
    const r = this.right, u = this.up, f = this.look;
    const side = w + .067 * (1 + w*w), top = h + .067 * (1 + h*h);
    const marginX = 5 * Math.sqrt(1 + side*side), marginY = 5 * Math.sqrt(1 + top*top);
    let k = 0;
    across: for (const c of this.nearby) {
      const p = c.items;
      if (!p) continue;
      for (let i = 0; i < p.length; i += STRIDE) {
        const x = p[i]! - eye.x, y = p[i+1]! - eye.y, z = p[i+2]! - eye.z;
        if (p[i+3]! * x + p[i+7]! * z > 5) continue;
        const d2 = x*x + y*y + z*z;
        if (d2 > max2 || (d2 > fine2 && p[i+11]! >= PART.pipe)) continue;
        const front = x*f.x + y*f.y + z*f.z;
        if (front < -5 || Math.abs(x*r.x + y*r.y + z*r.z) > front * side + marginX ||
            Math.abs(x*u.x + y*u.y + z*u.z) > front * top + marginY) continue;
        for (let j = 0; j < STRIDE; j++) a[k++] = p[i+j]!;
        if (k === a.length) break across;
      }
    }
    const g = this.mesh.geometry;
    g.instanceCount = k / STRIDE;
    this.mesh.visible = k > 0;
    if (k) {
      this.data.clearUpdateRanges();
      this.data.addUpdateRange(0, k);
      this.data.needsUpdate = true;
    }
  }
  end(): void {
    this.cells.clear(); this.nearby.length = 0; this.request = undefined;
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose(); this.mesh.material.dispose();
  }
}

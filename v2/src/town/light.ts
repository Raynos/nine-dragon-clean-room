// How the street's people stand in the day. The look knows where the sun is and which buildings keep it off a place
// (look/day.ts); here that is put on everybody's few materials, and on the one soft shadow each of them has. In shade their
// clothes keep a little of their own colour, or a bright street goes grey there. Set before a material's first frame: it
// is part of its shader.
import * as THREE from 'three/webgpu';
import { attribute, color, dot, float, length, max, min, mix, positionGeometry, positionWorld, smoothstep, vec2, vec3, vertexColor } from 'three/tsl';
import type { Hero } from '../hero/hero';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** what of the look's day is used here */
export interface Sunlight { /** towards the sun */ sunDir: any; /** 1 where it reaches `p`, 0 behind a building */ farAt(p: any, n: any, fine?: boolean): any; received(shadow: any): any }

/** how much of its own colour something keeps where no sun is */
const KEEPS = 0.2;

/** puts a thing of the street's into that light; a material it has seen is left as it is */
export function inLight(o: THREE.Object3D, sun: Sunlight): void {
  o.traverse((x) => {
    const mesh = x as THREE.Mesh, m = mesh.material as any;
    if (!mesh.isMesh || !m?.isNodeMaterial || !m.lights || mesh.name === 'eyeShade') return;
    mesh.receiveShadow = true;
    if (m.receivedShadowNode) return;
    m.receivedShadowNode = (s: any) => sun.received(s);
    const own = (m.colorNode ?? vertexColor()).rgb.mul(KEEPS);
    m.emissiveNode = m.emissiveNode ? m.emissiveNode.add(own) : own;
  });
}

/** somebody's height, and how far over the floor their shadow lies (m): the look's paving is 3 cm thick */
const TALL = 1.55, OVER = 0.05;
function shadowMaterial(sun: Sunlight | null): THREE.MeshBasicNodeMaterial {
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
  const p: any = (positionGeometry as any).xz, radius = length(p);
  const under = smoothstep(0.62, 0.1, radius).mul(sun ? 0.42 : 0.5);
  const sole: any = attribute('aSole', 'float');
  m.colorNode = color(0x0c0f18);
  let silhouette: any = under;
  if (sun) {
    const d: any = sun.sunDir, tip: any = vec2(d.x, d.z).div(d.y).mul(-TALL), k: any = min(max(dot(p, tip).div(dot(tip, tip)), 0.04), 1), off = length(p.sub(tip.mul(k)));
    // (broad at the shoulders, narrow at the head and the feet, and softer the farther from the feet)
    const wide = float(0.13).add(smoothstep(0.1, 0.65, k).mul(0.13)).sub(smoothstep(0.78, 1, k).mul(0.14)), soft = k.mul(0.05).add(0.05);
    const cast = smoothstep(wide.add(soft), wide.sub(soft), off).mul(0.6).mul(sun.farAt(positionWorld, vec3(0, 1, 0), false));
    silhouette = max(under, cast);
  }
  // A positive value is a local contact, with no directional shadow of its
  // own. The one long shadow still starts at the centre of the person.
  m.opacityNode = mix(silhouette, smoothstep(0.6, 0.03, radius).mul(sole), smoothstep(0, 0.001, sole));
  return m;
}

/** Crowd silhouettes, and sharper patches at the feet nearby, in one draw. */
export class Shadows extends THREE.InstancedMesh {
  private readonly alpha: THREE.InstancedBufferAttribute;
  private readonly pose = new THREE.Matrix4();

  constructor(most: number, sun: Sunlight | null) {
    const size = sun ? 3.4 : 1.25;
    super(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2).translate(0, OVER, 0), shadowMaterial(sun), most);
    this.alpha = new THREE.InstancedBufferAttribute(new Float32Array(most), 1);
    this.geometry.setAttribute('aSole', this.alpha);
    this.count = 0; this.frustumCulled = false; this.name = 'shadows';
  }

  begin(): void { this.alpha.array.fill(0); }
  end(n: number): void {
    this.count = n;
    this.instanceMatrix.needsUpdate = true;
    this.alpha.needsUpdate = true;
  }

  /** A small oriented contact, shared with the street animals. */
  patch(n: number, x: number, y: number, z: number, facing: number, width: number, depth: number, opacity: number): number {
    if (n >= this.alpha.count || opacity < .005) return n;
    const c = Math.cos(facing), s = Math.sin(facing);
    this.pose.set(c * width, 0, s * depth, x, 0, 1, 0, y, -s * width, 0, c * depth, z, 0, 0, 0, 1);
    this.alpha.setX(n, opacity);
    this.setMatrixAt(n++, this.pose);
    return n;
  }

  /** A nearby actor's moving soles. The courier casts a real sun shadow,
   * so add just the soft occlusion at the root and skip a second silhouette. */
  feet(n: number, actor: Hero, courier = false): number {
    const { group, rig, bones } = actor;
    if (!actor.grounded || !group.visible) return n;
    const root = group.position, y = root.y - 0.018, scale = group.scale.x;
    const treads = courier && actor.ground ? actor.anim.feet : null;
    if (courier && n < this.alpha.count) {
      this.alpha.setX(n, 0.49);
      this.setMatrixAt(n++, this.pose.makeScale(1.05 * scale, 1, 1.05 * scale).setPosition(root.x, y, root.z));
    }
    for (let k = 0; k < 2 && n < this.alpha.count; k++) {
      const ankle = k ? rig.id.footR : rig.id.footL, toe = k ? rig.id.toeR : rig.id.toeL;
      const a = bones[ankle].matrixWorld.elements, b = bones[toe].matrixWorld.elements;
      const leg = treads && (k ? treads.R : treads.L);
      // Put the patch on its own tread, even as the hips ease to the next one.
      const floor = leg?.planted ? leg.y - rig.restPos[toe].y : root.y;
      const lift = Math.max(0, Math.min(a[13] - rig.restPos[ankle].y * scale, b[13] - rig.restPos[toe].y * scale) - floor);
      if (lift > 0.23 * scale) continue;
      const dx = b[12] - a[12], dz = b[14] - a[14], span = Math.hypot(dx, dz);
      if (span < 0.001) continue;
      const sin = dx / span, cos = dz / span;
      const w = 0.218 * scale + lift * 0.74, d = 0.419 * scale + lift * 0.45;
      const slope = leg?.planted ? Math.tan(leg.slope) : 0;
      const under = leg?.planted ? floor + slope * span * .56 + .004 - OVER : y;
      this.pose.set(cos * w, 0, sin * d, a[12] + dx * 0.44,
        0, 1, -slope * d, under, -sin * w, 0, cos * d, a[14] + dz * 0.44, 0, 0, 0, 1);
      this.alpha.setX(n, 0.89 * (1 - lift / (0.24 * scale)) ** 2);
      this.setMatrixAt(n++, this.pose);
    }
    return n;
  }
}

/** Existing scene entry point. Use begin/end when adding sole contacts. */
export function shadows(most: number, sun: Sunlight | null): Shadows { return new Shadows(most, sun); }

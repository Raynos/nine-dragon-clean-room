// Plain bodies are put together from four simple shapes, and every piece of every body on the screen is in one of four
// instanced meshes. So a crowd costs four draws, and four more for its shadows, however many they are.
import * as THREE from 'three/webgpu';

export type Shape = 'rod' | 'ball' | 'box' | 'cone';
/** of each shape: as many matrices as go in one uniform buffer. About forty bodies */
const MOST: Readonly<Record<Shape, number>> = { rod: 1000, ball: 1000, box: 700, cone: 100 };

function geometry(s: Shape): THREE.BufferGeometry {
  // one metre long along z and one across, so that a scale is a size; the rod a little thinner at its far end
  if (s === 'rod') return new THREE.CylinderGeometry(0.44, 0.5, 1, 10, 1).rotateX(Math.PI / 2);
  if (s === 'ball') return new THREE.IcosahedronGeometry(0.5, 2);
  if (s === 'cone') return new THREE.CylinderGeometry(0.28, 0.5, 1, 14, 1, true); // upright: a skirt, a hat
  return new THREE.BoxGeometry(1, 1, 1);
}

export class Pool {
  readonly group = new THREE.Group();
  private readonly meshes = {} as Record<Shape, THREE.InstancedMesh>;
  private readonly n: Record<Shape, number> = { rod: 0, ball: 0, box: 0, cone: 0 };
  private readonly hue = new THREE.Color();
  private readonly white = new THREE.Color(0xffffff);
  /** 0..1: everything added from now on is so much whiter: somebody was just struck */
  flash = 0;
  constructor(flat?: THREE.Material) {
    for (const s of ['rod', 'ball', 'box', 'cone'] as const) {
      const m = flat ?? new THREE.MeshStandardNodeMaterial({ roughness: 0.78, metalness: 0.04, side: s === 'cone' ? THREE.DoubleSide : THREE.FrontSide });
      const mesh = new THREE.InstancedMesh(geometry(s), m, MOST[s]);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.setColorAt(0, this.hue.set(0xffffff));
      mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = mesh.receiveShadow = !flat; mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'plain ' + s;
      this.meshes[s] = mesh; this.group.add(mesh);
    }
  }
  begin(): void { this.n.rod = this.n.ball = this.n.box = this.n.cone = 0; }
  add(s: Shape, m: THREE.Matrix4, hue: number): void {
    const i = this.n[s];
    if (i >= MOST[s]) return;
    this.n[s] = i + 1;
    this.meshes[s].setMatrixAt(i, m);
    this.hue.set(hue);
    if (this.flash > 0) this.hue.lerp(this.white, this.flash);
    this.meshes[s].setColorAt(i, this.hue);
  }
  get pieces(): number { return this.n.rod + this.n.ball + this.n.box + this.n.cone; }
  end(): void {
    for (const s of ['rod', 'ball', 'box', 'cone'] as const) {
      const m = this.meshes[s];
      m.count = this.n[s]; m.visible = m.count > 0;
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  }
}

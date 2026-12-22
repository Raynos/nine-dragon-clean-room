// The yard: plain test ground for fighting, before there is a city to fight in. A stone floor with a metre grid, a low sun
// behind and to one side so that a blade is seen against the dark, and nothing else that is anybody's look.
import * as THREE from 'three/webgpu';
import { abs, color, float, fract, fwidth, mix, mx_noise_float, positionWorld, smoothstep, vec2 } from 'three/tsl';

/** boxes of plain stone, middle and half sizes (m) */
export interface Slab { x: number; y: number; z: number; hx: number; hy: number; hz: number; of?: string }

function stone(hex: number, grid: boolean): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.62, metalness: 0 }), p = positionWorld;
  const grain = mx_noise_float(p.mul(0.7)).mul(0.5).add(mx_noise_float(p.mul(9)).mul(0.18)).add(0.5);
  let c = color(hex).mul(mix(float(0.72), float(1.12), grain));
  if (grid) {
    // slabs two metres across, a thin joint between them
    const at = p.xz.mul(0.5), off = abs(fract(at.sub(0.5)).sub(0.5)), w = fwidth(at);
    const joint = smoothstep(vec2(0.004).add(w.mul(1.5)), vec2(0.004), off);
    c = c.mul(float(1).sub(joint.x.max(joint.y).mul(0.5)));
    m.roughnessNode = mix(float(0.6), float(0.85), grain);
  }
  m.colorNode = c;
  return m;
}

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 400);
  readonly sun = new THREE.DirectionalLight(0xffd9b0, 3.4);
  readonly renderer: THREE.WebGPURenderer;
  private constructor(readonly canvas: HTMLCanvasElement, gl: boolean, shadow: number) {
    this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: gl });
    const { renderer: r, scene: s, sun } = this;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
    const dusk = new THREE.Color(0x232b38);
    s.background = dusk; s.fog = new THREE.Fog(dusk, 22, 75);
    s.add(new THREE.HemisphereLight(0x9db8dc, 0x4a4038, 1.5));
    const rim = new THREE.DirectionalLight(0x7fb0ff, 1.3); rim.position.set(-9, 6, -12); s.add(rim);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(shadow); sun.shadow.normalBias = 0.006; sun.shadow.bias = -0.0002; // (more, and the shadow comes away from the sole it belongs to)
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    s.add(sun, sun.target);
    this.follow({ x: 0, y: 0, z: 0 });
  }
  static async make(canvas: HTMLCanvasElement, o: { gl?: boolean; shadow?: number } = {}): Promise<Stage> {
    const stage = new Stage(canvas, !!o.gl, o.shadow ?? 2048);
    await stage.renderer.init();
    return stage;
  }
  /** the ground, and whatever stands on it */
  build(slabs: readonly Slab[]): void {
    const floor = stone(0x6b6a68, true), wall = stone(0x77716a, false);
    for (const b of slabs) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.hx * 2, b.hy * 2, b.hz * 2), b.hx > 8 && b.hz > 8 ? floor : wall);
      mesh.position.set(b.x, b.y, b.z); mesh.receiveShadow = true; mesh.castShadow = mesh.material === wall;
      mesh.name = b.of ?? ''; this.scene.add(mesh);
    }
  }
  /** the light goes with whoever is looked at */
  follow(p: { x: number; y: number; z: number }): void {
    this.sun.target.position.set(p.x, p.y, p.z); this.sun.position.set(p.x + 9, p.y + 14, p.z + 7);
  }
  size(w: number, h: number, ratio: number): void {
    this.renderer.setPixelRatio(ratio); this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  draw(): void { this.renderer.render(this.scene, this.camera); }
}

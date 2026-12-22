// The plain stage of this folder's test pages: grey boxes, a sun, a floor with metres on it, and the loop. Nobody's look.
import * as THREE from 'three/webgpu';
import type { BoxCol } from '../core/physics';

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 400);
  readonly renderer: THREE.WebGPURenderer;
  readonly sun = new THREE.DirectionalLight(0xffe6c4, 3.1);
  constructor(readonly canvas: HTMLCanvasElement, sky = 0xaeb8bd, far = 160) {
    const r = (this.renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: new URLSearchParams(location.search).get('gl') === '1' })), air = new THREE.Color(sky), { sun, scene } = this;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    scene.background = air; scene.fog = new THREE.Fog(air, far * 0.3, far);
    sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0005;
    Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 90 });
    scene.add(new THREE.HemisphereLight(0xdfeaf2, 0x6b645c, 1.7), sun, sun.target);
    const fit = (): void => { r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight, false); this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix(); };
    addEventListener('resize', fit); fit();
  }
  boxes(list: readonly BoxCol[], hue: number): void {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshStandardNodeMaterial({ color: hue, roughness: 0.9 }), list.length), m = new THREE.Matrix4();
    list.forEach((b, i) => mesh.setMatrixAt(i, m.makeScale(b.hx, b.hy, b.hz).setPosition(b.x, b.y, b.z)));
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; this.scene.add(mesh);
  }
  grid(size: number, y: number): void { const g = new THREE.GridHelper(size, size / 2, 0x6d6c67, 0x7f7e78); g.position.y = y + 0.01; this.scene.add(g); }
  shine(p: { x: number; y: number; z: number }): void { this.sun.target.position.set(p.x, p.y, p.z); this.sun.position.set(p.x - 14, p.y + 34, p.z + 16); }
  async run(frame: (dt: number) => void): Promise<void> {
    await this.renderer.init();
    let last = 0;
    this.renderer.setAnimationLoop((now: number) => { const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now; frame(dt); this.renderer.render(this.scene, this.camera); });
  }
}

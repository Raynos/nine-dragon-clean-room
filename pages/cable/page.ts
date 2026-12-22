// The cable car to look at from every side: ?at=fight, back, side, near, end, under, inside, over or pylon. Drag to turn round it.
import * as THREE from 'three/webgpu';
import { CableGorge } from '../../src/rides/cable-gorge';
import { CableLook } from '../../src/rides/cable-look';
import { airUniforms, skyDome } from '../../src/rides/scenery';

const VIEWS: Record<string, [number[], number[], number]> = {
  below: [[-3.2, 5.6, -2], [-16, -18, 12], 62], zhen: [[2.2, 5, -6.6], [-2.6, 2.4, 1], 58], side2: [[-1.2, 5.2, 1.6], [-14, -13, 13], 60], stern: [[-3.4, 2.4, -13], [0, 0.8, -6], 50], ten: [[5.6, 7.4, -9.5], [-1.4, 2.4, 0.5], 55], fight: [[-0.9, 5.3, 5.6], [0.4, 3.1, -3], 58], back: [[0, 4.7, -6.4], [0, 3.6, 4], 56], side: [[13, 4.6, 6], [0, 1.6, -0.5], 46], near: [[1.3, 3.7, 2.2], [0.5, 2.9, 0.2], 50], end: [[2.6, 6.3, 3], [0, 5.2, -7], 55],
  under: [[9, -3, 10], [0, 1.5, 0], 50], inside: [[0.6, 1.62, 6.4], [-0.2, 1.4, -3], 66], hero: [[2.6, 9.2, -9], [-0.8, 2.4, -1], 60], over: [[0, 60, 0.1], [0, 0, 0], 40], pylon: [[-6, 8, 24], [6, 6, -26], 60], market: [[-2, 9, -9], [-4, -6, 26], 62], down: [[-3.4, 5.4, 4], [-30, -60, -40], 66], edge: [[4.6, 4.4, 2.4], [2.2, 1.6, -1.5], 50],
};
const q = new URLSearchParams(location.search), canvas = document.getElementById('gl') as HTMLCanvasElement;
async function boot(): Promise<void> {
  // where no graphics chip draws, or a machine only looks whether the page opens: one small plain picture, and another only when something changes
  const { gpu } = navigator as { gpu?: { requestAdapter(): Promise<{ info?: { isFallbackAdapter?: boolean }; isFallbackAdapter?: boolean } | null> } }, chip = gpu ? await gpu.requestAdapter().catch(() => null) : null, plain = q.get('full') !== '1' && (navigator.webdriver || !chip || !!chip.isFallbackAdapter || !!chip.info?.isFallbackAdapter);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: !plain }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1500), look = new CableLook(), u = airUniforms(); let gone = Number(q.get('gone') ?? 26), end: number | null = q.has('into') ? gone + 380 - Number(q.get('into')) : null;
  renderer.shadowMap.enabled = !plain; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  u.high.value.setHex(0x1d2b4c); u.low.value.setHex(0x6a6482); u.sky.value.setHex(0x7686b0); u.ground.value.setHex(0x20222c); u.sun.value.setHex(0xff7a3a).multiplyScalar(0.5); u.line.value = 900; u.lit.value = 1; u.hemi.value = 0.9;
  scene.add(skyDome(u));
  const gorge = new CableGorge(look); scene.add(gorge.group);
  const hemi = new THREE.HemisphereLight(0x9aa8d4, 0x3a3038, 2.4), sun = new THREE.DirectionalLight(0xff9a62, 1.1); sun.position.set(-60, 26, -50); sun.castShadow = !plain; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 160 }); scene.add(hemi, sun);
  const car = look.car({ hatch: q.get('hatch') === '1', bracket: 'own' }), other = look.car({ seed: 2, number: 5, bracket: 'far' }); other.position.set(17.2, 0, -9); other.rotation.y = Math.PI; car.add(...look.lamps()); scene.add(car, other);
  const at = new THREE.Vector3(), to = new THREE.Vector3(); let yaw = 0;
  const into = (e: number | null): void => { end = e === null ? null : gone + 380 - e; frame(0); };
  const show = (name: string): void => { car.lights.visible = name === 'inside'; const [a, b, fov] = VIEWS[name] ?? VIEWS.fight; at.fromArray(a); to.fromArray(b); camera.fov = fov; yaw = 0; frame(0); };
  const frame = (dt: number): void => { gone += dt * 4; gorge.update(dt, { gone, end }); const w = innerWidth, h = innerHeight; if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || camera.aspect !== w / h) { renderer.setPixelRatio(plain ? 0.5 : Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; } camera.position.copy(at).sub(to).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(to); camera.lookAt(to); camera.updateProjectionMatrix(); renderer.render(scene, camera); };
  canvas.addEventListener('pointermove', (e) => { if (!e.buttons) return; yaw -= e.movementX * 0.006; if (plain) frame(0); });
  await renderer.init(); show(q.get('at') ?? 'fight'); if (!plain) { await renderer.compileAsync(scene, camera); show(q.get('at') ?? 'fight'); }
  const tris = (o: THREE.Object3D): number => { let n = 0; o.traverse((m) => { const g = (m as THREE.Mesh).geometry; if (g?.index) n += g.index.count / 3; }); return n; };
  Object.assign(window, { cable: { look, show, into, frame, scene, camera, renderer, car, gorge, tris: { car: tris(car) }, views: Object.keys(VIEWS) } }); document.getElementById('wait')?.remove(); document.body.dataset.ready = '1';
  if (plain) addEventListener('resize', () => { frame(0); }); else if (q.get('still') !== '1') await renderer.setAnimationLoop(() => frame(1 / 60));
}
boot().catch((e: unknown) => { document.body.dataset.ready = 'no'; const p = document.getElementById('wait'); if (p) p.textContent = String(e instanceof Error ? e.stack : e); });

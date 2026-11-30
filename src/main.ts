import * as THREE from 'three';
import { Pipeline } from './render/pipeline';
import { shared } from './render/shared';
import { loadSignFonts, buildSignAtlas } from './world/signs';
import { City } from './world/city';
import { SPAWN, START_LEVEL } from './core/constants';

const canvas = document.getElementById('gl') as HTMLCanvasElement;
const pipe = new Pipeline(canvas);

function resize() {
  pipe.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
}
window.addEventListener('resize', resize);
resize();

async function boot() {
  await loadSignFonts();
  const atlas = buildSignAtlas();
  const city = new City(pipe.scene, atlas);
  city.setActive(START_LEVEL, true);
  const t0 = performance.now();
  const b = await city.ensure(START_LEVEL, () => new Promise((r) => setTimeout(r, 0)));
  console.log('level built in', Math.round(performance.now() - t0), 'ms', 'colliders', b.colliders.length, 'anchors', b.anchors.length);

  const cam = pipe.camera;
  let yaw = 0, pitch = -0.02;
  const pos = new THREE.Vector3(SPAWN.x, SPAWN.y + 1.7, SPAWN.z + 10);
  const keys = new Set<string>();
  window.addEventListener('keydown', (e) => keys.add(e.code));
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  let drag = false;
  canvas.addEventListener('pointerdown', () => (drag = true));
  window.addEventListener('pointerup', () => (drag = false));
  window.addEventListener('pointermove', (e) => {
    if (!drag) return;
    yaw -= e.movementX * 0.004;
    pitch = Math.max(-1.5, Math.min(1.5, pitch - e.movementY * 0.004));
  });
  const dbg = {
    pipe, city, shared, THREE,
    view(x: number, y: number, z: number, yw = 0, pt = 0, fov = 60) {
      pos.set(x, y, z); yaw = yw; pitch = pt; cam.fov = fov; cam.updateProjectionMatrix();
    },
    frames: 0, fps: 0, ms: 0,
  };
  (window as any).__dbg = dbg;

  let last = performance.now();
  let acc = 0, accN = 0;
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    acc += now - last; accN++;
    if (accN >= 30) { dbg.ms = acc / accN; dbg.fps = 1000 / dbg.ms; acc = 0; accN = 0; }
    last = now;
    shared.uTime.value += dt;
    const sp = (keys.has('ShiftLeft') ? 40 : 10) * dt;
    const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    if (keys.has('KeyW')) pos.addScaledVector(f, sp);
    if (keys.has('KeyS')) pos.addScaledVector(f, -sp);
    if (keys.has('KeyD')) pos.addScaledVector(r, sp);
    if (keys.has('KeyA')) pos.addScaledVector(r, -sp);
    if (keys.has('KeyE')) pos.y += sp;
    if (keys.has('KeyQ')) pos.y -= sp;
    cam.position.copy(pos);
    cam.rotation.set(pitch, yaw, 0, 'YXZ');
    city.update(dt);
    pipe.render();
    dbg.frames++;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
boot().catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;inset:0;color:#f88;padding:20px;white-space:pre-wrap;z-index:99">${String(e?.stack ?? e)}</pre>`);
});

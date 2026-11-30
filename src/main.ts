import * as THREE from 'three';
import { shared } from './render/shared';
import { loadSignFonts, buildSignAtlas } from './world/signs';
import { City } from './world/city';
import { Game } from './core/game';

const canvas = document.getElementById('gl') as HTMLCanvasElement;
const game = new Game(canvas);
const pipe = game.pipe;

function resize() {
  pipe.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();

async function boot() {
  await loadSignFonts();
  const atlas = buildSignAtlas();
  const city = new City(pipe.scene, atlas);
  await game.init(city);

  // debug handle: lets automated play-tests drive the game
  const dbg = {
    game, pipe, city, shared, THREE,
    frames: 0, fps: 0, ms: 0,
    /** free camera override for screenshots */
    free: null as null | { x: number; y: number; z: number; yaw: number; pitch: number; fov: number },
    view(x: number, y: number, z: number, yaw = 0, pitch = 0, fov = 60) { dbg.free = { x, y, z, yaw, pitch, fov }; },
    unview() { dbg.free = null; },
  };
  (window as any).__dbg = dbg;

  let last = performance.now();
  let acc = 0, accN = 0;
  function frame(now: number) {
    const raw = now - last;
    last = now;
    const dt = Math.min(0.05, raw / 1000);
    acc += raw; accN++;
    if (accN >= 30) { dbg.ms = acc / accN; dbg.fps = 1000 / dbg.ms; acc = 0; accN = 0; }
    pipe.adapt(raw);
    if (dbg.free) {
      // world keeps running; only the camera is overridden
      const f = dbg.free;
      const orig = pipe.render.bind(pipe);
      (pipe as any).render = () => {};
      game.update(dt);
      (pipe as any).render = orig;
      const cam = pipe.camera;
      cam.position.set(f.x, f.y, f.z);
      cam.rotation.set(f.pitch, f.yaw, 0, 'YXZ');
      cam.fov = f.fov; cam.aspect = window.innerWidth / window.innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      shared.uCamPos.value.copy(cam.position);
      pipe.render();
    } else game.update(dt);
    dbg.frames++;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
boot().catch((e) => {
  console.error(e);
  document.body.insertAdjacentHTML('beforeend', `<pre style="position:fixed;inset:0;color:#f88;padding:20px;white-space:pre-wrap;z-index:99">${String(e?.stack ?? e)}</pre>`);
});

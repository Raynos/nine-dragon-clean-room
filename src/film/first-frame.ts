// Is everybody there on the first frame of a shot (pages/film/first-frame/)? A body stands far to the left, unseen; it is put
// before the lens and drawn once, and the picture is read back. A body whose bones come one frame late is not in it.
// Three ways to draw: `live`, once in each of the browser's own frames, as a game does; `stepped`, several in one, as a film is
// made (render/step.ts); and `careless`, stepped without saying so, which must fail or this page sees nothing.
import * as THREE from 'three/webgpu';
import { COURIER_OUTFIT } from '../hero/garments';
import { create } from '../hero/hero';
import type { HeroState } from '../hero/state';
import { nextPicture } from '../render/step';
import { Person } from './people';

const SIZE = 96, canvas = document.getElementById('gl') as HTMLCanvasElement;
interface Body { name: string; group: THREE.Object3D; put(x: number): void }

async function boot(): Promise<Record<string, Record<string, string>>> {
  const renderer = new THREE.WebGPURenderer({ canvas, forceWebGL: new URLSearchParams(location.search).get('gl') === '1' });
  await renderer.init(); renderer.setPixelRatio(1); renderer.setSize(SIZE, SIZE, false);
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50); camera.position.set(0, 1, 4); camera.lookAt(0, 1, 0);
  const still = { x: 0, y: 0, z: 0 }, hero = create({}, 1, 'hero', { outfit: COURIER_OUTFIT }), grey = new Person('zhen');
  const st: HeroState = { pos: { ...still }, facing: 0, vel: { ...still }, grounded: true, mode: 'move' };
  const bodies: Body[] = [
    { name: 'the real body', group: hero.group, put: (x) => { st.pos.x = x; hero.update(1 / 60, st); } },
    { name: 'the stand-in', group: grey.mesh, put: (x) => grey.show({ pos: { x, y: 0, z: 0 }, facing: 0, vel: still, lookAt: null, gaze: null, action: null, face: {}, line: null }, 1 / 60, still, true) },
  ];
  const paper = document.createElement('canvas'), pen = paper.getContext('2d', { willReadFrequently: true })!; paper.width = paper.height = SIZE;
  /** how much of the picture is not the empty blue */
  const seen = () => { pen.drawImage(canvas, 0, 0, SIZE, SIZE); const d = pen.getImageData(0, 0, SIZE, SIZE).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 24 || d[i + 1] > 24) n++; return n / (SIZE * SIZE); };
  const frame = () => new Promise<void>((next) => requestAnimationFrame(() => next())), out: Record<string, Record<string, string>> = {};
  for (const b of bodies) {
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0, 0, 1); scene.add(new THREE.HemisphereLight(0xffffff, 0xffffff, 4), b.group);
    const draw = (x: number) => { b.put(x); renderer.render(scene, camera); return seen(); };
    out[b.name] = {};
    for (const way of ['live', 'stepped', 'careless']) {
      // (two of each before, so that nothing is new to the renderer)
      for (let i = 0; i < 4; i++) { await frame(); draw(i % 2 ? 0 : -30); }
      await frame(); const away = draw(-30);
      if (way === 'live') await frame(); else if (way === 'stepped') nextPicture(renderer);
      const first = draw(0);
      await frame(); const settled = draw(0);
      out[b.name][way] = `${settled < 0.02 || away > 0.002 ? 'TEST IS WRONG' : first > settled * 0.8 ? 'there' : 'missing'} (away ${away.toFixed(3)}, first ${first.toFixed(3)}, settled ${settled.toFixed(3)})`;
    }
  }
  return out;
}
boot().then((r) => { document.getElementById('says')!.textContent = JSON.stringify(r, null, 2); document.body.dataset.ready = JSON.stringify(r); }, (e: unknown) => { document.body.dataset.ready = 'error ' + String(e instanceof Error ? e.stack : e); });

// The Courier's viewer: turntable, every animation by button, fixed cameras,
// and a capture mode that shoots the round's stills, strips and clips.
//   ?tier=hero|heroPhone|npc|npcPhone   ?gl=1 (WebGL2 backend)   ?studio=1   ?cap=<job>&tag=<round>
import * as THREE from 'three/webgpu';
import { pass, renderOutput } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildStage } from './stage';
import { create } from '../src/hero/hero';
import { COURIER, type Tier } from '../src/hero/params';

const q = new URLSearchParams(location.search);
const tier = (q.get('tier') ?? 'hero') as Tier;
const hud = document.getElementById('hud')!, ui = document.getElementById('ui')!;
const canvas = document.getElementById('view') as HTMLCanvasElement;

const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
await renderer.init();

const stage = buildStage();
const scene = stage.scene;
const camera = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, 0.1, 200);
camera.position.set(2.6, 1.5, 3.4);
const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1, 0);
controls.enableDamping = true;

// reflections of the neon on everything wet
{
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(scene, 0.02, 0.1, 100).texture;
  scene.environmentIntensity = 1;
}

const pipeline = new THREE.RenderPipeline(renderer);
pipeline.outputColorTransform = false;
const scenePass = pass(scene, camera, { samples: 4 });
const hdr = scenePass.getTextureNode('output');
pipeline.outputNode = renderOutput(hdr.add(bloom(hdr, 0.35, 0.5, 1.2)), THREE.ACESFilmicToneMapping, THREE.SRGBColorSpace);
renderer.toneMappingExposure = 1;

const t0 = performance.now();
const hero = create(COURIER, 1, tier);
const buildMs = performance.now() - t0;
scene.add(hero.group);
if (q.get('studio') === '1') stage.setStudio(true);

// ---- fixed cameras, the same every round. The hero stands at the origin facing +Z.
export interface ViewSpec { pos: [number, number, number]; at: [number, number, number]; fov: number; w: number; h: number }
const followWide = (): ViewSpec => { const p = -0.1, b = 4.3 * 1.028; return { pos: [-0.62, 1.5 - Math.sin(p) * b, -Math.cos(p) * b], at: [-0.62, 1.5 + Math.sin(p) * 10, Math.cos(p) * 10], fov: 52, w: 1440, h: 900 }; };
const followTall = (): ViewSpec => { const p = -0.1, b = 5.1 * 1.028; return { pos: [0, 1.72 - Math.sin(p) * b, -Math.cos(p) * b], at: [0, 1.72 + Math.sin(p) * 10, Math.cos(p) * 10], fov: 74, w: 402 * 2, h: 874 * 2 }; };
export const VIEWS: Record<string, ViewSpec> = {
  front: { pos: [0, 1.02, 5], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  back: { pos: [0, 1.02, -5], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  left: { pos: [5, 1.02, 0], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  right: { pos: [-5, 1.02, 0], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  threeq: { pos: [2.9, 1.5, 3.9], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  top: { pos: [0, 6.5, 0.01], at: [0, 1, 0], fov: 22, w: 800, h: 800 },
  face: { pos: [0.1, 1.61, 0.78], at: [0, 1.645, 0.06], fov: 22, w: 1000, h: 1000 },
  gear: { pos: [-0.75, 1.12, 0.85], at: [-0.12, 0.98, 0.02], fov: 30, w: 1000, h: 1000 },
  followWide: followWide(),
  followTall: followTall(),
};

function applyView(v: ViewSpec) {
  camera.fov = v.fov; camera.aspect = v.w / v.h;
  camera.position.set(...v.pos); camera.up.set(0, 1, 0);
  if (Math.abs(v.pos[0] - v.at[0]) + Math.abs(v.pos[2] - v.at[2]) < 0.05) camera.up.set(0, 0, 1);
  camera.lookAt(...v.at);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  controls.target.set(...v.at);
}

let paused = false;
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
}
addEventListener('resize', () => { if (!paused) resize(); });

function frameStats() {
  const r = renderer.info.render as any;
  return { draws: r.drawCalls, tris: r.triangles };
}

const grab = new OffscreenCanvas(4, 4);
/** Copy the frame just drawn (in this same task, before it is presented) and post it as a JPEG. */
async function save(name: string, quality = 0.9) {
  grab.width = canvas.width; grab.height = canvas.height;
  grab.getContext('2d')!.drawImage(canvas, 0, 0);
  const blob = await grab.convertToBlob({ type: 'image/jpeg', quality });
  await fetch('/__shot/' + name, { method: 'POST', body: blob });
}

/** Shoot one fixed view to shots/<name>.jpg. */
async function shoot(name: string, view: string) {
  const v = VIEWS[view];
  renderer.setPixelRatio(1); renderer.setSize(v.w, v.h, false);
  canvas.style.width = v.w + 'px'; canvas.style.height = v.h + 'px';
  applyView(v);
  pipeline.render();
  await save(name);
}

const api = {
  hero, stage, renderer, scene, camera, VIEWS, shoot, frameStats,
  done: false as boolean | string,
  info: () => ({ heroTris: hero.triangles, bones: hero.bones.length, buildMs: Math.round(buildMs), ...frameStats() }),
  async stills(tag: string, views = Object.keys(VIEWS)) {
    paused = true;
    for (const v of views) await shoot(`${tag}/${v}.jpg`, v);
    paused = false; canvas.style.width = canvas.style.height = ''; resize();
  },
};
(window as any).__hero = api;

for (const name of Object.keys(VIEWS)) {
  const b = document.createElement('button');
  b.textContent = name;
  b.onclick = () => { applyView(VIEWS[name]); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  ui.appendChild(b);
}

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  if (paused) return;
  const dt = Math.min(0.05, clock.getDelta());
  hero.update(dt, 0);
  controls.update();
  renderer.info.reset();
  pipeline.render();
  const s = frameStats();
  hud.textContent = `Courier  tier ${tier}  ${hero.triangles} tris  ${hero.bones.length} bones  build ${buildMs.toFixed(0)} ms\nframe ${s.draws} draws  ${s.tris} tris`;
});

const job = q.get('cap');
if (job) {
  const tag = q.get('tag') ?? 'r0';
  try {
    if (job === 'stills') await api.stills(tag);
    api.done = true;
  } catch (e) { api.done = 'error: ' + (e as Error).message; }
}

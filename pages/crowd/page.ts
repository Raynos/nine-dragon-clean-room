// A crowd in one grey street (row R1): 24 people with bodies of their own, 250 figures and 2,000 shapes, and what they cost.
//   ?bodies=24 &figures=250 &shapes=2000     how many of each    &gl=1   WebGL2    &still   the camera stands
//   ?at=x,y,z,x,y,z                         the camera there, looking there
//   ?empty=1                                 the street with nobody in it, to take away from the other
// Tools read window.__crowd.read() (tools/bench/crowd.mjs).
import * as THREE from 'three/webgpu';
import { CrowdView, FAR } from '../../src/crowd/view';
import { Crowd, type Ball, type Live } from '../../src/town/crowd';
import type { TownPlan } from '../../src/town/plan';
import { clearWay } from '../../src/town/clearing';
import { boxes, HALF, LONG, people, shapes } from './street';

const q = new URLSearchParams(location.search), num = (k: string, or: number): number => Number(q.get(k) ?? or), empty = q.has('empty');
const BODIES = empty ? 0 : num('bodies', 24), FIGURES = empty ? 0 : num('figures', 250), SHAPES = empty ? 0 : num('shapes', 2000);
const canvas = document.getElementById('gl') as HTMLCanvasElement, says = document.getElementById('says')!, acts = document.getElementById('acts')!;
const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1', trackTimestamp: q.has('gpu') });
await renderer.init();
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), sky = new THREE.Color(0xb9c0c4);
scene.background = sky; scene.fog = new THREE.Fog(sky, 40, 260);
const sun = new THREE.DirectionalLight(0xfff0dd, 3.6);
sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 120 });
scene.add(sun, sun.target, new THREE.HemisphereLight(0xcfdcea, 0x7d766c, 1.7));
const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400);
const size = (): void => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', size); size();
{
  const all = boxes(), m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ color: 0x8f8f8c, roughness: 0.9 }), all.length), to = new THREE.Matrix4();
  all.forEach((b, i) => m.setMatrixAt(i, to.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z)));
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.name = 'street';
  scene.add(m);
}

const crowd = new Crowd(), view = new CrowdView(scene, camera, { bodies: BODIES }), danger: Ball[] = [];
// (some more than are asked for: there is always somebody behind the camera)
crowd.add({ residents: people(empty ? 0 : BODIES + Math.round(FIGURES * 1.05)) } as unknown as TownPlan);
if (SHAPES) view.fill(shapes(SHAPES));
const began = performance.now();
if (!empty) await view.make();
const making = performance.now() - began;

const eye = { x: 0, y: 0, z: -2 }, look = new THREE.Vector3(), world = { hero: eye, vel: { x: 0, y: 0, z: 0 }, rain: 0, danger, keep: [], ready: () => true, feel: (_: unknown, x: number, z: number) => (Math.abs(x) < HALF - 0.4 && z > -8 && z < LONG ? 0 : null) };
const fixed = q.get('at')?.split(',').map(Number);
const street: Live[] = [], rows: { think: number; view: number; render: number; draws: number; triangles: number; bodies: number; fine: number; figures: number; shapes: number; gap: number; gpu: number }[] = [];
let last = 0, seconds = 0, walking = !q.has('still'), way = 0, gpu = 0, asking = false;
renderer.setAnimationLoop((now: number) => {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : 0), gap = last ? now - last : 0;
  last = now; seconds += dt;
  if (walking) way += dt * 0.7;
  // fourteen metres up the street and back again
  const z = -2 + 7 * (1 - Math.cos(way / 7));
  world.vel.z = walking && dt ? (z - eye.z) / dt : 0; eye.z = z;
  camera.position.set(0.2, 1.95, z - 3.4); camera.lookAt(look.set(0, 2.6, z + 16));
  if (fixed) { camera.position.set(fixed[0], fixed[1], fixed[2]); camera.lookAt(look.set(fixed[3], fixed[4], fixed[5])); }
  camera.updateMatrixWorld();
  clearWay(camera.position, { x: 0, y: 1.5, z });
  sun.target.position.set(0, 0, z + 24); sun.position.set(26, 52, z + 2);
  for (const d of danger) d.r -= dt * 0.5;
  while (danger.length && danger[0].r < 0.5) danger.shift();
  const a = performance.now();
  street.length = 0;
  if (!empty) { crowd.tick(dt, world); street.push(...crowd.awake, ...crowd.dozing(eye, FAR)); }
  const b = performance.now();
  view.draw(dt, seconds, eye, street, () => 0);
  const c = performance.now();
  renderer.render(scene, camera);
  const r = renderer.info.render, { bodies, fine, figures, shapes: far } = view.seen;
  rows.push({ think: b - a, view: c - b, render: performance.now() - c, draws: r.drawCalls, triangles: r.triangles, bodies, fine, figures, shapes: far, gap, gpu });
  if (rows.length > 6000) rows.shift();
  if (q.has('gpu') && !asking) { asking = true; void renderer.resolveTimestampsAsync('render').then((t) => { gpu = t ?? 0; asking = false; }); }
});

const at = (k: keyof (typeof rows)[number], p: number): number => { const v = rows.map((r) => r[k]).sort((a, b) => a - b); return v[Math.floor((v.length - 1) * p)] ?? 0; };
const read = () => ({
  backend: (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU', frames: rows.length, making: Math.round(making), cut: Math.round(view.cut), slowest: +view.slowest.toFixed(1),
  ...Object.fromEntries((['think', 'view', 'render', 'gap', 'gpu'] as const).map((k) => [k, [at(k, 0.5), at(k, 0.95), at(k, 1)].map((v) => +v.toFixed(2))])),
  ...Object.fromEntries((['draws', 'triangles', 'bodies', 'fine', 'figures', 'shapes'] as const).map((k) => [k, [at(k, 0), at(k, 0.5), at(k, 1)]])),
});
const frighten = (): void => { danger.push({ x: 0, y: 0, z: eye.z + 9, r: 3 }); };
Object.assign(window, { __crowd: { read, reset: () => { rows.length = 0; }, frighten, camera, view, crowd, walk: (on: boolean) => { walking = on; }, to: (m: number) => { way = Math.acos(1 - (m + 2) / 7) * 7; } } });
const button = (text: string, press: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.textContent = text; b.onclick = press; acts.append(b); return b; };
if (!empty) button('Frighten them', frighten);
button(empty ? 'With people' : 'Without people', () => { const to = new URL(location.href); if (empty) to.searchParams.delete('empty'); else to.searchParams.set('empty', '1'); location.href = to.href; });
const n = (v: number): string => Math.round(v).toLocaleString('en-GB');
setInterval(() => {
  const s = view.seen, r = rows.at(-1);
  if (r) says.textContent = `${s.bodies} people near by, ${s.figures} farther off, ${n(s.shapes)} in windows and on bridges\nOf each frame: ${(at('think', 0.5) + at('view', 0.5)).toFixed(1)} ms for them, ${at('render', 0.5).toFixed(1)} ms to draw\n${r.draws} draws, ${n(r.triangles)} triangles, shadows and street included`;
}, 500);

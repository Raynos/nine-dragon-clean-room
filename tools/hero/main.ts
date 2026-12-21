// The Courier's viewer: turntable, every animation by button, fixed cameras,
// and a capture mode that shoots the round's stills, strips and clips.
//   ?tier=hero|heroPhone|npc|npcPhone   ?gl=1 (WebGL2 backend)   ?studio=1   ?anim=<scenario>
//   ?scene=1   the proof scene, with voices (click the page once for sound)
//   ?cap=<job>&tag=<round>   (jobs: stills, strips, clip, round, scene, scenesheet; see capture.mjs)
import * as THREE from 'three/webgpu';
import { pass, renderOutput } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildSet, buildStage, ground } from './stage';
import { ScenePlay } from './scene';
import { DONT_GO } from './scene-data';
import { Driver, SCENARIOS, type Scenario } from './driver';
import { create, type Hero } from '../../src/hero/hero';
import { setWet } from '../../src/hero/materials';
import type { Tier } from '../../src/hero/params';
import { CAST } from '../../src/hero/cast';
import { makeCrowd } from './crowd';

const q = new URLSearchParams(location.search);
const tier = (q.get('tier') ?? 'hero') as Tier;
const hud = document.getElementById('hud')!, ui = document.getElementById('ui')!;
const canvas = document.getElementById('view') as HTMLCanvasElement;

const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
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
const variant = q.get('variant') ?? '';
const role = CAST[q.get('who') ?? 'courier'] ?? CAST.courier;
const outfit = structuredClone(role.outfit);
if (q.get('nohat') === '1') outfit.hat = null;
if (q.get('noscarf') === '1') outfit.scarf = null;
const hero: Hero = create(role.params, role.seed, tier, { outfit });
void variant;
const buildMs = performance.now() - t0;
scene.add(hero.group);
hero.ground = (x, z) => ground(x, z);
let studio = q.get('studio') === '1';
stage.setStudio(studio);
// (the night stage is a wet one; under the studio's lamps people are dry, as they are in the sun)
setWet(studio ? 0 : 0.7);

// the proof scene takes over the stage: its own cast, cameras and lights
let play: ScenePlay | null = null;
if (q.get('scene') === '1') { buildSet(scene); stage.setStudio((studio = false)); setWet(0.7); play = new ScenePlay(DONT_GO, stage, tier, { courier: hero }); await play.load(); }

const driver = new Driver();
driver.carry = outfit.held === 'longgun' || outfit.held === 'smg' || outfit.held === 'guandao' || outfit.held === 'beam' ? 'long' : outfit.held === 'vibro' || outfit.held === 'butterfly' || outfit.held === 'dart' || outfit.held === 'sabre' ? 'blade' : outfit.held ?? undefined;
driver.set((q.get('anim') as Scenario) ?? 'idle');
// something to sit on, for the seated scenarios
const seatBox = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.46, 0.4), new THREE.MeshStandardNodeMaterial({ color: 0x5a4632, roughness: 0.85 }));
seatBox.position.set(0, 0.23, -0.06); seatBox.visible = false; seatBox.castShadow = seatBox.receiveShadow = true; scene.add(seatBox);
// somebody to fight: `vs=<cast key>` stands 1.25 m in front, face to face, and plays `vsanim`
const VS = 1.25, vsRole = q.get('vs') ? CAST[q.get('vs')!] : null;
const foe: Hero | null = vsRole ? create(vsRole.params, vsRole.seed, tier, { outfit: structuredClone(vsRole.outfit) }) : null, foeDriver = new Driver();
if (foe) { scene.add(foe.group); foe.ground = (x, z) => ground(x, z); foeDriver.carry = 'blade'; foeDriver.set((q.get('vsanim') as Scenario) ?? 'foe'); }
const crowd = makeCrowd(scene, tier.endsWith('Phone') ? 'npcPhone' : 'npc');

/** Advance the world by dt, in the fixed steps the game uses. */
function sim(dt: number) {
  seatBox.visible = driver.name === 'sit' || driver.name === 'sitdown';
  if (play) { play.step(dt); return; }
  driver.step(dt);
  hero.neon.value = driver.flare; hero.fade(driver.gone);
  hero.update(dt, driver.st);
  if (foe) { foeDriver.step(dt); const f = foeDriver.st; foe.update(dt, { ...f, pos: { x: -f.pos.x, y: f.pos.y, z: VS - f.pos.z }, vel: { x: -f.vel.x, y: f.vel.y, z: -f.vel.z }, facing: f.facing + Math.PI }); }
  crowd.update(dt);
  // the key light and its shadow follow the figure, as the game's will
  const p = hero.group.position, L = stage.lights;
  L.key.position.set(p.x + 3.5, p.y + 7.5, p.z + 5.5); L.key.target.position.set(p.x, p.y + 1, p.z);
  L.rimA.position.set(p.x - 5, p.y + 3.8, p.z - 6.5); L.rimA.target.position.set(p.x, p.y + 1.2, p.z);
  L.rimB.position.set(p.x + 6, p.y + 4.5, p.z - 5); L.rimB.target.position.set(p.x, p.y + 1.2, p.z);
  L.fill.position.set(p.x - 2.6, p.y + 1.7, p.z + 3.4);
}
function advance(seconds: number) { for (let i = 0, n = Math.round(seconds * 60); i < n; i++) sim(1 / 60); }

// ---- fixed cameras, the same every round, placed from the hero's feet. The hero faces +Z.
export interface ViewSpec { pos: [number, number, number]; at: [number, number, number]; fov: number; w: number; h: number; /** placed from this bone, not the feet */ bone?: string }
const followWide = (): ViewSpec => { const p = -0.1, b = 4.3 * 1.028; return { pos: [-0.62, 1.5 - Math.sin(p) * b, -Math.cos(p) * b], at: [-0.62, 1.5 + Math.sin(p) * 10, Math.cos(p) * 10], fov: 52, w: 1440, h: 900 }; };
const followTall = (): ViewSpec => { const p = -0.1, b = 5.1 * 1.028; return { pos: [0, 1.72 - Math.sin(p) * b, -Math.cos(p) * b], at: [0, 1.72 + Math.sin(p) * 10, Math.cos(p) * 10], fov: 74, w: 402 * 2, h: 874 * 2 }; };
export const VIEWS: Record<string, ViewSpec> = {
  front: { pos: [0, 1.02, 5], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  back: { pos: [0, 1.02, -5], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  left: { pos: [5, 1.02, 0], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  right: { pos: [-5, 1.02, 0], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  threeq: { pos: [2.9, 1.5, 3.9], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  top: { pos: [0, 6.5, 0.01], at: [0, 1, 0], fov: 22, w: 800, h: 800 },
  face: { pos: [0.1, 1.6, 0.8], at: [0, 1.625, 0.06], fov: 22, w: 1000, h: 1000 },
  faceSide: { pos: [0.8, 1.62, 0.1], at: [0, 1.625, 0.03], fov: 22, w: 1000, h: 1000 },
  face34: { pos: [0.5, 1.64, 0.64], at: [0, 1.625, 0.04], fov: 22, w: 1000, h: 1000 },
  // from the head bone, wherever a short or stooped person carries it
  ear: { pos: [0.6, 0.05, -0.1], at: [0, 0.04, -0.01], fov: 22, w: 1000, h: 1000, bone: 'head' },
  earBack: { pos: [0.38, 0.08, -0.5], at: [0, 0.04, -0.01], fov: 22, w: 1000, h: 1000, bone: 'head' },
  headTop: { pos: [0.25, 0.55, 0.35], at: [0, 0.08, 0], fov: 22, w: 1000, h: 1000, bone: 'head' },
  // the right hand held out, palm up (the halt gesture), and hanging at rest
  handUp: { pos: [-0.06, 0.36, 0.4], at: [0, 0.0, 0.05], fov: 22, w: 1000, h: 1000, bone: 'handR' },
  handSide: { pos: [-0.45, 0.1, 0.25], at: [0, 0.0, 0.05], fov: 22, w: 1000, h: 1000, bone: 'handR' },
  handRest: { pos: [-0.5, 0.0, 0.2], at: [0, -0.08, 0.0], fov: 22, w: 1000, h: 1000, bone: 'handR' },
  gear: { pos: [-0.75, 1.12, 0.85], at: [-0.12, 0.98, 0.02], fov: 30, w: 1000, h: 1000 },
  bust: { pos: [1.1, 1.52, 2.0], at: [0, 1.4, 0], fov: 28, w: 900, h: 900 },
  backq: { pos: [-2.4, 1.5, -4.2], at: [0, 1.02, 0], fov: 28, w: 800, h: 1100 },
  followWide: followWide(),
  followTall: followTall(),
  // as a foe is seen in a fight on a phone: twenty metres off, and eight
  far: { pos: [3.5, 2.4, 19.7], at: [0, 1, 0], fov: 50, w: 874, h: 402 },
  backClose: { pos: [-0.5, 1.45, -1.7], at: [0, 1.25, 0], fov: 30, w: 900, h: 900 },
  mid: { pos: [1.8, 2.0, 7.8], at: [0, 1, 0], fov: 50, w: 874, h: 402 },
  // (and on a phone held upright)
  midTall: { pos: [1.8, 2.0, 7.8], at: [0, 1, 0], fov: 50, w: 402, h: 874 },
  // for strips: square on to the action, wide enough for a lunge or a jump
  side: { pos: [6.5, 1.05, 0.2], at: [0, 1.05, 0.2], fov: 26, w: 560, h: 620 },
  sideTall: { pos: [11, 2.2, 0.5], at: [0, 2.2, 0.5], fov: 26, w: 560, h: 620 },
  behind: { pos: [-0.8, 1.9, -5.2], at: [0, 1.0, 0.4], fov: 30, w: 560, h: 620 },
  frontq: { pos: [-2.6, 1.5, 4.6], at: [0, 1.05, 0], fov: 30, w: 560, h: 620 },
};

const origin = new THREE.Vector3();
let originY = 0;
/** The point cameras are placed from: under the hero, on the ground unless it is hanging off something. */
function setOrigin(snap = false) {
  const s = driver.st, hang = s.mode === 'climb' || s.mode === 'ladder' || s.mode === 'zip' || s.mode === 'vault' || s.mode === 'glide' || s.mode === 'dive';
  const y = hang ? s.pos.y : s.grounded ? hero.group.position.y : ground(s.pos.x, s.pos.z);
  originY = snap ? y : originY + (y - originY) * 0.2;
  origin.set(s.pos.x, originY, s.pos.z);
}
function applyView(v0: ViewSpec, keepAspect = false) {
  // close views are written for a 1.75 m person: move them with this one's head
  const dy = v0.at[1] > 1.3 && v0.fov < 29 && Math.abs(v0.pos[2]) < 2.5 ? hero.rig.m.headY - 1.608 : 0;
  if (v0.bone) {
    hero.group.updateMatrixWorld(true);
    const hp = new THREE.Vector3().setFromMatrixPosition(hero.bones[hero.rig.id[v0.bone]].matrixWorld);
    camera.fov = v0.fov; if (!keepAspect) camera.aspect = v0.w / v0.h;
    camera.position.set(hp.x + v0.pos[0], hp.y + v0.pos[1], hp.z + v0.pos[2]); camera.up.set(0, 1, 0); camera.lookAt(hp.x + v0.at[0], hp.y + v0.at[1], hp.z + v0.at[2]);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    return;
  }
  const v = dy ? { ...v0, pos: [v0.pos[0], v0.pos[1] + dy, v0.pos[2]] as [number, number, number], at: [v0.at[0], v0.at[1] + dy, v0.at[2]] as [number, number, number] } : v0;
  camera.fov = v.fov; if (!keepAspect) camera.aspect = v.w / v.h;
  camera.position.set(v.pos[0] + origin.x, v.pos[1] + origin.y, v.pos[2] + origin.z); camera.up.set(0, 1, 0);
  if (Math.abs(v.pos[0] - v.at[0]) + Math.abs(v.pos[2] - v.at[2]) < 0.05) camera.up.set(0, 0, 1);
  camera.lookAt(v.at[0] + origin.x, v.at[1] + origin.y, v.at[2] + origin.z);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  controls.target.set(v.at[0] + origin.x, v.at[1] + origin.y, v.at[2] + origin.z);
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
function size(w: number, h: number) {
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
}
async function post(name: string, c: OffscreenCanvas, quality = 0.9, route = '/__shot/') {
  const blob = await c.convertToBlob({ type: 'image/jpeg', quality });
  await fetch(route + name, { method: 'POST', body: blob });
}
/** A subtitle, drawn into a captured frame the way the page shows it. */
function caption(c: OffscreenCanvas, x: number, y: number, w: number, h: number, text: string) {
  const g = c.getContext('2d')!, tall = h > w, px = Math.round(tall ? w * 0.047 : h * 0.04), max = w * (tall ? 0.86 : 0.7);
  g.font = `500 ${px}px system-ui, -apple-system, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  const lines: string[] = []; let cur = '';
  for (const word of text.split(' ')) { const t = cur ? cur + ' ' + word : word; if (g.measureText(t).width > max && cur) { lines.push(cur); cur = word; } else cur = t; }
  lines.push(cur);
  const y0 = y + h * (tall ? 0.74 : 0.9) - (lines.length - 1) * px * 1.25;
  lines.forEach((l, i) => { g.lineWidth = px * 0.22; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineJoin = 'round'; g.strokeText(l, x + w / 2, y0 + i * px * 1.25); g.fillStyle = '#f4efe6'; g.fillText(l, x + w / 2, y0 + i * px * 1.25); });
}
/**
 * Draw the frame into a texture and read that back: what is saved is the frame just drawn, whatever the
 * browser is doing with the canvas. (Copying the canvas itself returned the frame before, now and then.)
 */
let rt: THREE.RenderTarget | null = null;
async function draw(into: OffscreenCanvas, x = 0, y = 0) {
  const w = canvas.width, h = canvas.height;
  if (!rt || rt.width !== w || rt.height !== h) { rt?.dispose(); rt = new THREE.RenderTarget(w, h, { depthBuffer: false }); }
  // a pass draws once per frame id: without this a second shot in the same browser frame repeats the first
  (renderer as any)._nodes.nodeFrame.update();
  renderer.info.reset();
  renderer.setRenderTarget(rt);
  pipeline.render();
  renderer.setRenderTarget(null);
  const px = await renderer.readRenderTargetPixelsAsync(rt, 0, 0, w, h);
  into.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer as ArrayBuffer, px.byteOffset, w * h * 4), w, h), x, y);
}

/** Shoot one fixed view to shots/<name>. */
async function shoot(name: string, view: string) {
  const v = VIEWS[view];
  size(v.w, v.h); applyView(v);
  grab.width = v.w; grab.height = v.h;
  await draw(grab);
  await post(name, grab);
}

/** Bench: mean and worst CPU ms of hero.update over a run with a sword chain. */
function bench() {
  driver.set('swordrun'); advance(1);
  let sum = 0, worst = 0; const n = 600;
  for (let i = 0; i < n; i++) { sim(1 / 60); sum += hero.lastMs; worst = Math.max(worst, hero.lastMs); }
  return { updateMs: +(sum / n).toFixed(3), worstMs: +worst.toFixed(3) };
}

const api = {
  hero, stage, renderer, scene, camera, VIEWS, shoot, frameStats, driver, bench, advance, play,
  /** The proof scene frame by frame at a fixed step: frames and the sound cues land in the cache folder for ffmpeg. */
  async sceneClip(tag: string, w = 1280, h = 720, fps = 30) {
    if (!play) throw new Error('open with ?scene=1');
    play.reset(); size(w, h); grab.width = w; grab.height = h;
    await fetch(`/__cache/${tag}/cues.json`, { method: 'POST', body: JSON.stringify({ fps, w, h, length: play.data.length, cues: play.cues }) });
    for (let i = 0; i < play.data.length * fps; i++) {
      play.frame(camera, w / h, 1 / fps);
      await draw(grab);
      const sub = play.subtitle(); if (sub) caption(grab, 0, 0, w, h, sub);
      await post(`${tag}/f-${String(i).padStart(4, '0')}.jpg`, grab, 0.92, '/__cache/');
      for (let k = 0; k < 60 / fps; k++) play.step(1 / 60);
    }
  },
  /** Moments of the scene on one sheet, for judging shots quickly. */
  async sceneSheet(tag: string, times: number[], w = 640, h = 360, name = 'sheet') {
    if (!play) throw new Error('open with ?scene=1');
    play.reset(); size(w, h);
    const cols = Math.min(times.length, h > w ? 7 : 4), sheet = new OffscreenCanvas(w * cols, h * Math.ceil(times.length / cols));
    let n = 0;
    for (let i = 0; n < times.length && i < play.data.length * 60 + 2; i++) {
      if (i % 2 === 0) play.frame(camera, w / h, 1 / 30);
      if (play.t >= times[n] - 1e-6) {
        play.frame(camera, w / h, 0);
        const x = (n % cols) * w, y = Math.floor(n / cols) * h;
        await draw(sheet, x, y);
        const sub = play.subtitle(); if (sub) caption(sheet, x, y, w, h, sub);
        n++;
      }
      play.step(1 / 60);
    }
    await post(`${tag}/${name}.jpg`, sheet, 0.9, '/__cache/');
  },
  /** Faces: the same close-up under a row of expressions and mouth shapes. */
  async faces(tag: string, view = 'face') {
    const v = VIEWS[view], poses: [string, any][] = [['rest', {}], ['aa', { jaw: 0.8 }], ['ee', { jaw: 0.25, wide: 1 }], ['oo', { jaw: 0.3, round: 1 }], ['mbp', { press: 1 }], ['fv', { fv: 1, jaw: 0.1 }], ['smile', { smile: 1 }], ['angry', { browDown: 1, frown: 0.6, squint: 0.5 }], ['worry', { browSad: 1, frown: 0.4 }], ['surprise', { browUp: 1, wideEyes: 1, jaw: 0.4 }]];
    driver.set('idle'); advance(2); setOrigin(true); size(500, 500);
    const sheet = new OffscreenCanvas(2500, 1000);
    for (let i = 0; i < poses.length; i++) {
      driver.st.face = { ...poses[i][1], shut: 0 }; driver.st.gaze = { x: origin.x + v.pos[0], y: origin.y + v.pos[1], z: origin.z + v.pos[2] };
      advance(0.5); applyView(v);
      await draw(sheet, (i % 5) * 500, Math.floor(i / 5) * 500);
    }
    driver.st.face = null; driver.st.gaze = null;
    await post(`${tag}/faces-${view}.jpg`, sheet, 0.9);
  },
  done: false as boolean | string,
  stats: {} as Record<string, unknown>,
  info: () => ({ tier, heroTris: hero.triangles, bones: hero.bones.length, buildMs: Math.round(buildMs), ...frameStats(), ...api.stats }),
  begin() { paused = true; },
  end() { paused = false; canvas.style.width = canvas.style.height = ''; resize(); },
  /** The fixed cameras on the idle stance. */
  async stills(tag: string, views = ['front', 'back', 'left', 'right', 'threeq', 'backq', 'top', 'face', 'bust', 'gear', 'followWide', 'followTall'], scenario: Scenario = 'idle', warm = 3) {
    driver.set(scenario); if (foe) foeDriver.set((q.get('vsanim') as Scenario) ?? 'foe'); advance(warm); setOrigin(true);
    for (const v of views) {
      // close on the face the eyes and head find the lens
      const close = v.startsWith('face') || v === 'bust', c = VIEWS[v].pos;
      driver.st.lookAt = driver.st.gaze = close ? { x: origin.x + c[0], y: origin.y + c[1], z: origin.z + c[2] } : null;
      if (close) advance(0.8);
      if (v === 'handUp' || v === 'handSide') for (let i = 0; i < 60; i++) hero.update(1 / 60, { ...driver.st, action: { name: 'halt', t: Math.min(0.9, i / 60) } });
      await shoot(`${tag}/${v}.jpg`, v);
    }
    driver.st.lookAt = driver.st.gaze = null;
    api.stats = { ...api.stats, ...frameStats() };
  },
  /** One movement as a row of frames, the camera travelling with the body. */
  async strip(tag: string, scenario: Scenario, view = 'side', n = 10, every = 4, warm = 1.5, name = scenario as string) {
    const v = VIEWS[view];
    driver.set(scenario); if (foe) foeDriver.set((q.get('vsanim') as Scenario) ?? 'foe'); advance(warm); setOrigin(true);
    size(v.w, v.h);
    const sheet = new OffscreenCanvas(v.w * Math.min(n, 5), v.h * Math.ceil(n / 5));
    for (let i = 0; i < n; i++) {
      setOrigin(true); applyView(v);
      await draw(sheet, (i % 5) * v.w, Math.floor(i / 5) * v.h);
      for (let k = 0; k < every; k++) sim(1 / 60);
    }
    await post(`${tag}/strip-${name}.jpg`, sheet, 0.86);
  },
  /** A clip, frame by frame at a fixed step: frames land in the cache folder for ffmpeg. */
  async clip(tag: string, scenario: Scenario = 'reel', seconds = 9, w = 1280, h = 720, fps = 30) {
    driver.set(scenario); advance(0.5); driver.set(scenario); advance(1 / 60); setOrigin(true);
    size(w, h); grab.width = w; grab.height = h;
    const eye = new THREE.Vector3(), at = new THREE.Vector3(), follow = new THREE.Vector3().copy(origin);
    for (let i = 0; i < seconds * fps; i++) {
      const t = i / fps;
      setOrigin(); follow.lerp(origin, 0.25);
      // from behind at game distance, round the side, to the front for the sword
      const u = THREE.MathUtils.smoothstep(t, 2.0, 6.2), a = -0.15 + u * 2.55, d = 4.6 - 0.9 * u;
      eye.set(follow.x + Math.sin(a) * d - 0.5 * Math.cos(a) * (1 - u), follow.y + 1.55 - 0.25 * u, follow.z - Math.cos(a) * d);
      eye.z = Math.max(eye.z, -12.9); // the stage's back wall
      at.set(follow.x, follow.y + 1.1, follow.z);
      camera.fov = 46; camera.aspect = w / h; camera.position.copy(eye); camera.up.set(0, 1, 0); camera.lookAt(at); camera.updateProjectionMatrix();
      await draw(grab);
      await post(`${tag}/h-${String(i).padStart(4, '0')}.jpg`, grab, 0.93, '/__cache/');
      for (let k = 0; k < 60 / fps; k++) sim(1 / 60);
    }
  },
};
(window as any).__hero = api;

// ---- buttons
let turntable = false, camView: string | null = null, slow = 1;
const button = (label: string, fn: (b: HTMLButtonElement) => void, group?: string) => {
  const b = document.createElement('button');
  b.textContent = label; if (group) b.dataset.group = group;
  b.onclick = () => fn(b);
  ui.appendChild(b); return b;
};
const label = (t: string) => { const s = document.createElement('span'); s.textContent = t; ui.appendChild(s); };
const pick = (b: HTMLButtonElement) => { ui.querySelectorAll(`button[data-group="${b.dataset.group}"]`).forEach((o) => o.classList.remove('on')); b.classList.add('on'); };
if (play) ui.style.display = 'none';
label('move');
for (const name of SCENARIOS) { const b = button(name, (b) => { driver.set(name); pick(b); }, 'anim'); if (name === driver.name) b.classList.add('on'); }
label('camera');
button('orbit', (b) => { camView = null; pick(b); }, 'cam').classList.add('on');
for (const name of ['followWide', 'followTall', 'face', 'gear', 'front', 'back', 'left', 'threeq']) button(name, (b) => { camView = name; pick(b); if (name === 'face' || name === 'gear') { setOrigin(true); applyView(VIEWS[name], true); camView = null; } }, 'cam');
label('show');
button('turntable', (b) => { turntable = !turntable; b.classList.toggle('on', turntable); });
button('studio light', (b) => { studio = !studio; stage.setStudio(studio); setWet(studio ? 0 : 0.7); b.classList.toggle('on', studio); }).classList.toggle('on', studio);
button('crowd of 12', (b) => { crowd.show(!crowd.visible); b.classList.toggle('on', crowd.visible); });
button('slow', (b) => { slow = slow === 1 ? 0.25 : 1; b.classList.toggle('on', slow !== 1); });
if (q.get('crowd') === '1') crowd.show(true);

let last = performance.now(), msAvg = 0;
const prevOrigin = new THREE.Vector3();
setOrigin(true); prevOrigin.copy(origin);
const subEl = document.getElementById('sub');
const spoken = new Set<string>();
let sound = false;
addEventListener('pointerdown', () => { if (play && !sound) { sound = true; play.reset(); spoken.clear(); } });
renderer.setAnimationLoop(() => {
  if (paused) return;
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000) * slow; last = now;
  if (play) {
    if (play.done) { play.reset(); spoken.clear(); }
    play.step(dt); play.frame(camera, innerWidth / innerHeight, dt);
    if (sound) for (const c of play.cues) if (play.t >= c.at && !spoken.has(c.file + c.at)) { spoken.add(c.file + c.at); void new Audio('/__voice/' + c.file).play(); }
    if (subEl) subEl.textContent = play.subtitle();
    renderer.info.reset(); pipeline.render();
    hud.textContent = `${play.data.title}  ${play.t.toFixed(1)} s  shot: ${play.shotName}${sound ? '' : '   (click for sound)'}`;
    return;
  }
  sim(dt);
  msAvg += (hero.lastMs - msAvg) * 0.05;
  setOrigin(driver.teleported); driver.teleported = false;
  if (camView) applyView(VIEWS[camView], true);
  else {
    // the orbit camera rides along with the body
    camera.position.add(origin).sub(prevOrigin); controls.target.add(origin).sub(prevOrigin);
    if (turntable) { const a = dt * 0.5, o = camera.position.clone().sub(controls.target); o.applyAxisAngle(THREE.Object3D.DEFAULT_UP, a); camera.position.copy(controls.target).add(o); }
    controls.update();
  }
  prevOrigin.copy(origin);
  renderer.info.reset();
  pipeline.render();
  const s = frameStats();
  hud.textContent = `Courier  tier ${tier}  ${hero.triangles} tris  ${hero.bones.length} bones  build ${buildMs.toFixed(0)} ms\nframe ${s.draws} draws  ${s.tris} tris   hero update ${msAvg.toFixed(2)} ms\n${driver.name}  ${Math.hypot(driver.st.vel.x, driver.st.vel.z).toFixed(1)} m/s  ${driver.st.mode}`;
});

const job = q.get('cap');
if (job) {
  const tag = q.get('tag') ?? 'r0';
  const STRIPS: [Scenario, string, number, number, number, string?][] = [
    ['idle', 'frontq', 10, 30, 1], ['walk', 'side', 10, 5, 2], ['run', 'side', 10, 3, 2], ['sprint', 'side', 10, 2, 2], ['startstop', 'side', 10, 9, 1.2], ['turn', 'frontq', 10, 6, 1.5],
    ['jump', 'sideTall', 10, 6, 1.5], ['hardland', 'side', 10, 4, 1.02], ['dive', 'sideTall', 5, 8, 1], ['glide', 'sideTall', 5, 12, 1], ['dodge', 'side', 10, 3, 1.45],
    ['climb', 'behind', 5, 9, 1], ['ladder', 'behind', 5, 6, 1], ['hook', 'sideTall', 10, 6, 0.45], ['sword', 'frontq', 20, 3, 0.42], ['sword', 'side', 20, 3, 0.42], ['swordrun', 'side', 10, 4, 0.42],
    ['talk', 'frontq', 20, 15, 1, 'talk'], ['listen', 'frontq', 20, 30, 1, 'listen'], ['listen', 'behind', 30, 40, 1, 'listen-back'], ['stare', 'frontq', 24, 45, 0.5, 'stare'], ['stare', 'side', 24, 45, 0.5, 'stare-side'],
    ['stairs', 'side', 10, 8, 1.3], ['ramp', 'side', 10, 6, 1.2], ['run', 'behind', 10, 3, 2],
    // a foe's (pass only=chop,aim.. and who=cleaver or shooter)
    ['foe', 'frontq', 10, 40, 0.5], ['chop', 'frontq', 10, 8, 0.02], ['chop', 'side', 10, 8, 0.02], ['aim', 'frontq', 10, 9, 0.02], ['aim', 'side', 10, 9, 0.02], ['club', 'frontq', 10, 8, 0.02],
    ['whistle', 'frontq', 10, 14, 0.02], ['haymaker', 'frontq', 10, 8, 0.02], ['backhand', 'frontq', 10, 8, 0.02], ['slam', 'frontq', 10, 14, 0.02], ['slam', 'side', 10, 14, 0.02],
    ['sweep', 'frontq', 10, 8, 0.02], ['thrust', 'frontq', 10, 8, 0.02], ['thrust', 'side', 10, 8, 0.02], ['plunge', 'frontq', 10, 10, 0.02],
    // the Painted Faces' (who=pdart, psmoker, redmask)
    ['cast', 'frontq', 10, 8, 0.02], ['cleave', 'frontq', 10, 8, 0.02], ['claw', 'frontq', 10, 8, 0.02, 'claw'], ['claw', 'side', 10, 8, 0.02, 'claw-side'], ['hop', 'side', 10, 4, 0.02, 'hop'], ['halt', 'frontq', 10, 8, 0.02], ['shove', 'frontq', 10, 8, 0.02],
    ['stagger', 'frontq', 10, 4, 0.02], ['down', 'side', 10, 12, 0.5], ['dead', 'frontq', 10, 8, 0.45], ['gone', 'frontq', 10, 15, 2.2], ['struck', 'frontq', 12, 54, 0.06], ['struck', 'side', 12, 54, 0.06, 'struck-side'], ['struck', 'midTall', 12, 54, 0.06, 'struck-far'], ['broken', 'midTall', 6, 30, 0.3, 'broken-far'], ['struck', 'frontq', 12, 2, 0.001, 'struck-run'], ['fallfront', 'side', 10, 12, 0.3], ['fallleft', 'frontq', 10, 12, 0.3], ['fallright', 'frontq', 10, 12, 0.3], ['fallknee', 'frontq', 10, 16, 0.3], ['broken', 'frontq', 10, 20, 0.05],
    ['parry', 'frontq', 12, 3, 0.001], ['parry', 'side', 12, 3, 0.001, 'parry-side'], ['finish1', 'side', 15, 6, 0.36], ['finish1', 'side', 15, 2, 0.37, 'finish1-step'], ['finish2', 'side', 15, 2, 0.6, 'finish2-blow'], ['finish2', 'side', 15, 6, 0.36], ['finish1', 'frontq', 15, 6, 0.36, 'finish1-front'], ['finish2', 'frontq', 15, 6, 0.36, 'finish2-front'], ['thrown', 'side', 15, 8, 0.02], ['thrown', 'side', 15, 8, 3.62, 'thrown-back'], ['defeat', 'frontq', 20, 15, 0.35], ['defeat', 'side', 20, 15, 0.35, 'defeat-side'],
    // weight (pass only=startstop,jump,hardland and so on): a stop and a start frame by frame, a landing
    ['startstop', 'side', 10, 3, 1.42, 'stop'], ['startstop', 'backq', 10, 3, 1.42, 'stop-backq'], ['startstop', 'side', 10, 3, 2.95, 'start'], ['cut', 'behind', 20, 3, 1.15, 'cut'], ['cut', 'side', 20, 3, 1.15, 'cut-side'], ['cut', 'behind', 20, 3, 2.25, 'about'], ['cut', 'side', 20, 3, 2.25, 'about-side'],
    // a townsperson's (pass only=sitdown,cower)
    ['sitdown', 'side', 10, 5, 0.7, 'sitdown'], ['sitdown', 'side', 10, 5, 2.9, 'standup'], ['sitdown', 'frontq', 10, 5, 2.9, 'standup-frontq'], ['cower', 'side', 10, 5, 0.7, 'cower'], ['cower', 'frontq', 10, 5, 0.7, 'cower-frontq'], ['cower', 'side', 10, 5, 2.9, 'uncower'],
  ];
  try {
    api.begin();
    if (job === 'stills' || job === 'round') await api.stills(tag, q.get('views')?.split(',') ?? undefined, job === 'stills' ? ((q.get('anim') as Scenario) ?? 'idle') : 'idle', +(q.get('warm') ?? 3));
    if (job === 'strips' || job === 'round') {
      const only = q.get('only')?.split(',');
      for (const [sc, view, n, every, warm, nm] of STRIPS) if (!only || only.includes(sc)) await api.strip(tag, sc, view, n, every, warm, nm ?? (view === 'sideTall' || (view === 'side' && sc !== 'chop' && sc !== 'aim') || (sc !== 'sword' && sc !== 'run' && sc !== 'chop' && sc !== 'aim') ? sc : `${sc}-${view}`));
    }
    if (job === 'faces') { await api.faces(tag, 'face'); await api.faces(tag, 'face34'); }
    if (job === 'clip') await api.clip(tag, (q.get('anim') as Scenario) ?? 'reel', +(q.get('secs') ?? 9), +(q.get('w') ?? 1280), +(q.get('h') ?? 720));
    if (job === 'scene') await api.sceneClip(tag, +(q.get('w') ?? 1280), +(q.get('h') ?? 720));
    if (job === 'scenesheet') {
      const ts = q.get('times')?.split(',').map(Number) ?? [0.4, 1.8, 3.0, 4.3, 5.9, 6.8, 7.6, 8.6, 9.3, 10.9, 11.7, 12.8, 13.8, 15.2, 16.4, 17.2, 18.4, 19.8, 21.0, 22.6, 23.4, 24.2, 25.0, 25.9];
      await api.sceneSheet(tag, ts, +(q.get('w') ?? 640), +(q.get('h') ?? 360), q.get('name') ?? 'sheet');
    }
    if (job === 'bench' || job === 'round') api.stats = { ...api.stats, ...bench() };
    api.end();
    api.done = true;
  } catch (e) { api.done = 'error: ' + (e as Error).message + '\n' + (e as Error).stack; }
}

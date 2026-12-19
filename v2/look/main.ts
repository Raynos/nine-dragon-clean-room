// The look kit's proof page: one corner of Dragon Gate Square, drawn by v2/src/look.
//   ?tier=phone|desktop   force the tier (a headless browser has a mouse: always pass it from scripts)
//   ?gl=1                 force WebGPURenderer's WebGL2 backend
//   ?dpr=2                override the pixel ratio (shots of the phone tier use 2)
//   ?grade=a|b|c          tone curve variants for a taste board
//   ?cam=<id>             start on a camera from cameras.json
//   ?still=1              no loop: frames are drawn only when a script asks
// window.__look is the script surface: pose(), shot(), shootSet(), clip(), measure().
import * as THREE from 'three/webgpu';
import { pickTier } from '../src/render/tier';
import { FrameGovernor } from '../src/render/frames';
import { createLook, type Look } from '../src/look/index';
import type { Grade } from '../src/look/post';
import { buildSquare, FIELD, SKY } from './square';
import camerasJson from './cameras.json';

const T0 = performance.now();
const q = new URLSearchParams(location.search);
const tag = document.getElementById('tag')!;
const canvas = document.getElementById('gl') as HTMLCanvasElement;
const base = pickTier(q, { coarse: matchMedia('(pointer: coarse)').matches, width: innerWidth, height: innerHeight });
const forceWebGL = q.get('gl') === '1';
const still = q.get('still') === '1';

const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL, powerPreference: 'high-performance' });
const dpr = Number(q.get('dpr') ?? Math.min(devicePixelRatio, base.maxDpr));
renderer.setPixelRatio(dpr);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
await renderer.init();
const isGL = (renderer.backend as any).isWebGLBackend === true;

const scene = new THREE.Scene();
const portrait = innerWidth < innerHeight;
const camera = new THREE.PerspectiveCamera(portrait ? 74 : 58, innerWidth / innerHeight, 0.15, 900);

// ---- cameras: the look loop's fixed set (cameras.json), never moved between rounds ----
interface Cam { id: string; pos: number[]; look: number[]; fov?: number; fovTall?: number; up?: number[] }
const CAMS: Cam[] = (camerasJson as any).cameras;
function pose(c: Cam | string): void {
  const cam = typeof c === 'string' ? CAMS.find(k => k.id === c) : c;
  if (!cam) throw new Error(`no camera ${c}`);
  camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
  if (cam.up) camera.up.set(cam.up[0], cam.up[1], cam.up[2]); else camera.up.set(0, 1, 0);
  camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);
  camera.up.set(0, 1, 0);
  camera.fov = (camera.aspect < 1 ? cam.fovTall ?? (cam.fov ? cam.fov + 16 : 74) : cam.fov ?? 58);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  yaw = Math.atan2(-(cam.look[0] - cam.pos[0]), -(cam.look[2] - cam.pos[2]));
  pitch = Math.atan2(cam.look[1] - cam.pos[1], Math.hypot(cam.look[0] - cam.pos[0], cam.look[2] - cam.pos[2]));
}
let yaw = 0, pitch = 0;

// ---- build ----
let look: Look;
const tBuild0 = performance.now();
look = await createLook(renderer, scene, camera, base, { fieldMin: FIELD.min, fieldMax: FIELD.max, groundY: 0, sky: SKY, grade: (q.get('grade') ?? 'a') as Grade });
const square = buildSquare(look);
// taste dials for an A/B/C board: ?mist=a|b|c, ?neon=a|b|c
const mist = q.get('mist'), neon = q.get('neon');
if (mist) { look.air.scatter.value = { a: 0.05, b: 0.24, c: 0.5 }[mist] ?? 0.24; look.air.density.value = { a: 0.003, b: 0.0075, c: 0.016 }[mist] ?? 0.0075; }
if (neon) look.lamps.gain.value = { a: 0.18, b: 0.34, c: 0.6 }[neon] ?? 0.34;
const tBuilt = performance.now();
pose(q.get('cam') ?? 'hero');
await look.finish(new THREE.Vector3(0, 2.2, -14));
const tReady = performance.now();

// ---- per-pass draw counts (bible 1.8d): the scene, the mirror pass and post, each counted once ----
type PassRec = { draws: number; tris: number };
let passLog: Record<string, PassRec> = {};
const origRender = renderer.render.bind(renderer);
const stack: { d: number; t: number; cd: number; ct: number }[] = [];
(renderer as any).render = function (s: any, c: any) {
  stack.push({ d: renderer.info.render.drawCalls, t: renderer.info.render.triangles, cd: 0, ct: 0 });
  const out = origRender(s, c);
  const f = stack.pop()!;
  const dd = renderer.info.render.drawCalls - f.d, dt = renderer.info.render.triangles - f.t;
  const key = s === scene ? (String(s.name).includes('Reflector') ? 'mirror' : 'scene') : 'post';
  const rec = (passLog[key] ??= { draws: 0, tris: 0 });
  rec.draws += dd - f.cd; rec.tris += dt - f.ct;
  if (stack.length) { stack[stack.length - 1].cd += dd; stack[stack.length - 1].ct += dt; }
  return out;
};

function gpuDone(): Promise<void> | void {
  if (isGL) {
    const gl = (renderer.backend as any).gl as WebGL2RenderingContext;
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    return;
  }
  return (renderer.backend as any).device.queue.onSubmittedWorkDone();
}

let simTime = 0;
let stats = { draws: 0, tris: 0, scene: 0, mirror: 0, post: 0 };
let gpuMs: number | null = null;
function programs(): number {
  const p = (renderer as any)._pipelines;
  try { return (p?.programs?.fragment?.size ?? 0) + (p?.programs?.vertex?.size ?? 0); } catch { return 0; }
}
function frame(time: number, fromLoop = false): void {
  // outside three's loop the node frame never advances and passes skip their render (spike trap 1)
  if (!fromLoop) { const nf = (renderer as any)._nodes.nodeFrame; nf.update(); (renderer.info as any).frame = nf.frameId; }
  renderer.info.reset();
  passLog = {};
  simTime = time;
  square.update(time);
  look.frame(time);
  stats = {
    draws: renderer.info.render.drawCalls, tris: renderer.info.render.triangles,
    scene: passLog.scene?.draws ?? 0, mirror: passLog.mirror?.draws ?? 0, post: passLog.post?.draws ?? 0,
  };
}
function label(): string {
  const w = renderer.domElement.width, h = renderer.domElement.height;
  return `tier ${look.tier.name} · ${isGL ? 'WebGL2' : 'WebGPU'} · ${w}x${h} · lights ${look.tier.lights}/${look.lamps.lamps.length}\n` +
    `draws ${stats.draws} (scene ${stats.scene}, mirror ${stats.mirror}, post ${stats.post}) · tris ${(stats.tris / 1e6).toFixed(2)}M · programs ${programs()}` +
    (gpuMs !== null ? ` · GPU ${gpuMs.toFixed(2)} ms` : '') + `\nload ${((tReady - T0) / 1000).toFixed(2)} s`;
}

// ---- measure: GPU-bound frame time by throughput, as the spike did (timestamps lie on Apple GPUs) ----
async function measure(frames = 60) {
  const was = running; running = false;
  for (let i = 0; i < 20; i++) { frame(simTime + 1 / 60); await gpuDone(); }
  const cpu: number[] = [];
  for (let i = 0; i < 40; i++) { const a = performance.now(); frame(simTime + 1 / 60); cpu.push(performance.now() - a); await gpuDone(); }
  const t = performance.now();
  for (let i = 0; i < frames; i++) frame(simTime + 1 / 60);
  await gpuDone();
  gpuMs = (performance.now() - t) / frames;
  cpu.sort((a, b) => a - b);
  running = was;
  tag.textContent = label();
  return { tier: look.tier.name, backend: isGL ? 'WebGL2' : 'WebGPU', canvas: `${renderer.domElement.width}x${renderer.domElement.height}`, ...stats, passes: passLog, programs: programs(), gpuMs: +gpuMs.toFixed(2), cpuMs: +cpu[20].toFixed(2), lamps: look.lamps.lamps.length, timings: look.timings, buildMs: +(tBuilt - tBuild0).toFixed(0), loadS: +((tReady - T0) / 1000).toFixed(2), kit: Object.fromEntries(look.kit.counts) };
}

// ---- shots: the canvas's own pixels, with the frame's numbers printed on it (bible law 10) ----
const pad = document.createElement('canvas');
async function shot(name: string, opts: { dir?: string; settle?: number; print?: boolean; quality?: number; dt?: number } = {}): Promise<string> {
  const settle = opts.settle ?? (look.tier.traa ? 20 : 3), dt = opts.dt ?? 1 / 30;
  for (let i = 0; i < settle; i++) frame(simTime + dt);
  await gpuDone();
  frame(simTime + dt);
  const src = renderer.domElement;
  pad.width = src.width; pad.height = src.height;
  const g = pad.getContext('2d')!;
  g.drawImage(src, 0, 0);
  if (opts.print !== false) {
    const lines = label().split('\n');
    const fs = Math.max(11, Math.round(src.width / 110));
    g.font = `${fs}px ui-monospace, Menlo, monospace`;
    const wmax = Math.max(...lines.map(l => g.measureText(l).width));
    g.fillStyle = 'rgba(6,7,9,0.62)';
    g.fillRect(8, src.height - 12 - lines.length * fs * 1.35, wmax + 14, lines.length * fs * 1.35 + 8);
    g.fillStyle = '#e9e4d6';
    lines.forEach((l, i) => g.fillText(l, 15, src.height - 12 - (lines.length - 1 - i) * fs * 1.35 - 2));
  }
  const blob: Blob = await new Promise(res => pad.toBlob(b => res(b!), 'image/jpeg', opts.quality ?? 0.9));
  const r = await fetch(`/__shot?name=${encodeURIComponent(name)}${opts.dir ? `&dir=${opts.dir}` : ''}`, { method: 'POST', body: blob });
  if (!r.ok) throw new Error(`shot ${name}: ${r.status}`);
  return name;
}

/** Shoot every camera of a group in cameras.json: files `<tag>-<id>.jpg` in the frames folder. */
async function shootSet(tagName: string, group: string): Promise<string[]> {
  const was = running; running = false;
  const out: string[] = [];
  for (const c of CAMS.filter(k => (k as any).group === group)) {
    pose(c);
    out.push(await shot(`${tagName}-${c.id}.jpg`, { dir: 'frames' }));
  }
  running = was;
  return out;
}

/** A clip, frame by frame on a fixed step: the camera eases through `keys`, rain and train run on the same clock. */
async function clip(name: string, keys: Cam[], seconds = 8, fps = 30): Promise<number> {
  const was = running; running = false;
  const n = Math.round(seconds * fps);
  const p = new THREE.Vector3(), l = new THREE.Vector3();
  const cr = (a: number, b: number, c: number, d: number, t: number) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
  for (let i = 0; i < n + 24; i++) {
    const fi = Math.max(0, i - 24); // 24 lead-in frames settle TRAA and are not kept
    const u = (fi / Math.max(1, n - 1)) * (keys.length - 1);
    const k = Math.min(keys.length - 2, Math.floor(u)), t = u - k;
    const K = (j: number) => keys[Math.max(0, Math.min(keys.length - 1, j))];
    for (let a = 0; a < 3; a++) {
      p.setComponent(a, cr(K(k - 1).pos[a], K(k).pos[a], K(k + 1).pos[a], K(k + 2).pos[a], t));
      l.setComponent(a, cr(K(k - 1).look[a], K(k).look[a], K(k + 1).look[a], K(k + 2).look[a], t));
    }
    camera.position.copy(p); camera.lookAt(l);
    camera.fov = camera.aspect < 1 ? 74 : 58; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    frame(100 + fi / fps);
    if (i < 24) continue;
    await gpuDone();
    pad.width = renderer.domElement.width; pad.height = renderer.domElement.height;
    pad.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
    const blob: Blob = await new Promise(res => pad.toBlob(b => res(b!), 'image/jpeg', 0.93));
    await fetch(`/__shot?name=${name}-${String(fi).padStart(4, '0')}.jpg&dir=frames`, { method: 'POST', body: blob });
  }
  running = was;
  return n;
}

// ---- a plain fly camera for looking round by hand: drag to look, WASD / arrows to move, Q E down and up ----
const keys = new Set<string>();
addEventListener('keydown', e => keys.add(e.code));
addEventListener('keyup', e => keys.delete(e.code));
let drag: { x: number; y: number } | null = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointerup', () => { drag = null; });
canvas.addEventListener('pointermove', e => {
  if (!drag) return;
  yaw -= (e.clientX - drag.x) * 0.004; pitch = Math.max(-1.4, Math.min(1.4, pitch - (e.clientY - drag.y) * 0.004));
  drag = { x: e.clientX, y: e.clientY };
});
function fly(dt: number): void {
  const f = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const rgt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const sp = (keys.has('ShiftLeft') ? 14 : 4) * dt;
  if (keys.has('KeyW') || keys.has('ArrowUp')) camera.position.addScaledVector(f, sp);
  if (keys.has('KeyS') || keys.has('ArrowDown')) camera.position.addScaledVector(f, -sp);
  if (keys.has('KeyA') || keys.has('ArrowLeft')) camera.position.addScaledVector(rgt, -sp);
  if (keys.has('KeyD') || keys.has('ArrowRight')) camera.position.addScaledVector(rgt, sp);
  if (keys.has('KeyE')) camera.position.y += sp;
  if (keys.has('KeyQ')) camera.position.y -= sp;
  camera.lookAt(camera.position.clone().add(f));
  camera.updateMatrixWorld();
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.fov = camera.aspect < 1 ? 74 : 58;
  camera.updateProjectionMatrix();
});

// ---- go ----
let running = !still;
const gov = new FrameGovernor(base.fps);
let last = performance.now(), hudAt = 0;
frame(0);
canvas.classList.add('on');
document.getElementById('load')?.remove();
tag.textContent = label();
renderer.setAnimationLoop((now: number) => {
  if (!running || !gov.due(now)) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  fly(dt);
  frame(simTime + dt, true);
  if (now - hudAt > 500) { hudAt = now; tag.textContent = label(); }
});

(window as any).__look = {
  ready: true, look, scene, camera, renderer, cams: CAMS, pose: (c: Cam | string) => { pose(c); frame(simTime); }, shot, shootSet, clip, measure,
  frame: (t?: number) => frame(t ?? simTime + 1 / 30), stats: () => ({ ...stats, passes: passLog, programs: programs() }),
  run: (on: boolean) => { running = on; },
};

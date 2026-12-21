// The look kit's proof page: one corner of Dragon Gate Square, drawn by src/look.
//   ?tier=phone|desktop   force the tier (a headless browser has a mouse: always pass it from scripts)
//   ?gl=1                 force WebGPURenderer's WebGL2 backend
//   ?dpr=2                override the pixel ratio (shots of the phone tier use 2)
//   ?grade=a|b|c          tone curve variants for a taste board
//   ?cam=<id>             start on a camera from cameras.json
//   ?cold=1               defeat the pipeline cache, to time a cold load
//   ?still=1              no loop: frames are drawn only when a script asks
//   ?walk=0|1             fly (desktop default) or walk at eye height with collision (touch default)
// Touch: the left thumb walks, the right thumb looks. The first line on the frame is the frame rate:
// now, the mean of the last 4 s, and the worst frame in them.
// window.__look is the script surface: pose(), shot(), shootSet(), clip(), measure().
import * as THREE from 'three/webgpu';
import { pickTier } from '../../src/render/tier';
import { FrameGovernor } from '../../src/render/frames';
import { createLook, type Look } from '../../src/look/index';
import { signGain } from '../../src/look/signs';
import { OPEN } from '../../src/look/day';
import type { Grade } from '../../src/look/post';
import { buildSquare, FIELD, SKY, WALK as SQUARE_WALK } from './square';
import { buildCanyon, CANYON_FIELD, CANYON_WALK } from './canyon';
import camerasJson from './cameras.json';
import { ELEVATION, streetCameras, streetStand, STREET_WALK } from './street';

const T0 = performance.now();
const q = new URLSearchParams(location.search);
const tag = document.getElementById('tag')!;
const canvas = document.getElementById('gl') as HTMLCanvasElement;
const base = pickTier(q, { coarse: matchMedia('(pointer: coarse)').matches, width: innerWidth, height: innerHeight });
const forceWebGL = q.get('gl') === '1';
const still = q.get('still') === '1';
/** ?stand=canyon: the stand for the light of a deep street (canyon.ts), in place of the proof corner */
const canyonStand = q.get('stand') === 'canyon';
const road = q.get('stand') === 'street';
const WALK = road ? STREET_WALK : canyonStand ? CANYON_WALK : SQUARE_WALK;

const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL, powerPreference: 'high-performance' });
const dpr = Number(q.get('dpr') ?? Math.min(devicePixelRatio, base.maxDpr));
renderer.setPixelRatio(dpr);
renderer.setSize(innerWidth, innerHeight, false);
renderer.toneMapping = THREE.NoToneMapping;
renderer.info.autoReset = false;
// (the stand has a sun: its shadow must be on before the first shader is built)
if (road || canyonStand) renderer.shadowMap.enabled = true;
await renderer.init();
const isGL = (renderer.backend as any).isWebGLBackend === true;

const scene = new THREE.Scene();
const portrait = innerWidth < innerHeight;
const camera = new THREE.PerspectiveCamera(portrait ? 74 : 58, innerWidth / innerHeight, 0.15, 900);

// ---- cameras: the look loop's fixed set (cameras.json), never moved between rounds ----
interface Cam { id: string; pos: number[]; look: number[]; fov?: number; fovTall?: number; up?: number[] }
const CAMS: Cam[] = [...camerasJson.cameras, ...streetCameras(portrait, q.get('stack') === '1')];
let cast: ReturnType<typeof import('./cast').streetCast> | null = null;
function pose(c: Cam | string): void {
  const cam = typeof c === 'string' ? CAMS.find(k => k.id === c) : c;
  if (!cam) throw new Error(`no camera ${c}`);
  cast?.select(cam.id);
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
// (a stand is built open: nothing of it is cut away to let the sun in)
if (canyonStand) OPEN.on = false;
if (road) pose(q.get('cast') ? 'street' : q.get('cam') ?? 'street');
const play = road ? await streetStand(renderer, scene, camera, base, q) : null;
cast = play?.cast ?? null;
if (cast) CAMS.push(...cast.cameras.map(({ id, group, pos, look, fov, fovTall }) => ({ id, group, pos, look, fov, fovTall })));
look = play?.place.look ?? await createLook(renderer, scene, camera, base, canyonStand
  ? { fieldMin: CANYON_FIELD.min, fieldMax: CANYON_FIELD.max, fieldCell: 2, groundY: 0, byOpenness: true, mirrorLayer: 3, salt: q.get('cold') ? Math.floor(Math.random() * 1e6) : 0, grade: (q.get('grade') ?? 'a') as Grade }
  : { fieldMin: FIELD.min, fieldMax: FIELD.max, groundY: 0, sky: SKY, salt: q.get('cold') ? Math.floor(Math.random() * 1e6) : 0, grade: (q.get('grade') ?? 'a') as Grade });
const canyon = canyonStand ? buildCanyon(look, { sun: Number(q.get('sun') ?? 1), dress: q.get('dress') !== '0', shadowMap: base.shadowMap }) : null;
const square = play ?? (canyon ? { update: (t: number) => canyon.update(t, camera.position) } : buildSquare(look));
// taste dials for an A/B/C board: ?mist=a|b|c, ?neon=a|b|c
const mist = q.get('mist'), neon = q.get('neon');
if (mist) { look.air.scatter.value = { a: 0.04, b: 0.16, c: 0.45 }[mist] ?? 0.16; look.air.density.value = { a: 0.002, b: 0.005, c: 0.014 }[mist] ?? 0.005; }
if (neon === 'a' || neon === 'c') {
  // A: a dark city with a few signs. C: the whole street burning.
  const hot = neon === 'c';
  signGain.value = hot ? 2.6 : 0.2;
  look.lamps.gain.value = hot ? 0.85 : 0.11;
  look.air.scatter.value *= hot ? 2.2 : 0.5;
}
const tBuilt = performance.now();
pose(q.get('cam') ?? (road ? 'street' : canyonStand ? 'canyon' : 'hero'));
if (!q.get('cam') && (q.get('walk') ? q.get('walk') === '1' : matchMedia('(pointer: coarse)').matches)) { camera.position.set(WALK.start[0], (road ? ELEVATION : 0) + 1.7, WALK.start[1]); yaw = road ? -Math.PI / 2 : 0; pitch = 0.08; }
if (!road) await look.finish(canyonStand ? new THREE.Vector3(0, 6, 4) : new THREE.Vector3(0, 2.2, -14));
if (neon === 'a' || neon === 'c') { const b: any = look.post.bloomNode; b.strength.value = neon === "c" ? 0.85 : 0.05; }
// ?actor=1: the cutscene key and rim on a stand-in at the first mark
if (q.get('actor')) look.lightActor(new THREE.Vector3(WALK.marks[0][0], 0, WALK.marks[0][1]));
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
  if ('frame' in square) square.frame(time);
  else { square.update(time); look.frame(time); }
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
    if (i < 24) { if (i % 8 === 7) await gpuDone(); continue; }
    // copy in the same task as the draw: once the task ends a WebGPU canvas is presented and cleared
    pad.width = renderer.domElement.width; pad.height = renderer.domElement.height;
    pad.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
    await gpuDone();
    const blob: Blob = await new Promise(res => pad.toBlob(b => res(b!), 'image/jpeg', 0.93));
    await fetch(`/__shot?name=${name}-${String(fi).padStart(4, '0')}.jpg&dir=frames`, { method: 'POST', body: blob });
  }
  running = was;
  return n;
}

// ---- looking round by hand ----
// Mouse and keys: drag to look, WASD / arrows to move, Q E down and up (fly), Shift to hurry.
// Touch: a thumb on the left half walks, a thumb on the right half looks.
const coarse = matchMedia('(pointer: coarse)').matches;
const walking = q.get('walk') ? q.get('walk') === '1' : coarse;
const EYE = 1.7, BODY = 0.4;
const keys = new Set<string>();
addEventListener('keydown', e => keys.add(e.code));
addEventListener('keyup', e => keys.delete(e.code));
const sticks = new Map<number, { side: 'walk' | 'look'; x0: number; y0: number; x: number; y: number }>();
const walkStick = { x: 0, y: 0 };
canvas.addEventListener('pointerdown', e => {
  const touch = e.pointerType === 'touch';
  sticks.set(e.pointerId, { side: touch && e.clientX < innerWidth / 2 ? 'walk' : 'look', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
});
const lift = (e: PointerEvent) => { if (sticks.get(e.pointerId)?.side === 'walk') { walkStick.x = 0; walkStick.y = 0; } sticks.delete(e.pointerId); };
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('pointermove', e => {
  const s = sticks.get(e.pointerId);
  if (!s) return;
  if (s.side === 'look') {
    const k = e.pointerType === 'touch' ? 0.006 : 0.004;
    yaw -= (e.clientX - s.x) * k; pitch = Math.max(-1.4, Math.min(1.4, pitch - (e.clientY - s.y) * k));
  } else {
    // a stick 60 px long, centred where the thumb came down
    walkStick.x = Math.max(-1, Math.min(1, (e.clientX - s.x0) / 60));
    walkStick.y = Math.max(-1, Math.min(1, (e.clientY - s.y0) / 60));
  }
  s.x = e.clientX; s.y = e.clientY;
});
/** May a body stand at x, z? Inside a walkable rect and clear of every solid. */
function standable(x: number, z: number): boolean {
  // the body's four sides must each be over some floor, so floors that touch join without a seam
  const over = (px: number, pz: number) => WALK.floors.some(([x0, z0, x1, z1]) => px >= x0 && px <= x1 && pz >= z0 && pz <= z1);
  if (!over(x - BODY, z) || !over(x + BODY, z) || !over(x, z - BODY) || !over(x, z + BODY)) return false;
  for (const [x0, z0, x1, z1] of WALK.solids) if (x > x0 - BODY && x < x1 + BODY && z > z0 - BODY && z < z1 + BODY) return false;
  return true;
}
function fly(dt: number): void {
  const f = new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  const rgt = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  let mx = walkStick.x, mz = -walkStick.y;
  if (keys.has('KeyW') || keys.has('ArrowUp')) mz += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) mz -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) mx -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) mx += 1;
  if (walking) {
    const sp = (keys.has('ShiftLeft') ? 6 : 3.2) * dt;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    const dx = (fx * mz + rgt.x * mx) * sp, dz = (fz * mz + rgt.z * mx) * sp;
    const p = camera.position;
    if (!standable(p.x, p.z)) { p.x = WALK.start[0]; p.z = WALK.start[1]; }
    // one axis at a time, so a wall is slid along and never entered
    if (standable(p.x + dx, p.z)) p.x += dx;
    if (standable(p.x, p.z + dz)) p.z += dz;
    p.y = EYE + (road ? ELEVATION : 0);
  } else {
    const sp = (keys.has('ShiftLeft') ? 14 : 4) * dt;
    camera.position.addScaledVector(f, sp * mz).addScaledVector(rgt, sp * mx);
    if (keys.has('KeyE')) camera.position.y += sp;
    if (keys.has('KeyQ')) camera.position.y -= sp;
  }
  camera.lookAt(camera.position.clone().add(f));
  camera.updateMatrixWorld();
}

// ---- the frame rate, readable on a phone: now, the mean of the last 4 s, the worst frame in them ----
const beats: { t: number; dt: number }[] = [];
const fpsEl = document.getElementById('fps')!;
function beat(now: number, dtMs: number): void {
  beats.push({ t: now, dt: dtMs });
  while (beats.length && now - beats[0].t > 4000) beats.shift();
}
function fpsLine(): string {
  if (beats.length < 3) return 'fps ...';
  const recent = beats.slice(-8), mean = (a: { dt: number }[]) => a.reduce((s, b) => s + b.dt, 0) / a.length;
  const worst = Math.max(...beats.map(b => b.dt));
  return `${(1000 / mean(recent)).toFixed(0)} fps now   ${(1000 / mean(beats)).toFixed(1)} avg 4 s   worst ${worst.toFixed(0)} ms`;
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
  beat(now, now - last);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  fly(dt);
  frame(simTime + dt, true);
  if (now - hudAt > 500) { hudAt = now; tag.textContent = label(); fpsEl.textContent = fpsLine(); }
});

(window as any).__look = {
  ready: true, look, scene, camera, renderer, canyon, play, cams: CAMS, pose: (c: Cam | string) => { pose(c); frame(simTime); }, shot, shootSet, clip, measure,
  frame: (t?: number) => frame(t ?? simTime + 1 / 30), stats: () => ({ ...stats, passes: passLog, programs: programs() }),
  run: (on: boolean) => { running = on; },
  /** what a ray from `p` meets first (towards the sun when no way is given): for finding what throws a shadow */
  ray: (p: number[], d?: number[]) => {
    const rc = new THREE.Raycaster(new THREE.Vector3(p[0], p[1], p[2]), d ? new THREE.Vector3(d[0], d[1], d[2]).normalize() : (look.day.sunDir.value as THREE.Vector3).clone(), 0.05, 400);
    rc.layers.enableAll();
    return rc.intersectObjects(scene.children, true).slice(0, 4).map(h => `${h.object.name || h.object.type} at ${h.distance.toFixed(1)} m, y ${h.point.y.toFixed(1)}, casts ${(h.object as THREE.Mesh).castShadow}`);
  },
};

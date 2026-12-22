// What a draw costs the processor (row B9b): the same 395 draws, given to three.js in three ways. Plain shapes, or
// the plan's own test shapes.
//
//   ?way=own        every piece has its own material and buffers
//   ?way=material   one material for all the walls and one for all that moves; every piece has its own buffers
//   ?way=shared     the same two materials, and shared buffers (src/draw/shared.ts)
//   ?still=280 &cast=45 &move=35    pieces that stand, how many of those throw a shadow, and pieces that move (all do)
//   ?stream=1       four pieces go and four come in every tenth frame, as when he runs through the city
//   ?on=five        the plan's five test shapes (src/plan/five.ts) in place of the blocks, cut into cells &cut=16 metres wide
//   ?gl=1           WebGL2      ?sort=1  near pieces first
//
// 280 + 45 + 35 + 35 = 395, with the shadow pass counted. Tools read window.__draws.read().
import * as THREE from 'three/webgpu';
import { float, mix, normalWorld, positionWorld, texture, uniform, vec3 } from 'three/tsl';
import { SharedMeshes } from '../../src/draw/shared';
import type { BoxCol } from '../../src/core/physics';
import { joinMesh } from '../../src/page/cells';
import { buildCase } from '../../src/page/grounds/five';

const q = new URLSearchParams(location.search), num = (k: string, or: number): number => Number(q.get(k) ?? or);
const WAYS = ['own', 'material', 'shared'] as const, way = WAYS.find((w) => w === q.get('way')) ?? 'shared';
const STILL = num('still', 280), CAST = num('cast', 45), MOVE = num('move', 35);
const canvas = document.getElementById('gl') as HTMLCanvasElement;
let seed = 11; const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' });
await renderer.init();
renderer.setPixelRatio(1); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x93a4b1); scene.fog = new THREE.Fog(0x93a4b1, 90, 420);
const sun = new THREE.DirectionalLight(0xfff0dd, 3); sun.position.set(60, 120, 80); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048);
Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 1, far: 400 });
scene.add(sun, sun.target, new THREE.HemisphereLight(0xbfd4e6, 0x6a6058, 1.5));
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 900);
const size = (): void => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
addEventListener('resize', size); size();

/** a picture of noise, for a material with about as many textures and numbers as a real wall has */
function noise(): THREE.DataTexture {
  const d = new Uint8Array(64 * 64 * 4).map(() => 90 + Math.floor(rnd() * 165)), t = new THREE.DataTexture(d, 64, 64);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const pictures = [noise(), noise(), noise()], wet = uniform(0.4), dirt = uniform(0.6);
function wall(hue: number): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(), at = positionWorld.xz.add(positionWorld.y).mul(0.13);
  const grain = texture(pictures[0], at).r, stain = texture(pictures[1], at.mul(0.21)).g, damp = texture(pictures[2], at.mul(0.07)).b;
  m.colorNode = mix(vec3(...new THREE.Color(hue).toArray()), vec3(0.08, 0.06, 0.05), stain.mul(dirt).mul(0.7)).mul(grain.mul(0.5).add(0.6));
  m.roughnessNode = mix(float(0.9), float(0.2), damp.mul(wet).mul(normalWorld.y.max(0)));
  return m;
}

interface Thing { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; at: THREE.Vector3; turn: number }
const HUES = [0xa1998c, 0x8d938f, 0xb08a70, 0x7f8f98, 0x9c8f74];
/** a block with ledges on it, all one mesh: 1,300 to 6,000 triangles */
function block(): THREE.BufferGeometry { const cuts = 10 + Math.floor(rnd() * 12), g = new THREE.BoxGeometry(5 + rnd() * 3, 8 + rnd() * 18, 5 + rnd() * 3, cuts, cuts, cuts); g.computeBoundingSphere(); return g; }
function body(): THREE.BufferGeometry { const g = new THREE.CapsuleGeometry(0.9, 3.2, 12, 40, 24); g.computeBoundingSphere(); return g; }
function thing(geometry: THREE.BufferGeometry, x: number, y: number, z: number): Thing { const at = new THREE.Vector3(x, y, z); return { geometry, at, turn: rnd() * 6, matrix: new THREE.Matrix4().makeTranslation(x, y, z) }; }
/** the plan's shapes where they stand, one mesh for each cell of each shape: the nearest first, so that those throw the shadows */
function real(from: THREE.Vector3): Thing[] {
  const cut = num('cut', 16), cells = new Map<string, BoxCol[]>();
  // (the train's shape has the main tower in it)
  for (const id of ['train', 'great arch', 'Red Door', 'station hall'] as const) for (const b of buildCase(id).geo.solids) {
    const key = `${id} ${[b.x, b.y, b.z].map((v) => Math.floor(v / cut)).join()}`, list = cells.get(key); if (list) list.push(b); else cells.set(key, [b]);
  }
  return [...cells.values()].map((list) => {
    const at = ([0, 1, 2] as const).map((a) => (Math.floor([list[0].x, list[0].y, list[0].z][a] / cut) + 0.5) * cut) as [number, number, number], m = joinMesh(list, undefined, at), g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(m.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.nrm, 4, true)); g.setIndex(new THREE.BufferAttribute(m.idx, 1)); g.computeBoundingSphere();
    return thing(g, ...at);
  }).sort((a, b) => a.at.distanceTo(from) - b.at.distanceTo(from));
}
const REAL = q.get('on') === 'five', EYE = REAL ? new THREE.Vector3(-90, 330, 330) : new THREE.Vector3(0, 26, 34), TO = REAL ? new THREE.Vector3(0, 165, -20) : new THREE.Vector3(0, 0, -70);
const COLUMNS = 20, still = REAL ? real(EYE) : Array.from({ length: STILL }, (_, n) => thing(block(), (n % COLUMNS - (COLUMNS - 1) / 2) * 9.5, 0, -40 - Math.floor(n / COLUMNS) * 12));
// (in front of the eye, whichever way it looks)
const ahead = TO.clone().sub(EYE).normalize(), moving = Array.from({ length: MOVE }, (_, n) => thing(body(), EYE.x + ahead.x * 60 + (n - (MOVE - 1) / 2) * 1.5, REAL ? EYE.y + ahead.y * 60 - 12 : -2, REAL ? EYE.z + ahead.z * 60 + (n % 5) : -22 - (n % 5)));
if (REAL) { sun.position.set(-160, 480, 380); sun.target.position.copy(TO); Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, far: 900 }); camera.far = 1200; (scene.fog as THREE.Fog).far = 1200; }

/** the three ways, behind the same four words */
interface Holder { add(id: string, t: Thing): void; move(id: string, m: THREE.Matrix4): void; remove(id: string): void }
function apart(shadow: boolean, material: () => THREE.Material): Holder {
  const all = new Map<string, THREE.Mesh>();
  return {
    add(id, t) { const m = new THREE.Mesh(t.geometry.clone(), material()); m.matrixAutoUpdate = false; m.matrix.copy(t.matrix); m.matrixWorldNeedsUpdate = true; m.castShadow = shadow; m.receiveShadow = true; all.set(id, m); scene.add(m); },
    move(id, to) { const m = all.get(id)!; m.matrix.copy(to); m.matrixWorldNeedsUpdate = true; },
    remove(id) { const m = all.get(id)!; scene.remove(m); m.geometry.dispose(); if (way === 'own') (m.material as THREE.Material).dispose(); all.delete(id); },
  };
}
const shared: SharedMeshes[] = [];
function together(shadow: boolean, material: THREE.Material): Holder {
  const s = new SharedMeshes(material, { shadow, sort: q.get('sort') === '1', vertices: 700_000, indices: 1_400_000 }); shared.push(s); scene.add(s.group);
  return { add: (id, t) => s.add(id, t.geometry, t.matrix), move: (id, m) => s.move(id, m), remove: (id) => s.remove(id) };
}
const paint = wall(HUES[0]), skin = wall(HUES[2]);
let hue = 0;
const holder = (shadow: boolean, one: THREE.Material): Holder => way === 'shared' ? together(shadow, one) : apart(shadow, way === 'own' ? () => wall(HUES[hue++ % HUES.length]) : () => one);
// (what throws no shadow is held apart, so that the shadow pass never looks at it)
const near = holder(true, paint), far = holder(false, paint), bodies = holder(true, skin);
const holds = (n: number): Holder => (n < CAST ? near : far);
still.forEach((t, n) => holds(n).add(`still ${n}`, t));
moving.forEach((t, n) => bodies.add(`moving ${n}`, t));

const rows: { cpu: number; stream: number; draws: number; triangles: number; gap: number }[] = [], matrix = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
let frames = 0, last = 0;
camera.position.copy(EYE); camera.lookAt(TO);
renderer.setAnimationLoop((now: number) => {
  const began = performance.now();
  wet.value = 0.4 + 0.2 * Math.sin(now / 900);
  camera.position.x = EYE.x + Math.sin(now / 1500) * 1.5; camera.updateMatrixWorld();
  moving.forEach((t, n) => { matrix.makeRotationAxis(up, now / 700 + t.turn).setPosition(t.at.x, t.at.y + Math.abs(Math.sin(now / 300 + t.turn)) * 0.4, t.at.z); bodies.move(`moving ${n}`, matrix); });
  const before = performance.now();
  if (q.get('stream') === '1' && frames % 10 === 0) for (let i = 0; i < 4; i++) { const n = (frames / 10 * 4 + i) % still.length, h = holds(n); h.remove(`still ${n}`); h.add(`still ${n}`, still[n]); }
  const stream = performance.now() - before;
  renderer.render(scene, camera);
  frames++;
  const r = renderer.info.render;
  rows.push({ cpu: performance.now() - began, stream, draws: r.drawCalls, triangles: r.triangles, gap: last ? now - last : 0 }); last = now;
  if (rows.length > 6000) rows.shift();
});

const at = (v: number[], k: number): number => [...v].sort((a, b) => a - b)[Math.floor((v.length - 1) * k)] ?? 0;
function read(): object {
  const cpu = rows.map((r) => r.cpu), draws = at(rows.map((r) => r.draws), .5);
  return { way, pieces: still.length, backend: (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU', frames: rows.length, draws, triangles: at(rows.map((r) => r.triangles), .5),
    middle: +at(cpu, .5).toFixed(3), busy: +at(cpu, .95).toFixed(3), worst: +at(cpu, 1).toFixed(3), stream: +at(rows.filter((r) => r.stream > 0.02).map((r) => r.stream), .5).toFixed(3), gap: +at(rows.map((r) => r.gap), .5).toFixed(2), held: shared.map((s) => s.stats) };
}
Object.assign(window, { __draws: { read, reset: () => { rows.length = 0; } } });
for (const w of WAYS) { const a = document.createElement('a'), to = new URL(location.href); to.searchParams.set('way', w); a.href = to.href; a.textContent = w; if (w === way) a.setAttribute('aria-current', 'page'); document.getElementById('ways')!.append(a); }
setInterval(() => { const r = read() as Record<string, number | string>; document.getElementById('told')!.textContent = `${r.backend}, way: ${way}\n${r.draws} draws, shadows counted, ${Math.round(Number(r.triangles) / 1000)}k triangles\nprocessor, ms: middle ${r.middle}, 1 in 20 ${r.busy}, worst ${r.worst}`; }, 500);

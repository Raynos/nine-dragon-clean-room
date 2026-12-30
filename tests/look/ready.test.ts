// Shaders in the background: nobody waits for one while drawing, and all() ends only when the last is there and no picture asks for more.
import { expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { firstPictures, inBackground, reaches } from '../../src/look/ready';
import { ShadeInTurns } from '../../src/draw/shade-turns';

const rest = (ms: number) => new Promise((done) => setTimeout(done, ms));
function chip(webgpu = true, parallel = false) {
  const ends: (() => void)[] = [], waited: string[] = [];
  const backend = { isWebGPUBackend: webgpu, isWebGLBackend: !webgpu, parallel: parallel ? { COMPLETION_STATUS_KHR: 0x91b1 } : null,
    createRenderPipeline(item: string, promises: Promise<unknown>[] | null) { if (!promises) { waited.push(item); return; } promises.push(new Promise<void>((done) => ends.push(done))); } };
  return { ends, waited, backend, ready: inBackground({ backend } as unknown as THREE.WebGPURenderer) };
}

it('asks for a shader beside the drawing, not in its way', () => {
  const { backend, waited, ends, ready } = chip();
  backend.createRenderPipeline('wall', null);
  expect(waited).toEqual([]); expect(ends.length).toBe(1); expect([ready.asked, ready.here]).toEqual([1, 0]);
});
it('leaves WebGL2 synchronous when the driver cannot report completion', () => {
  const { backend, waited } = chip(false);
  backend.createRenderPipeline('wall', null); expect(waited).toEqual(['wall']);
});
it('lets WebGL2 link in parallel and counts both live and prepared programs until they finish', async () => {
  const { backend, waited, ends, ready } = chip(false, true), pending: Promise<unknown>[] = [];
  backend.createRenderPipeline('wall', null);
  backend.createRenderPipeline('awnings', pending);
  expect(waited).toEqual([]);
  expect(pending).toHaveLength(1);
  expect([ready.asked, ready.here]).toEqual([2, 0]);
  ends[1]!(); await Promise.all(pending); await rest(0);
  expect(ready.here).toBe(1);
  ends[0]!(); await rest(0);
  expect(ready.here).toBe(2);
});
it('is ready when the last is there and two pictures more have asked for nothing', async () => {
  const { backend, ends, ready } = chip(); let pictures = 0, done = false;
  backend.createRenderPipeline('wall', null); backend.createRenderPipeline('floor', null);
  void ready.all(() => pictures).then(() => { done = true; });
  pictures = 9; ends[0](); await rest(40); expect(done).toBe(false); // the floor is on its way
  ends[1](); await rest(40); expect(done).toBe(false); // no picture since
  pictures = 10; backend.createRenderPipeline('late', null); await rest(40); pictures = 20; await rest(40); expect(done).toBe(false); // one more was asked for
  ends[2](); await rest(40); pictures = 21; await rest(40); expect(done).toBe(false);
  pictures = 22; await rest(40); expect(done).toBe(true); expect([ready.asked, ready.here]).toEqual([3, 3]);
});

// ---- a person: skin, clothes and head have shaders of their own
function street() {
  const ends = new Map<THREE.Object3D, () => void>(), scene = new THREE.Scene(), him = new THREE.Group(), face = new THREE.Group(), skin = new THREE.SkinnedMesh(), clothes = new THREE.SkinnedMesh(), head = new THREE.SkinnedMesh(), hat = new THREE.Mesh(), wall = new THREE.Mesh();
  him.add(skin, clothes, face); face.add(head, hat); scene.add(him, wall);
  const here = new Set<THREE.Object3D>(), backend = { isWebGPUBackend: true, createRenderPipeline({ object }: { object: THREE.Object3D }, promises: Promise<unknown>[] | null) { promises!.push(new Promise<void>((done) => ends.set(object, () => { here.add(object); done(); }))); } };
  const lines = { isReady: ({ object }: { object: THREE.Object3D }) => here.has(object) }, ready = inBackground({ backend, _pipelines: lines } as unknown as THREE.WebGPURenderer), asked = new Set<THREE.Object3D>();
  /** one picture: who is in it */
  let pictures = 0; const picture = async (all: THREE.Object3D[] = [head, hat, skin, clothes, wall]): Promise<THREE.Object3D[]> => { const seen = all.filter((object) => { if (!asked.has(object)) { asked.add(object); backend.createRenderPipeline({ object }, null); } return lines.isReady({ object }); }); pictures++; await rest(1); return seen; };
  return { ready, picture, pictures: () => pictures, here, comes: async (...all: THREE.Object3D[]) => { for (const o of all) ends.get(o)!(); await rest(1); }, him, skin, clothes, head, hat, wall };
}
it('draws a person whole or not at all, and a street piece by piece', async () => {
  const { picture, comes, skin, clothes, head, hat, wall } = street();
  expect(await picture()).toEqual([]); await comes(head, hat, wall); expect(await picture()).toEqual([wall]);
  await comes(skin); expect(await picture()).toEqual([wall]); await comes(clothes); expect(await picture()).toEqual([head, hat, skin, clothes, wall]);
});
it('does not show his hat alone in his first picture, when its shader is there already', async () => {
  const { picture, comes, here, skin, clothes, head, hat, wall } = street(); here.add(hat);
  expect(await picture()).toEqual([]); expect(await picture()).toEqual([]); await comes(skin, clothes, head, hat); expect(await picture([head, hat, skin, clothes])).toEqual([head, hat, skin, clothes]); expect(await picture([wall])).toEqual([]);
});
it('does not make him blink when he gets something new', async () => {
  const { picture, comes, him, skin, clothes, head, hat } = street(); await picture(); await comes(skin, clothes, head, hat); await picture();
  const sword = new THREE.Mesh(); him.add(sword); expect(await picture([skin, sword])).toEqual([skin]); await comes(sword); expect(await picture([skin, sword])).toEqual([skin, sword]);
});
it('waits for him, and not for the wall', async () => {
  const { ready, picture, pictures, comes, him, skin, clothes, head, hat } = street(); let stands = false; void ready.stands(him, pictures).then(() => { stands = true; });
  await picture(); await picture(); await picture(); await rest(30); await comes(head, hat, skin); await picture(); await picture(); await rest(30); expect(stands).toBe(false);
  await comes(clothes); await rest(30); expect(stands).toBe(false); await picture(); await picture(); await rest(30); expect(stands).toBe(true); expect(ready.here).toBe(4);
});

it("waits for the lamps' light when the shaders are there already, and lets the eye measure after it", async () => {
  const steps: string[] = []; let came = false, pictures = 0, over = false; const draws = setInterval(() => { pictures++; }, 4);
  void firstPictures({ arrived: () => { steps.push('arrived'); }, shaders: { all: async () => {} }, light: () => came, anew: () => { steps.push('eye'); }, pictures: () => pictures, step: (s) => { steps.push(s); } }).then(() => { over = true; });
  await rest(60); expect(steps).toEqual(['arrived', 'heads', 'shaders']); expect(over).toBe(false);
  came = true; await rest(90); expect(steps).toEqual(['arrived', 'heads', 'shaders', 'light', 'eye']); expect(over).toBe(true); clearInterval(draws);
});

it("draws the sun's shadow again while it waits, so that who came in late is asked for his shade in time, and stops with the wait", async () => {
  let came = false, pictures = 0, anew = 0, over = false; const draws = setInterval(() => { pictures++; }, 4); void firstPictures({ arrived() {}, shaders: { all: async () => {} }, light: () => came, anew: () => { anew++; }, pictures: () => pictures, step() {} }).then(() => { over = true; });
  await rest(620); expect(anew).toBe(2); came = true; await rest(90); expect(over).toBe(true); const n = anew; await rest(300); expect(anew).toBe(n); clearInterval(draws);
});

it('draws whoever is still held back after 3 s as he is, and says who it was', async () => {
  const { picture, comes, him, skin, clothes, head, hat } = street(), warns = vi.spyOn(console, 'warn').mockImplementation(() => {}), real = performance.now.bind(performance); let more = 0; const clock = vi.spyOn(performance, 'now').mockImplementation(() => real() + more);
  try {
    him.name = 'Tsang'; clothes.name = 'coat'; await picture(); await comes(skin, head, hat); more = 2500; expect(await picture([skin, clothes, head, hat])).toEqual([]); expect(warns).not.toHaveBeenCalled();
    more = 3200; expect(await picture([skin, clothes, head, hat])).toEqual([skin, head, hat]); expect(warns).toHaveBeenCalledTimes(1); expect(warns.mock.calls[0]![0]).toMatch(/Tsang.*coat/); await comes(clothes); expect(await picture([skin, clothes])).toEqual([skin, clothes]);
  } finally { clock.mockRestore(); warns.mockRestore(); }
});

it('waits for what stands near him and for what lies over the whole picture, not for a house far off', () => {
  const scene = new THREE.Scene(), house = (x: number): THREE.Mesh => { const m = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10)); m.position.x = x; scene.add(m); m.updateMatrixWorld(); m.geometry.computeBoundingSphere(); return m; }, him = { x: 0, y: 0, z: 0 };
  expect(reaches(house(20), him, 40)).toBe(true); /* (its wall is 39 m off, its middle 47) */ expect(reaches(house(47), him, 40)).toBe(true); expect(reaches(house(80), him, 40)).toBe(false);
  expect(reaches(new THREE.Mesh(new THREE.PlaneGeometry()), him, 40)).toBe(true); const bare = new THREE.Mesh(); scene.add(bare); bare.position.x = 500; bare.updateMatrixWorld(); expect(reaches(bare, him, 40)).toBe(true);
});

it('refreshes just the maps which missed a caster while the chip linked its shader, once per sun', async () => {
  const a = new THREE.DirectionalLight(), b = new THREE.DirectionalLight();
  new ShadeInTurns(a); new ShadeInTurns(b);
  const finish: (() => void)[] = [];
  const backend = {
    isWebGPUBackend: true,
    get: () => ({}),
    createRenderPipeline(_item: object, promises: Promise<void>[] | null) {
      promises!.push(new Promise<void>(done => finish.push(done)));
    },
  };
  const lines = { isReady: (_item: object): boolean => false };
  const ready = inBackground({ backend, _pipelines: lines } as unknown as THREE.WebGPURenderer);
  const waits = (name = 'ShadowMaterial') => {
    const caster = { pipeline: { usedTimes: 0 }, object: new THREE.Mesh(), material: { name } };
    backend.createRenderPipeline(caster, null);
    return (light: THREE.DirectionalLight) => lines.isReady({ ...caster, camera: light.shadow.camera });
  };
  const wall = waits(), body = waits(), coat = waits('cloth');
  wall(a); wall(a); wall(b); body(a); coat(b);
  expect([a.shadow.needsUpdate, b.shadow.needsUpdate]).toEqual([false, false]);
  finish[0]!(); await rest(0);
  expect([a.shadow.needsUpdate, b.shadow.needsUpdate]).toEqual([false, true]);
  b.shadow.needsUpdate = false;
  finish[1]!(); finish[2]!(); await rest(0);
  expect([a.shadow.needsUpdate, b.shadow.needsUpdate]).toEqual([true, false]);
  ready.gate.mode = 'first';
  waits()(b);
  finish[3]!(); await rest(0);
  expect(b.shadow.needsUpdate).toBe(false);
});

// What the pages of the screens and of the projector share: the look's street with the city's light on it, a camera with named
// spots, and a way to time a frame. A test page's, not the game's.
import * as THREE from 'three/webgpu';
import { Scans, SCANS } from '../../src/look/scans/scans';
import { dirtPictures, scanMaterial, weather } from '../../src/look/scans/material';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../src/look/parts/boards';
import { darkPicture, type Dark } from '../../src/look/dark';
import { CityAir } from '../../src/look/light/air';
import type { Turned } from '../../src/look/light/boxes';
import type { Source } from '../../src/look/light/light';
import type { District } from '../../src/look/light/power';
import type { Shape, V3 } from '../../src/look/parts/shape';

export interface Spot { eye: V3; yaw: number; pitch: number; fov?: number }
export interface Ground { shape: Shape; /** the wet floor, in a mesh of its own for the mirror */ street: Shape; solids: Turned[]; sources: Source[]; /** the screens' lamps are the last ones, from here */ first: number; districts: District[]; spots: Record<string, Spot>; /** the height of the wet floor or the water that is mirrored for an eye at this height; none: 0 */ wetAt?(eye: number): number | null }
/** a camera, a loop and a clock for them */
export interface Loop {
  renderer: THREE.WebGPURenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; ask: URLSearchParams;
  /** done once a frame, before it is drawn */ each: ((dt: number) => void)[];
  /** frames stand still while this is true, and whoever films draws them */ held: boolean; frame(dt: number): void;
  aim(s: Spot): void; settle(frames: number): Promise<void>; ready(): Promise<void>;
  /** ms a frame when ten are drawn in a row and waited for: the quickest, the tenth and the half of `n` tries. Others share the chip and can only add to it */ batch(n?: number): Promise<number[]>;
  /** ms of our own work in each of the last 600 frames */ own: number[];
}
export interface Stage extends Loop { air: CityAir; dark: Dark; has(what: string): boolean; /** the glass of all windows, if there are any */ panes: THREE.MeshStandardNodeMaterial | null; /** a light is out: the eye stays as it is until the light is back or the camera stands elsewhere, or it would give the light back (a game lets go slowly instead, as its people walk) */ out(is: boolean): void }

export async function openRenderer(canvas: HTMLCanvasElement, ask: URLSearchParams): Promise<THREE.WebGPURenderer> {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') }); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init(); return renderer;
}
export function openLoop(o: { renderer: THREE.WebGPURenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; ask: URLSearchParams; spots: Record<string, Spot>; draw(dt: number): void; done?: () => boolean }): Loop {
  const { renderer, camera, ask, spots } = o, done = (): Promise<unknown> => (renderer.backend as unknown as { device: { queue: { onSubmittedWorkDone(): Promise<void> } } }).device.queue.onSubmittedWorkDone();
  const size = (): void => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 1.5))); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  let last = performance.now(), frames = 0;
  const loop: Loop = {
    renderer, scene: o.scene, camera, ask, each: [], held: false, own: [],
    frame: (dt) => { const t = performance.now(); for (const f of loop.each) f(dt); o.draw(dt); frames++; loop.own.push(performance.now() - t); if (loop.own.length > 600) loop.own.shift(); },
    aim: (s) => { camera.fov = s.fov ?? 60; camera.position.set(...s.eye as [number, number, number]); camera.rotation.set(s.pitch * Math.PI / 180, s.yaw * Math.PI / 180, 0, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); },
    settle: async (n) => { const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 15)); }, ready: async () => { while (o.done && !o.done()) await loop.settle(2); await loop.settle(60); },
    batch: async (n = 40) => { const all: number[] = [], next = (): void => { (renderer as unknown as { _nodes: { nodeFrame: { update(): void } } })._nodes.nodeFrame.update(); for (const f of loop.each) f(1 / 60); o.draw(1 / 60); }; await loop.ready(); loop.held = true; await done(); for (let i = 0; i < n; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) next(); await done(); all.push((performance.now() - t) / 10); } all.sort((x, y) => x - y); loop.held = false; return [all[0], all[Math.floor(n / 10)], all[n >> 1]].map((v) => +v.toFixed(2)); },
  };
  loop.aim(spots[ask.get('spot') ?? ''] ?? Object.values(spots)[0]);
  renderer.setAnimationLoop(() => { const t = performance.now(), dt = Math.min(0.05, (t - last) / 1000); last = t; if (!loop.held) loop.frame(dt); }); return loop;
}

export async function openStage(canvas: HTMLCanvasElement, ground: Ground, o: { clock?: number; weather?: 'rain' | 'dry' } = {}): Promise<Stage> {
  const ask = new URLSearchParams(location.search), without = new Set((ask.get('without') ?? '').split(',')), has = (what: string): boolean => !without.has(what);
  const phone = ask.has('phone'), renderer = await openRenderer(canvas, ask);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, 0.08, 600), { shape, spots } = ground, now = weather();
  const [scans, dirt, rooms, atlas] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id), phone), dirtPictures(), roomPictures(), boardAtlas(shape.boards)]);
  const air = new CityAir(renderer, scene, { solids: ground.solids, lamps: has('screens') ? ground.sources : ground.sources.slice(0, ground.first), districts: ground.districts, clock: Number(ask.get('hour') ?? o.clock ?? 20), weather: (ask.get('weather') ?? o.weather ?? 'rain') as 'rain', phone, without, floor: ground.wetAt ?? (() => 0) }), { mirror, haze } = air;
  Object.assign(now, air.weather());
  const add = (g: THREE.BufferGeometry, m: THREE.Material, shade = false): void => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.castShadow = mesh.receiveShadow = shade; scene.add(mesh); };
  add(shape.build(), scanMaterial(scans, dirt, now), true); add(ground.street.build(), scanMaterial(scans, dirt, now, mirror ? { mirror: mirror.read } : {}), true); const panes = shape.panes.length ? paneMaterial(rooms, dirt.noise, now) : null; if (panes) add(paneMesh(shape.panes), panes);
  if (shape.boards.length) add(boardMesh(shape.boards, atlas), boardMaterial(atlas, dirt.noise, now)); if (shape.bills.length) add(billMesh(shape.bills), await billMaterial(dirt.noise, now));
  const dark = darkPicture(renderer, scene, camera, { phone, haze: haze?.apply }); air.dress(dark);

  const loop = openLoop({ renderer, scene, camera, ask, spots, draw: (dt) => { air.follow(camera, dt); dark.render(); }, done: () => air.ready });
  const aim = loop.aim; loop.aim = (s) => { dark.hold(0); aim(s); };
  return Object.assign(loop, { air, dark, has, panes, out: (is: boolean) => dark.hold(is ? 1 : 0) });
}
/** a button under the picture; `act` gives its next words, or nothing */
export function button(into: HTMLElement, label: string, act: () => string | void): void { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { b.textContent = act() ?? b.textContent; }; into.append(b); }

// One small stage for all of the page: the city's own light, haze and dark picture, and everything drawn out of shared buffers
// (src/draw/shared.ts), as the game will. A place is a list of pieces; a piece that moves has a tick of its own.
import * as THREE from 'three/webgpu';
import { SharedMeshes } from '../../src/draw/shared';
import { darkPicture } from '../../src/look/dark';
import { CityAir } from '../../src/look/light/air';
import { HourLight } from '../../src/look/light/hour-light';
import { CityLight } from '../../src/look/light/light';
import { Haze } from '../../src/look/light/haze';
import { Mirror } from '../../src/look/light/mirror';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../src/look/parts/boards';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { Shape, type Lamp, type V3 } from '../../src/look/parts/shape';
import { dirtPictures, scanMaterial, weather } from '../../src/look/scans/material';
import { SCANS, Scans } from '../../src/look/scans/scans';

export interface Spot { eye: V3; at: V3; fov?: number }
/** a piece that swings or slides: where it stands at `seconds` */
export interface Mover { shape: Shape; at(seconds: number, into: THREE.Matrix4): void }
export interface Place {
  shapes: Record<string, Shape>; movers?: Mover[]; /** the level wet floor, which mirrors */ wet?: Shape; /** what stands in the way of light: low corner, high corner */ solids: readonly (readonly [V3, V3])[];
  spots: Record<string, Spot>; /** 0 to 24 */ hour?: number; haze?: boolean; /** how far the eye may open here */ exposure?: number; sky?: number; tick?(seconds: number): void;
}
export interface Stage { aim(s: Spot): void; settle(frames?: number): Promise<void>; info(): Record<string, unknown>; camera: THREE.PerspectiveCamera; frames(): number }

export async function openStage(canvas: HTMLCanvasElement, place: Place, ask: URLSearchParams): Promise<Stage> {
  const has = (what: string): boolean => !(ask.get('without') ?? '').split(',').includes(what);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .05, 400), all = [...Object.values(place.shapes), ...(place.movers ?? []).map((m) => m.shape)], boards = all.flatMap((s) => s.boards), lamps = Object.values(place.shapes).flatMap((s) => s.lamps) as Lamp[];
  const [scans, dirt, rooms, atlas] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id)), dirtPictures(), roomPictures(), boardAtlas(boards)]), now = weather();
  const solids = place.solids.map(([a, b]) => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: (b[0] - a[0]) / 2, hy: (b[1] - a[1]) / 2, hz: (b[2] - a[2]) / 2 }));
  // a street has the whole of the city's air (light/air.ts): hour, haze, rain and the wet floor's mirror. A room has the light alone
  const air = place.haze ? new CityAir(renderer, scene, { solids, lamps, clock: Number(ask.get('clock') ?? place.hour ?? 16.8), weather: has('rain') ? 'rain' : 'dry', without: new Set((ask.get('without') ?? '').split(',')) }) : null; if (air) Object.assign(now, air.weather());
  const light = air?.light ?? new CityLight(renderer, solids, lamps.map((l) => ({ ...l, circuit: 1 }))); if (!air) scene.add(light);
  const haze: Haze | null = air?.haze ?? null, hours = air?.hours ?? new HourLight(scene, light, null, 2048), mirror = air ? air.mirror : place.wet && has('mirror') ? new Mirror(scene) : null;
  if (mirror && !air) { light.mirrored = (p) => mirror.covers(p); mirror.lay(0); }
  const skin = scanMaterial(scans, dirt, now), pieces = new SharedMeshes(skin, { shadow: true, vertices: 400_000, indices: 900_000 }); scene.add(pieces.group);
  for (const [name, s] of Object.entries(place.shapes)) if (s.triangles) pieces.add(name, s.build(), new THREE.Matrix4());
  const m = new THREE.Matrix4(); (place.movers ?? []).forEach((v, i) => { v.at(0, m); pieces.add(`mover ${i}`, v.shape.build(), m); });
  const flat = (g: THREE.BufferGeometry, mat: THREE.Material): void => { const q = new SharedMeshes(mat, { vertices: 4096, indices: 8192, pieces: 4 }); q.add('all', g, new THREE.Matrix4()); scene.add(q.group); };
  const panes = all.flatMap((s) => s.panes), bills = all.flatMap((s) => s.bills);
  if (panes.length) flat(paneMesh(panes), paneMaterial(rooms, dirt.noise, now)); if (boards.length) flat(boardMesh(boards, atlas), boardMaterial(atlas, dirt.noise, now)); if (bills.length) flat(billMesh(bills), await billMaterial(dirt.noise, now));
  if (place.wet) { const mesh = new THREE.Mesh(place.wet.build(), scanMaterial(scans, dirt, now, mirror ? { mirror: mirror.read } : {})); mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); }
  const dark = darkPicture(renderer, scene, camera, { haze: haze?.apply }); dark.tone.exposure.value *= place.exposure ?? 1; if (air) air.dress(dark); else { hours.set(place.hour ?? 20); dark.tone.exposure.value = place.exposure ?? 1; }
  if (place.sky !== undefined) (light.sky.value as THREE.Color).multiplyScalar(place.sky);
  const size = (): void => { renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 1.5))); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  const aim = (s: Spot): void => { camera.fov = s.fov ?? 50; camera.position.set(...s.eye as [number, number, number]); camera.lookAt(...s.at as [number, number, number]); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
  let frames = 0, last = performance.now(), seconds = 0;
  renderer.setAnimationLoop(() => { const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; if (!ask.has('frozen')) seconds += dt; place.tick?.(seconds); (place.movers ?? []).forEach((v, i) => { v.at(seconds, m); pieces.move(`mover ${i}`, m); }); if (air) air.follow(camera, dt); else hours.follow(camera.position); if (place.movers?.length) hours.sun.shadow.needsUpdate = false; if (mirror && !air) mirror.time.value += dt; if (!air) light.follow(camera.position, dt); dark.render(); frames++; });
  const settle = async (n = 60): Promise<void> => { while (!light.grids.fine.low || light.grids.fine.busy || light.grids.coarse.busy) await new Promise((r) => setTimeout(r, 30)); const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 15)); };
  return { aim, settle, camera, frames: () => frames, info: () => ({ draws: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles, built: all.reduce((n, s) => n + s.triangles, 0), pieces: pieces.stats, lamps: lamps.length }) };
}

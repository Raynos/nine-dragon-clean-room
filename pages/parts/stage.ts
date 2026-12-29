// One small stage for all of the page: the city's own light, haze and dark picture, and everything drawn out of shared buffers
// (src/draw/shared.ts), as the game will. A place is a list of pieces; a piece that moves has a tick of its own.
import * as THREE from 'three/webgpu';
import { SharedMeshes } from '../../src/draw/shared';
import { darkPicture } from '../../src/look/dark';
import { inBackground } from '../../src/look/ready';
import { CityAir } from '../../src/look/light/air';
import { rockMaterial, rockSheets, type Rock } from '../../src/look/green/cliff';
import { goodsMaterial, goodsSheets } from '../../src/look/green/goods';
import { Green } from '../../src/look/green/green';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../../src/look/green/leaf-material';
import { toSun } from '../../src/look/light/hours';
import { HourLight } from '../../src/look/light/hour-light';
import { CityLight } from '../../src/look/light/light';
import { Haze } from '../../src/look/light/haze';
import { Mirror } from '../../src/look/light/mirror';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../src/look/parts/boards';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { Shape, type Lamp, type V3 } from '../../src/look/parts/shape';
import { WEATHER } from '../../src/look/light/storm';
import { dirtPictures, scanMaterial, weather } from '../../src/look/scans/material';
import { SCANS, Scans } from '../../src/look/scans/scans';

export interface Spot { eye: V3; at: V3; fov?: number }
/** a piece that swings or slides: where it stands at `seconds` */
export interface Mover {
  shape: Shape;
  at(seconds: number, into: THREE.Matrix4): void;
  /** The crowd poses the carrier after the previous picture. Keep the exact grip for the next draw. */
  follow?(send: (m: THREE.Matrix4) => void): () => void;
}
export interface Place {
  shapes: Record<string, Shape>; /** all that grows here (row L12), one mesh */ green?: Green; /** all washing, one mesh more */ cloth?: Green; /** all awnings, one mesh more */ awnings?: Green; /** all bare rock, one mesh more */ rock?: Rock; /** all fruit, leaves and fish for sale, one mesh more */ goods?: Green; movers?: Mover[]; /** the level wet floor, which mirrors */ wet?: Shape; /** what stands in the way of light: low corner, high corner */ solids: readonly (readonly [V3, V3])[];
  spots: Record<string, Spot>; /** 0 to 24 */ hour?: number; haze?: boolean; /** what of the air is left out here: 'rain,mirror' for a dry morning */ without?: string; /** the sunny street's film */ sunny?: boolean; /** how far the eye may open here */ exposure?: number; sky?: number; tick?(seconds: number): void; /** more of its own, once the light stands */ begin?(stage: Stage): Promise<void>;
}
export interface Stage { aim(s: Spot): void; settle(frames?: number): Promise<void>; alone(n: number): Promise<{ ms: number; low: number; high: number }>; info(): Record<string, unknown>; camera: THREE.PerspectiveCamera; frames(): number;
  /** for a page that puts its own things into this light: what they stand in, and what is run before each picture */ scene: THREE.Scene; renderer: THREE.WebGPURenderer; light: CityLight; hours: HourLight; each: ((dt: number) => void)[];
  /** the surfaces everything here wears, for more materials of the same kind */ surfaces: { scans: Scans; dirt: Awaited<ReturnType<typeof dirtPictures>>; now: ReturnType<typeof weather>; rooms: Awaited<ReturnType<typeof roomPictures>> };
  /** one picture by hand, `dt` seconds after the last: from the first on the page draws none by itself */ step(dt: number): Promise<void> }

export async function openStage(canvas: HTMLCanvasElement, place: Place, ask: URLSearchParams): Promise<Stage> {
  const without = `${ask.get('without') ?? ''},${place.without ?? ''}`.split(','), has = (what: string): boolean => !without.includes(what);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init(); const ready = inBackground(renderer);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, .05, 400), all = [...Object.values(place.shapes), ...(place.movers ?? []).map((m) => m.shape)], boards = all.flatMap((s) => s.boards), lamps = Object.values(place.shapes).flatMap((s) => s.lamps) as Lamp[];
  const [scans, dirt, rooms, atlas] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id)), dirtPictures(), roomPictures(), boardAtlas(boards)]), now = weather();
  const solids = place.solids.map(([a, b]) => ({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: (b[0] - a[0]) / 2, hy: (b[1] - a[1]) / 2, hz: (b[2] - a[2]) / 2 }));
  // a street has the whole of the city's air (light/air.ts): hour, haze, rain and the wet floor's mirror. A room has the light alone
  const air = place.haze ? new CityAir(renderer, scene, { solids, lamps, clock: Number(ask.get('clock') ?? place.hour ?? 16.8), weather: has('rain') ? 'rain' : 'dry', without: new Set(without) }) : null; if (air) Object.assign(now, air.weather());
  const light = air?.light ?? new CityLight(renderer, solids, lamps.map((l) => ({ ...l, circuit: 1 }))); if (!air) scene.add(light);
  const haze: Haze | null = air?.haze ?? null, hours = air?.hours ?? new HourLight(scene, light, null, 2048), mirror = air ? air.mirror : place.wet && has('mirror') ? new Mirror(scene) : null;
  if (mirror && !air) { light.mirrored = (p) => mirror.covers(p); mirror.lay(0); }
  const skin = scanMaterial(scans, dirt, now), pieces = new SharedMeshes(skin, { shadow: true, vertices: 400_000, indices: 900_000 }); scene.add(pieces.group);
  for (const [name, s] of Object.entries(place.shapes)) if (s.triangles) pieces.add(name, s.build(), new THREE.Matrix4());
  const blown: Leaves[] = [], grown = (g: Green, by: Leaves): void => { const mesh = new THREE.Mesh(g.build(), by.material); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); blown.push(by); };
  if (place.green?.triangles) grown(place.green, leafMaterial(await leafSheet(), { toSun: toSun(hours.hour), calm: place.rock ? 1 : 0 })); if (place.cloth?.triangles) grown(place.cloth, clothMaterial(await clothSheet(), { toSun: toSun(hours.hour) }));
  if (place.awnings?.triangles) grown(place.awnings, awningMaterial(await awningSheets(), { toSun: toSun(hours.hour), plain: ask.has('plain') }));
  if (place.goods?.triangles) { const mesh = new THREE.Mesh(place.goods.build(), goodsMaterial(await goodsSheets(), { plain: ask.has('plain') })); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); }
  if (place.rock?.triangles) { const mesh = new THREE.Mesh(place.rock.build(), rockMaterial(await rockSheets())); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); }
  const m = new THREE.Matrix4(); (place.movers ?? []).forEach((v, i) => { v.at(0, m); pieces.add(`mover ${i}`, v.shape.build(), m); });
  const flat = (g: THREE.BufferGeometry, mat: THREE.Material): void => { const q = new SharedMeshes(mat, { vertices: 4096, indices: 8192, pieces: 4 }); q.add('all', g, new THREE.Matrix4()); scene.add(q.group); };
  const panes = all.flatMap((s) => s.panes), bills = all.flatMap((s) => s.bills);
  if (panes.length) flat(paneMesh(panes), paneMaterial(rooms, dirt.noise, now)); if (boards.length) flat(boardMesh(boards, atlas), boardMaterial(atlas, dirt.noise, now)); if (bills.length) flat(billMesh(bills), await billMaterial(dirt.noise, now));
  if (place.wet) { const mesh = new THREE.Mesh(place.wet.build(), scanMaterial(scans, dirt, now, mirror ? { mirror: mirror.read } : {})); mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh); }
  const dark = darkPicture(renderer, scene, camera, { haze: haze?.apply }); dark.tone.exposure.value *= place.exposure ?? 1; if (air) air.dress(dark); else { hours.set(place.hour ?? 20); dark.tone.exposure.value = place.exposure ?? 1; }
  if (place.sunny) { const t = dark.tone; if (t.glow) { t.glow.value *= .45; t.glowFrom.value = 6; } t.corners.value *= .35; (t.shadow.value as THREE.Vector3).set(.98, 1, 1.05); (t.light.value as THREE.Vector3).set(1.01, 1, .97); }
  if (place.sky !== undefined) (light.sky.value as THREE.Color).multiplyScalar(place.sky);
  const size = (): void => { renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 1.5))); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  const aim = (s: Spot): void => { camera.fov = s.fov ?? 50; camera.position.set(...s.eye as [number, number, number]); camera.lookAt(...s.at as [number, number, number]); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
  let frames = 0, last = performance.now(), seconds = 0, byHand = false;
  const each: Stage['each'] = [];
  const draw = (by?: number): void => { const t = performance.now(), dt = by ?? Math.min(.05, (t - last) / 1000); last = t; if (!ask.has('frozen')) seconds += dt; for (const f of each) f(dt); place.tick?.(seconds); for (const b of blown) b.wind(air?.storm ?? { now: WEATHER.dry, gust: 1, time: seconds }); (place.movers ?? []).forEach((v, i) => { v.at(seconds, m); pieces.move(`mover ${i}`, m); }); if (air) air.follow(camera, dt); else hours.follow(camera.position); if (place.movers?.length) hours.sun.shadow.needsUpdate = false; if (mirror && !air) mirror.time.value += dt; if (!air) light.follow(camera.position, dt); dark.render(); frames++; }; const run = (): void => draw(); renderer.setAnimationLoop(run);
  // (while shaders are on their way, pieces are missing from the picture: the sun's shadow and the eye's first reading are taken again after it)
  const settle = async (n = 60): Promise<void> => { if (!byHand) { await ready.all(() => frames); hours.sun.shadow.needsUpdate = true; dark.anew(); } while (!light.grids.fine.low || light.grids.fine.busy || light.grids.coarse.busy) await new Promise((r) => setTimeout(r, 30)); const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 15)); };
  /** One picture at a time: draw it and wait until the chip says that it is done: the middle, a low and a high reading in ms */
  const alone = async (n: number): Promise<{ ms: number; low: number; high: number }> => {
    const queue = (renderer.backend as unknown as { device?: GPUDevice }).device?.queue; if (!queue) throw new Error('only WebGPU can say when a picture is done');
    await settle(40); const all: number[] = []; let waits = false;
    await new Promise<void>((done) => { void renderer.setAnimationLoop(() => { if (waits || all.length >= n) return; waits = true; const t = performance.now(); draw(); void queue.onSubmittedWorkDone().then(() => { waits = false; all.push(performance.now() - t); if (all.length >= n) done(); }); }); });
    renderer.setAnimationLoop(run); all.sort((a, b) => a - b); const at = (q: number): number => all[Math.floor((all.length - 1) * q)]; return { ms: at(.5), low: at(.1), high: at(.9) };
  };
  const step = async (dt: number): Promise<void> => { if (!byHand) { byHand = true; await renderer.setAnimationLoop(null); } renderer.info.reset(); draw(dt); await (renderer.backend as unknown as { device?: GPUDevice }).device?.queue.onSubmittedWorkDone(); };
  return { aim, settle, alone, step, surfaces: { scans, dirt, now, rooms }, scene, renderer, light, hours, each, camera, frames: () => frames, info: () => ({ draws: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles, built: all.reduce((n, s) => n + s.triangles, 0), pieces: pieces.stats, lamps: lamps.length, leaves: place.green?.leaves ?? 0, green: place.green?.triangles ?? 0, cloth: place.cloth?.triangles ?? 0, awnings: place.awnings?.triangles ?? 0, rock: place.rock?.triangles ?? 0, goods: place.goods?.triangles ?? 0 }) };
}

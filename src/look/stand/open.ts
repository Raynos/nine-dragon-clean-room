// Opens the test ground for the look in a page: surfaces, parts and light, each of which can be switched off to see what it
// brings and what it costs. ?spot=lane picks a camera, ?place=gorge the deep street, ?without=mirror,rain leaves things out.
//
// Another page may stand its own things on it: add them to `scene`, and put what must run before each picture in `ticks`.
import * as THREE from 'three/webgpu';
import { Scans, SCANS } from '../scans/scans';
import { dirtPictures, scanMaterial, weather } from '../scans/material';
import { Shape } from '../parts/shape';
import { paneMaterial, paneMesh, roomPictures } from '../parts/panes';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../parts/boards';
import { darkPicture } from '../dark';
import { SPOTS, WALL, lane, tower, wall, type Spot } from './street';
import { CityAir, solidsOf } from '../light/air';
import { toSun } from '../light/hours';
import { GORGE_BOXES, GORGE_SPOT, GORGE_STEAM, gorge } from './gorge';
import { goodsMaterial, goodsSheets } from '../green/goods';
import { SUNNY_BOXES, SUNNY_CLOCK, SUNNY_SPOT, SUNNY_STEAM, sunny } from './sunny';
import { clamp, mix, normalWorldGeometry, positionWorld, uniform, vec3 } from '../tsl';
import { steamMesh } from '../parts/steam';
import { Green } from '../green/green';
import { awningMaterial, awningSheets, clothMaterial, clothSheet, leafMaterial, leafSheet, type Leaves } from '../green/leaf-material';
import { Lamps, mist, rain, sky, streetMirror, surroundings } from './light';

export interface Stand { renderer: THREE.WebGPURenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
  /** called before every picture, with the seconds since the last one and since the start */
  ticks: ((dt: number, seconds: number) => void)[];
  /** see-through things: they must not write slopes or speeds */
  clear(m: THREE.Material): void;
  /** how the still shadows are drawn: `moving(true)` when something that throws a shadow moves. It costs a lot, see page.ts */
  moving(on: boolean): void; aim(s: Spot): void; settle(frames: number): Promise<void> }

/** `first` puts more into the street before the page says that it is ready, so that no photograph is taken without it. */
export async function openStand(canvas: HTMLCanvasElement, ask = new URLSearchParams(location.search), first?: (stand: Stand) => Promise<void>): Promise<Stand> {
  const without = new Set((ask.get('without') ?? '').split(',')), has = (what: string): boolean => !without.has(what);
  const place = ask.get('place') ?? 'lane', phone = ask.has('phone');
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = has('shadows'); renderer.shadowMap.type = THREE.PCFShadowMap;
  await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 500), shape = new Shape(), street = new Shape(), green = new Green(), linen = new Green(), sails = new Green(), wares = new Green(), day = place === 'sunny';
  scene.background = new THREE.Color(.05, .085, .15);
  const set = SCANS.find((s) => s.id === ask.get('set')) ?? SCANS[0], ground = set.kind === 'paving', rack = place === 'wall';
  if (place === 'gorge') gorge(shape, street); else if (day) sunny(shape, street, green, linen, sails, has('goods'), wares); else if (place === 'tower') tower(shape); else if (rack) wall(shape, set, ask.get('side') !== 'today'); else lane(shape, street);
  const [scans, dirt, rooms, atlas] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id), phone), dirtPictures(), roomPictures(), boardAtlas(shape.boards)]);
  // the city's own light on the deep street (?without=air: the plain one of this test ground, which the lane still has)
  const air = day || (place === 'gorge' && has('air')) ? new CityAir(renderer, scene, { solids: solidsOf(day ? SUNNY_BOXES : GORGE_BOXES), lamps: shape.lamps, clock: Number(ask.get('clock') ?? (day ? SUNNY_CLOCK : 16.8)), weather: has('rain') && !day ? 'rain' : 'dry', phone, without: new Set([...without, ...(day ? ['rain', 'mirror'] : [])].map((w) => ({ shadows: 'sun', lamps: 'near' })[w] ?? w)) }) : null;
  const now = weather(), mirror = air ? air.mirror : has('mirror') && (place === 'lane' || place === 'gorge') ? streetMirror(scene, 0) : null, fog = air ? null : mist();
  if (air) { Object.assign(now, air.weather()); scene.background = null; }
  const lamps = air ? null : new Lamps(renderer, scene, shape.lamps, has('lamps') ? 128 : 1);
  const light = air ? null : sky(scene, has('shadows'));
  if (rack && ask.get('side') === 'today') scene.add((await import('./today')).todaysWall(set, WALL.wide, WALL.tall, ground, shape.lamps));
  if (light && !has('shadows')) for (const l of light.spots) l.visible = false;
  // ?shared draws the same things out of shared buffers, as the game will
  const { SharedMeshes } = ask.has('shared') ? await import('../../draw/shared') : { SharedMeshes: null };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, shade = true, casts = shade): void => {
    if (SharedMeshes) { const all = new SharedMeshes(m, { shadow: casts }); all.add(m.name, g, new THREE.Matrix4()); scene.add(all.group); return; }
    const mesh = new THREE.Mesh(g, m); mesh.castShadow = casts; mesh.receiveShadow = shade; mesh.frustumCulled = false; scene.add(mesh); };
  add(shape.build(), scanMaterial(scans, dirt, now));
  if (street.triangles) add(street.build(), scanMaterial(scans, dirt, now, mirror ? { mirror: mirror.read } : {}));
  let leaves: Leaves | null = null, washing: Leaves | null = null, sail: Leaves | null = null;
  if (day && air) { const way = toSun(air.hours.hour);
    if (sails.triangles) { sail = awningMaterial(await awningSheets(), { toSun: way }); add(sails.build(), sail.material); }
    if (linen.triangles) { washing = clothMaterial(await clothSheet(), { toSun: way }); add(linen.build(), washing.material); }
    if (wares.triangles) add(wares.build(), goodsMaterial(await goodsSheets(), { calm: 1 }));
    if (green.triangles) { leaves = leafMaterial(await leafSheet(), { toSun: way, calm: 1.35 }); add(green.build(), leaves.material, true, false); } // (their shadows would break the one clear edge on the ground)
  }
  const above = day && air ? air.hours.hour : null, high = above && uniform(new THREE.Vector3(...above.zenith)), low = above && uniform(new THREE.Vector3(...above.skyline));
  add(paneMesh(shape.panes), paneMaterial(rooms, dirt.noise, now, high && low && air ? (way) => mix(low, high, clamp(way.y, 0, 1)).mul(air.light.grids.air(positionWorld.add(normalWorldGeometry.mul(.6))).sky) : undefined), false);
  if (shape.boards.length) add(boardMesh(shape.boards, atlas), boardMaterial(atlas, dirt.noise, day ? { ...now, dirt: now.dirt.mul(.35) as never } : now), false);
  if (shape.bills.length) add(billMesh(shape.bills), await billMaterial(dirt.noise, now), false);
  const wet = !air && has('rain') && !rack ? rain() : null; if (wet) scene.add(wet.mesh);
  const steam = has('steam') && (place === 'gorge' || day) ? steamMesh(day ? SUNNY_STEAM : GORGE_STEAM, shape.lamps, dirt.noise, air ? (p) => { const a = air.light.grids.air(p); const sky = air.light.sky.mul(a.sky.mul(.55).add(a.zenith.mul(.25))); return day && air.haze ? sky.add(vec3(air.haze.sunLight as never).mul(.11)) : sky; } : undefined, air ? (p) => air.power.at(p) : undefined) : null; if (steam) scene.add(steam.mesh);
  if (ask.has('crowd')) { const body = new THREE.CapsuleGeometry(.24, 1.2, 24, 80), crowd = new THREE.InstancedMesh(body, new THREE.MeshStandardNodeMaterial({ color: 0x1b1c20, roughness: .7 }), 48), m = new THREE.Matrix4(); for (let i = 0; i < 48; i++) crowd.setMatrixAt(i, m.makeTranslation(Math.sin(i * 7.3) * 2.6, .85, -4 - i * 1.3)); crowd.castShadow = true; scene.add(crowd); }
  const dark = darkPicture(renderer, scene, camera, { phone, shade: has('shade'), glow: has('glow'), grade: has('grade'), steady: has('steady'), haze: has('haze') ? air ? air.haze?.apply : fog!.apply : undefined });
  // the sun wants another film than the deep: open shade, honest colours, no dark corners
  // (and hardly a glow: in the sun it was a grey veil over the whole street, blacks at 32 of 255 where the target has 21)
  if (day) { const t = dark.tone; t.exposure.value *= 1.044; if (t.glow) { t.glow.value *= .75; t.glowFrom.value = 6; } t.contrast.value *= .638; t.saturation.value *= 1.22; t.corners.value *= .35; (t.shadow.value as THREE.Vector3).set(.92, 1, 1.19); (t.light.value as THREE.Vector3).set(1.02, .995, 1.02); }
  air?.dress(dark);
  // (house behind house across the drop: each paler than the one before it)
  if (day && air?.haze) (air.haze.clear.value as THREE.Vector2).set(66, 190);
  // one hard sun: its edge on the ground is a hand wide
  if (day && air && !phone) { air.hours.sun.shadow.mapSize.setScalar(4096); air.hours.sun.shadow.radius = 1; }
  for (const clear of [wet, steam]) if (clear) dark.clear(clear.mesh.material as THREE.Material);

  const fixed = ask.get('size')?.split('x').map(Number);
  const size = (): void => { const [w, h] = fixed ?? [innerWidth, innerHeight]; renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 1.5))); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);
  const aim = (s: Spot): void => { camera.fov = s.fov ?? 60; camera.position.set(...s.eye as [number, number, number]); camera.rotation.set(s.pitch * Math.PI / 180, s.yaw * Math.PI / 180, 0, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); if (!air) { scene.environment = surroundings(renderer, shape.lamps, camera.position); scene.environmentIntensity = .55; } };
  if (place === 'gorge' && fog && light) { fog.open(); light.fill.intensity = .42; light.slit.intensity = .12; scene.background = new THREE.Color(1.1, 1.45, 1.85); }
  aim(place === 'gorge' ? GORGE_SPOT : day ? SUNNY_SPOT : rack ? WALL.spot(Number(ask.get('from') ?? 1), ground) : SPOTS[ask.get('spot') ?? (place === 'tower' ? 'tower' : 'lane')]);
  let reading: (() => void) | null = null;
  let moving = true, last = performance.now(), frames = 0, busy: number[] | null = null;
  const ticks: Stand['ticks'] = []; let seconds = 0;
  const draw = (): void => { const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; seconds += dt; for (const f of ticks) f(dt, seconds); if (moving) for (const m of [wet, steam]) if (m) m.time.value += dt; lamps?.follow(camera.position); fog?.follow(camera, shape.lamps); air?.follow(camera, dt); if (air) { leaves?.wind(air.storm); washing?.wind(air.storm); sail?.wind(air.storm); } dark.render(); frames++; busy?.push(performance.now() - t); if (reading) reading(); };
  renderer.setAnimationLoop(draw);
  const settle = async (n: number): Promise<void> => { const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 15)); };
  /** the chip's own clock over `n` frames: the middle reading, drawing and light grid together */
  const time = async (n: number): Promise<{ ms: number; low: number; high: number }> => {
    const all: number[] = []; let busy = false, since = 0;
    await settle(40);
    await new Promise<void>((done) => { reading = () => { if (busy) return; busy = true; const drawn = frames - since; since = frames; void Promise.all([renderer.resolveTimestampsAsync('render'), renderer.resolveTimestampsAsync('compute')]).then(([a, b]) => { busy = false; if (a && drawn < frames) all.push(((a ?? 0) + (b ?? 0)) / drawn); if (all.length >= n) { reading = null; done(); } }); }; });
    all.sort((a, b) => a - b); const at = (q: number): number => all[Math.floor((all.length - 1) * q)];
    return { ms: at(.5), low: at(.1), high: at(.9) };
  };
  /** One picture at a time: draw it, and wait until the chip says that it is done. The chip works on several passes at once, so
   *  the times of its passes, added up, count the same moment more than once. This does not. The processor's share is in it.
   *  The loop must go on: without it three.js counts no frames, and then draws only the last pass again. */
  const alone = async (n: number): Promise<{ ms: number; low: number; high: number }> => {
    const queue = (renderer.backend as unknown as { device?: GPUDevice }).device?.queue; if (!queue) throw new Error('only WebGPU can say when a picture is done');
    await settle(40); const all: number[] = []; let waits = true; void queue.onSubmittedWorkDone().then(() => { waits = false; });
    await new Promise<void>((done) => { void renderer.setAnimationLoop(() => { if (waits || all.length >= n) return; waits = true; const t = performance.now(); draw(); void queue.onSubmittedWorkDone().then(() => { waits = false; all.push(performance.now() - t); if (all.length >= n) done(); }); }); });
    renderer.setAnimationLoop(draw); all.sort((a, b) => a - b); const at = (q: number): number => all[Math.floor((all.length - 1) * q)];
    return { ms: at(.5), low: at(.1), high: at(.9) };
  };
  /** what one whole frame asks of the machine: every draw and triangle of every pass, and the processor's time for it */
  const frame = async (n: number): Promise<{ draws: number; triangles: number; processor: number; worst: number }> => {
    const { info } = renderer; info.autoReset = false; await settle(1); info.reset(); const from = frames; await settle(10); const k = frames - from, draws = info.render.drawCalls / k, triangles = info.render.triangles / k; info.autoReset = true;
    busy = []; await settle(n); const all = busy.sort((a, b) => a - b); busy = null;
    return { draws, triangles, processor: all[Math.floor(all.length / 2)], worst: all[Math.floor(all.length * .95)] };
  };
  const all: Record<string, Spot> = day ? { sunny: SUNNY_SPOT } : { ...SPOTS, gorge: GORGE_SPOT };
  Object.assign(window, { THREE, __stand: { renderer, scene, camera, dark, now, air, lamps, light, shape, scans, fog, settle, time, alone, frame, info: () => ({ draws: renderer.info.render.drawCalls, triangles: shape.triangles + street.triangles, lamps: shape.lamps.length, panes: shape.panes.length, scans: scans.bytes }) },
    __camera: { spots: Object.keys(all), hold: async (s: Spot) => { aim(s); await settle(90); }, go: async (name: string) => { aim(all[name]); await settle(90); }, freeze: (still: boolean) => { moving = !still; } } });
  // nothing here moves, so its shadows are drawn once. Else they are drawn anew for the eye and again for the mirror
  const shadows = (on: boolean): void => { if (light) for (const l of [light.slit, ...light.spots]) { l.shadow.autoUpdate = on; l.shadow.needsUpdate = true; } };
  shadows(ask.has('crowd'));
  const stand: Stand = { renderer, scene, camera, ticks, clear: (m) => dark.clear(m), moving: shadows, aim, settle };
  await first?.(stand);
  // (the light of far walls is worked out over some frames)
  if (air) { for (let i = 0; !air.ready; i++) { if (i > 600) throw new Error('the light grids were never written'); await settle(5); } await settle(60); }
  await settle(30); document.body.dataset.ready = 'yes';
  return stand;
}

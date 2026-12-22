// The test page for light (rows L5 to L9). ?spot=01 picks a camera, ?without=near,haze leaves things out, ?still hides the words.
import * as THREE from 'three/webgpu';
import { Scans, SCANS } from '../../src/look/scans/scans';
import { dirtPictures, scanMaterial, weather } from '../../src/look/scans/material';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { billMaterial, billMesh, boardAtlas, boardMaterial, boardMesh } from '../../src/look/parts/boards';
import { darkPicture } from '../../src/look/dark';
import { CityAir } from '../../src/look/light/air';
import { cutGround, gorgeGround, laneGround, type Spot } from './grounds';
import { gorgePeople } from '../../src/crowd/gorge';
import { steamMesh } from '../../src/look/parts/steam';
import { GORGE_BOXES, GORGE_STEAM } from '../../src/look/stand/gorge';
import { rtt } from 'three/tsl';
import { vec3, vec4 } from '../../src/look/tsl';
import { cut, hazeCost, shimmer, walk } from './check';
import { dry } from './roofs';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const ask = new URLSearchParams(location.search), without = new Set((ask.get('without') ?? '').split(',')), has = (what: string): boolean => !without.has(what);
const say = document.querySelector<HTMLElement>('#say')!, canvas = document.querySelector<HTMLCanvasElement>('#gl')!;
if (ask.has('still')) document.body.classList.add('still');

async function open(): Promise<void> {
  const phone = ask.has('phone'), renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time'), forceWebGL: ask.get('gl') === '1' });
  renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .08, 600), t0 = performance.now(), ground = ({ lane: laneGround, gorge: gorgeGround } as Record<string, typeof cutGround>)[ask.get('place') ?? '']?.() ?? cutGround(), { shape, spots } = ground, now = weather();
  const [scans, dirt, rooms, atlas] = await Promise.all([Scans.load(renderer, SCANS.map((s) => s.id), phone), dirtPictures(), roomPictures(), boardAtlas(shape.boards)]);
  const air = new CityAir(renderer, scene, { solids: ground.solids, lamps: ground.sources, districts: ground.districts, hands: ground.hands, clock: Number(ask.get('hour') ?? 17.6), weather: (ask.get('weather') ?? 'rain') as 'rain', phone, without, floor: (y) => ground.wetAt(y) });
  const { light, haze, hours, power, storm, rain, mirror } = air; light.near.sudden = light.grids.fine.leaps = ask.has('broken');
  Object.assign(now, air.weather());
  const add = (g: THREE.BufferGeometry, m: THREE.Material, shade = false): THREE.Mesh => { const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.castShadow = mesh.receiveShadow = shade; scene.add(mesh); return mesh; };
  add(shape.build(), scanMaterial(scans, dirt, now), true); const floor = scanMaterial(scans, dirt, now, mirror ? { mirror: mirror.read } : {}); mirror?.wears(floor); add(ground.street.build(), floor, true); add(paneMesh(shape.panes), paneMaterial(rooms, dirt.noise, now));
  if (shape.boards.length) add(boardMesh(shape.boards, atlas), boardMaterial(atlas, dirt.noise, now));
  if (shape.bills.length) add(billMesh(shape.bills), await billMaterial(dirt.noise, now));
  if (ground.water) { const { wide, long, y } = ground.water, water = new THREE.Mesh(new THREE.PlaneGeometry(wide, long + 8).rotateX(-Math.PI / 2).translate(wide / 2, 0, -long / 2 + 4), mirror && rain ? mirror.water(light.grids, (p) => rain.falls(p)) : new THREE.MeshBasicNodeMaterial({ color: 0x020304 })); water.position.y = y; scene.add(water); }
  const dark = darkPicture(renderer, scene, camera, { phone, shade: has('shade'), glow: has('glow'), grade: has('grade'), steady: has('steady'), haze: haze?.apply });
  air.dress(dark, true);
  // the look rows' people and steam, on their street
  const deep = ask.get('place') === 'gorge', steam = deep && has('steam') ? steamMesh(GORGE_STEAM, shape.lamps, dirt.noise, (p: Any) => { const a = light.grids.air(p); return (light.sky as Any).mul(a.sky.mul(.55).add(a.zenith.mul(.25))); }, (p: Any) => power.at(p)) : null; if (steam) { scene.add(steam.mesh); dark.clear(steam.mesh.material as THREE.Material); }
  const people = deep && has('people') ? await gorgePeople(scene, camera, { boxes: GORGE_BOXES, power: now.power }) : null; for (const m of people?.clear ?? []) dark.clear(m); let seconds = 0;

  const size = (): void => { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 1.5))); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);
  const aim = (s: Spot): void => { camera.fov = s.fov ?? 60; camera.position.set(...s.eye as [number, number, number]); camera.rotation.set(s.pitch * Math.PI / 180, s.yaw * Math.PI / 180, 0, 'YXZ'); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); };
  aim(spots[ask.get('spot') ?? Object.keys(spots)[0]]);
  let last = performance.now(), frames = 0, step = null as ((dt: number) => void) | null;
  const own: number[] = []; let stands = false;
  const loop = (): void => { const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); last = t; step?.(dt); seconds += dt; people?.frame(dt, seconds); if (steam) steam.time.value += dt; air.follow(camera, dt); dark.render(); frames++; own.push(performance.now() - t); if (own.length > 600) own.shift(); };
  renderer.setAnimationLoop(loop);
  const settle = async (n: number): Promise<void> => { const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 15)); };
  const ready = async (): Promise<void> => { while (!light.grids.fine.low || light.grids.fine.busy || light.grids.coarse.busy) await settle(2); await settle(60); };
  /** Draw outside the loop. Only the loop counts frames, and three draws a scene once a frame: without this the next picture is the last one. */
  const again = (): void => { (renderer as unknown as { _nodes: { nodeFrame: { update(): void } } })._nodes.nodeFrame.update(); dark.render(); };
  /** ms a frame when ten are drawn in a row and waited for: the quickest, and the 1 in 10, of `n` tries. Others share the chip
   *  and can only add to it, so the quickest is the one to read. It holds the processor's share too when that is the longer. */
  const batch = async (n = 60): Promise<number[]> => { const all: number[] = [], done = (): Promise<unknown> => (renderer.backend as unknown as { device: { queue: { onSubmittedWorkDone(): Promise<void> } } }).device.queue.onSubmittedWorkDone(); await ready(); renderer.setAnimationLoop(null); await done();
    for (let i = 0; i < n; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) { haze?.follow(camera, .016); light.follow(camera.position, .016); again(); } await done(); all.push((performance.now() - t) / 10); } all.sort((x, y) => x - y); renderer.setAnimationLoop(loop); return [all[0], all[Math.floor(n / 10)], all[n >> 1]].map((v) => +v.toFixed(2)); };
  Object.assign(window, { THREE, __light: { renderer, scene, camera, dark, now, light, haze, hours, power, storm, rain, mirror, shape, ground, settle, ready, own, batch, air, walk: async (metres?: number) => { await ready(); renderer.setAnimationLoop(null); const z = camera.position.z, eye = camera.position.clone(); dark.tone.eye.value = 0; dark.tone.grain.value = 0;
      return walk({ canvas, stand: (m) => { camera.position.z = z - m; camera.updateMatrixWorld(true); hours.follow(camera.position); }, shine: (m) => { eye.z = z - m; light.follow(eye, 1 / 60); }, draw: again }, metres).finally(() => renderer.setAnimationLoop(loop)); },
    /** nothing moves but the noise and the smoothing: for comparing two pictures of one place. `go` lets it run on */
    still: async (n = 160) => { if (!stands) await ready(); stands = true; renderer.setAnimationLoop(null); dark.tone.grain.value = 0; dark.hold(1); for (let i = 0; i < n; i++) { haze?.follow(camera, 0); again(); if (i % 4 === 3) await new Promise((r) => requestAnimationFrame(r)); } },
    go: () => { stands = false; renderer.setAnimationLoop(loop); },
    /** is there rain under a roof? `skew` spoils the check */
    dry: async (wide?: [number, number, number], skew?: number) => { await ready(); if (!rain) throw new Error('no rain on this page'); return dry(renderer, rain, camera.position, ground.solids, wide, skew); },
    /** throw the switch of this ground's first district, and count: middle, 1 in 20 and worst */
    cut: async (on = false) => { await ready(); return cut({ canvas, own, again, turn: () => power.turn(ground.districts[0].id, on), seconds: 6.1 }); },
    /** ms of the chip for the haze alone at this page's size, as it is and in cheaper ways */
    hazeCost: async (many?: number, tries?: number) => { await ready(); if (!haze) throw new Error('no haze on this page'); renderer.setAnimationLoop(null);
      // (every new frame would draw the whole scene once more for its depth: the last one drawn will do)
      const own2 = dark.scenePass as Any, draws = own2.updateBefore; own2.updateBefore = () => undefined;
      const own = (haze as Any).o, depth = dark.scenePass.getTextureNode('depth'), full = { depthBuffer: false } as never, way = (o: object): Any => { (haze as Any).o = { ...own, ...o }; try { return rtt(vec4(haze.apply(vec3(.2), depth), 1), null as never, null as never, full); } finally { (haze as Any).o = own; } };
      return hazeCost(renderer, rtt(vec4(vec3(.2), 1), null as never, null as never, full), { 'as it is, 32 steps': way({ steps: 32 }), '16 steps': way({ steps: 16 }), '12 steps': way({ steps: 12 }), '32 steps, old join': way({ steps: 32, old: true }), 'join and one step': way({ steps: 1 }), '64 steps': way({ steps: 64 }) }, many, tries).finally(() => { own2.updateBefore = draws; renderer.setAnimationLoop(loop); }); },
    /** walk on at `pace` m/s for so long and look for flicker in one part of the picture; grain off. `spoil` puts a fault in, for the control */
    shimmer: async (seconds = 10, pace = 1.4, where: [number, number, number, number] = [.46, .2, .1, .1], spoil?: (i: number) => void) => { await ready(); renderer.setAnimationLoop(null); const z = camera.position.z; dark.tone.grain.value = 0;
      return shimmer({ canvas, step: (i) => { camera.position.z = z - i * pace / 60; camera.updateMatrixWorld(true); air.follow(camera, 1 / 60); spoil?.(i); }, draw: again }, seconds * 60, where).finally(() => { camera.position.z = z; renderer.setAnimationLoop(loop); }); },
    info: () => ({ draws: renderer.info.render.drawCalls, triangles: shape.triangles, lamps: light.lamps.length, solids: ground.solids.length, dropped: light.near.dropped, edge: light.near.edge.value, took: light.took, mb: light.grids.bytes / 1e6, roofs: rain?.took, built: Math.round(built) }) },
    __camera: { spots: Object.keys(spots), hold: async (s: Spot) => { aim(s); await ready(); }, go: async (name: string) => { aim(spots[name]); await ready(); } } });
  const built = performance.now() - t0;
  say.innerHTML = Object.keys(spots).map((k) => `<a href="?spot=${k}">${k}</a>`).join('');
  await ready(); document.body.dataset.ready = 'yes';
}
open().catch((e: Error) => { say.textContent = `This page could not start: ${e.message}`; console.error(e); });

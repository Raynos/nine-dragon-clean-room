// The light of the first mission on test ground: a plain steel car in the rides' gorge, and a small market hall. Not the mission:
// its places come from others. ?place=car|market, ?k=0 to 1 for the dusk, ?gone= metres, ?go lets it all run.
import * as THREE from 'three/webgpu';
import { Shape, type Paint, type V3 } from '../../src/look/parts/shape';
import { awning, lantern, neonSign, PINK, RED, ROOMS_ALL, shop, TEAL, WARM } from './one-parts';
import { paneMaterial, paneMesh, roomPictures } from '../../src/look/parts/panes';
import { dirtPictures, scanMaterial } from '../../src/look/scans/material';
import { SCANS, Scans } from '../../src/look/scans/scans';
import { CableGorge } from '../../src/rides/cable-gorge';
import { CableLook } from '../../src/rides/cable-look';
import { oneLight } from '../../src/look/light/one';

const ask = new URLSearchParams(location.search), canvas = document.querySelector<HTMLCanvasElement>('#gl')!, say = document.querySelector<HTMLElement>('#say')!, car = ask.get('place') !== 'market';
if (ask.has('still')) document.body.classList.add('still');
type Box = { x: number; y: number; z: number; hx: number; hy: number; hz: number };

async function open(): Promise<void> {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, trackTimestamp: ask.has('time') }); renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; await renderer.init();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, 1, .08, 420), s = new Shape(), wet = new Shape(), solids: Box[] = [];
  const block = (a: V3, b: V3, paint: Paint, o = {}): void => { s.box(a, b, paint, o); solids.push({ x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2, hx: (b[0] - a[0]) / 2, hy: (b[1] - a[1]) / 2, hz: (b[2] - a[2]) / 2 }); };
  const red: Paint = { scan: 'metal-sheet', tint: [.7, .12, .1], wet: 1, grime: .7 }, steel: Paint = { scan: 'metal-sheet', tint: [.5, .47, .44], wet: 1, grime: .5 };
  if (car) { block([-2.6, 0, -7.5], [2.6, 2.86, 7.5], red); wet.quad([-2.6, 2.9, 7.5], [2.6, 2.9, 7.5], [2.6, 2.9, -7.5], [-2.6, 2.9, -7.5], steel); for (const x of [-2.6, 2.5]) s.box([x, 2.86, -7.5], [x + .1, 2.98, 7.5], red); for (const x of [-2.61, 2.61]) for (let z = -6; z < 6; z += 1.6) s.lamp({ at: [x * 1.2, 1.6, z], colour: WARM, power: 3, reach: 4, kind: 'room' }); }
  else {
    const wall: Paint = { scan: 'concrete-stained', tint: [.8, .82, .86], wet: .6, grime: .9 }; block([-9, 0, -34], [-8, 7, 8], wall); block([8, 0, -34], [9, 7, 8], wall); block([-9, 7, -34], [9, 7.4, 8], wall); block([-9, 0, -35], [9, 7, -34], wall); wet.quad([-8, 0, 8], [8, 0, 8], [8, 0, -34], [-8, 0, -34], { scan: 'paving-slabs', tint: [.62, .62, .66], wet: 1, grime: .5 });
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) s.at([side * 7.9, 0, -2 - i * 4], side < 0 ? 90 : -90, () => { shop(s, { wide: 3.3, high: 2.7, room: ROOMS_ALL[(i * 3 + (side > 0 ? 1 : 0)) % ROOMS_ALL.length]!, stools: i % 2 ? 3 : 0 }); awning(s, { wide: 3.5, out: 1.4, drop: .4, tint: i % 2 ? [.8, .22, .18] : [.4, .5, .42] }); for (const x of [-1.1, 1.1]) s.at([x, 2.3, 1.5], 0, () => lantern(s, { size: .2 })); });
    s.at([0, 4.4, -16], 0, () => neonSign(s, '夜市', { size: 1.7, colour: RED, edge: PINK, both: true })); s.at([-5.4, 3.6, -9], 90, () => neonSign(s, '茶館', { size: .8, colour: TEAL, edge: TEAL, upright: true, both: true })); s.at([5.2, 3.6, -22], 90, () => neonSign(s, '海鮮', { size: .9, colour: PINK, edge: RED, upright: true, both: true }));
  }
  const look = car ? new CableLook() : null, gorge = look ? new CableGorge(look) : undefined; if (gorge) scene.add(gorge.group);
  const light = await oneLight(renderer, scene, camera, { place: car ? 'car' : 'market', solids, lamps: s.lamps, wet: car ? 2.9 : 0, gorge, roof: look?.air, bulb: car ? undefined : [2.2, 2.6, -6] });
  const [scans, dirt, rooms] = await Promise.all([Scans.load(renderer, SCANS.map((q) => q.id), false), dirtPictures(), roomPictures()]), add = (g: THREE.BufferGeometry, m: THREE.Material): void => { const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; scene.add(q); };
  const floor = scanMaterial(scans, dirt, light.now, light.mirror ? { mirror: light.mirror } : {}); light.air.mirror?.wears(floor); add(s.build(), scanMaterial(scans, dirt, light.now)); add(wet.build(), floor); if (s.panes.length) add(paneMesh(s.panes), paneMaterial(rooms, dirt.noise, light.now));
  const eye = (ask.get('eye') ?? (car ? '1.1,4.7,-6.6' : '0,1.65,3')).split(',').map(Number) as [number, number, number]; camera.position.set(...eye); camera.rotation.set(Number(ask.get('pitch') ?? (car ? -9 : 0)) * Math.PI / 180, Number(ask.get('yaw') ?? (car ? 172 : 0)) * Math.PI / 180, 0, 'YXZ');
  const size = (): void => { renderer.setPixelRatio(Number(ask.get('ratio') ?? Math.min(devicePixelRatio, 1.5))); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }; size(); addEventListener('resize', size);
  let k = Number(ask.get('k') ?? .5), gone = Number(ask.get('gone') ?? 60), last = performance.now(), frames = 0; const own: number[] = [], gap: number[] = [], run = ask.has('go');
  const loop = (): void => { const t = performance.now(), dt = Math.min(.05, (t - last) / 1000); gap.push(t - last); last = t; if (run) { gone += 4 * dt; k = Math.min(1, k + dt / 360); } light.dusk(k); gorge?.update(dt, { gone }); light.frame(dt); light.render(); frames++; own.push(performance.now() - t); };
  renderer.setAnimationLoop(loop);
  const settle = async (n: number): Promise<void> => { const to = frames + n; while (frames < to) await new Promise((r) => setTimeout(r, 15)); };
  Object.assign(window, { THREE, __one: { light, renderer, scene, camera, own, gap, settle, at: async (v: number, m = gone) => { k = v; gone = m; await settle(150); }, info: () => ({ draws: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles }) } });
  while (!light.ready) await settle(3); await settle(90); say.textContent = ''; document.body.dataset.ready = 'yes';
}
open().catch((e: unknown) => { say.textContent = String(e); console.error(e); });

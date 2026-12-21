// `?place=taiping-ward`: one District by hand, on its own, to walk through (docs/v2/CITY-DESIGN.md).
//   &shot=03-noodle-court   one of its fixed pictures: no hero control, nothing written on the screen
//   &at=x,y,z               start there        &holds=1   show the hook's holds in a picture too
//   &alone=1                without the plain blocks of the rest of the city
import * as THREE from 'three/webgpu';
import { color, mix, positionWorldDirection, smoothstep } from 'three/tsl';
import { SpringCamera } from '../actors/camera';
import { Mover } from '../actors/mover';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rescue } from '../core/rescue';
import { Rides } from '../core/rides';
import { damp } from '../core/rng';
import { livePanel } from '../dev/live';
import { M } from '../metrics';
import { FrameGovernor, TickClock } from '../render/frames';
import { fullRatio, type Tier } from '../render/tier';
import { View, type Lens } from '../render/view';
import { touchControls } from '../ui/touch';
import { LIT, type Build, type Part, type Span } from './build';
import { courier, Grey } from './grey';
import { daylight, SUN, type Under } from './light';
import { Massing, massing as plainBlocks } from './massing';
import type { Shot } from './taiping-ward/cameras';

interface Entry { name: string; build: () => Build; spawn: { x: number; y: number; z: number }; shots: Record<string, Shot>; /** where its sunlight's shadows are drawn, how far each way; where its light is gathered */ sun?: { mid: [number, number, number]; half: number }; within?: readonly Span[]; /** a place in the dark */ under?: Under; /** start looking north, not west */ north?: boolean; /** Districts next door that are drawn with it */ beside?: string[] }
const PLACES: Record<string, () => Promise<Entry>> = {
  'taiping-ward': async () => { const [l, c] = await Promise.all([import('./taiping-ward/layout'), import('./taiping-ward/cameras')]); const [x, y, z] = l.place.spawn.at; return { name: 'Taiping Ward', north: true, build: () => l.buildTaiping({ people: new URLSearchParams(location.search).get('people') !== '0' }), spawn: { x, y, z }, shots: c.SHOTS, sun: { mid: [-80, 208, 70], half: 78 } }; },
  'dragon-gate-square': async () => { const [l, p, c, t] = await Promise.all([import('./dragon-gate-square/layout'), import('./dragon-gate-square/plan'), import('./dragon-gate-square/cameras'), import('./through-tower-station/layout')]), [x, y, z] = l.place.spawn.at; return { name: l.place.name, beside: ['through-tower-station'], build: () => { const people = new URLSearchParams(location.search).get('people') !== '0', b = l.buildSquare(people); for (const q of t.buildStation({ train: true, people }).parts) b.parts.push(q); return b; }, spawn: { x, y: y + 0.1, z }, shots: c.SHOTS, sun: { mid: [112, 264, 0], half: 150 }, within: p.LIGHT }; },
  'through-tower-station': async () => { const [l, c] = await Promise.all([import('./through-tower-station/layout'), import('./through-tower-station/cameras')]); return { name: l.place.name, build: () => l.buildStation({ train: true, people: new URLSearchParams(location.search).get('people') !== '0' }), spawn: l.SPAWN, shots: c.SHOTS, sun: { mid: [16, 275, -142], half: 112 }, north: true }; },
  'eighteen-steps': async () => { const [l, c] = await Promise.all([import('./eighteen-steps/layout'), import('./eighteen-steps/cameras')]), [x, y, z] = l.place.spawn.at; return { name: l.place.name, north: true, build: () => l.buildSteps({ people: new URLSearchParams(location.search).get('people') !== '0' }), spawn: { x, y: y + 0.1, z }, shots: c.SHOTS, sun: { mid: [-40, 236, 178], half: 84 } }; },
  'dragon-vein': async () => { const [l, c, t, m] = await Promise.all([import('./dragon-vein/layout'), import('./dragon-vein/cameras'), import('./taiping-ward/layout'), import('./west-market/layout')]), [x, y, z] = l.place.spawn.at; return { name: l.place.name, north: true, beside: ['taiping-ward', 'west-market'], build: () => { const people = new URLSearchParams(location.search).get('people') !== '0', b = l.buildVein({ people }); for (const o of [t.buildTaiping({ people }), m.buildMarket({ train: true, people })]) { o.openTo(['dragon-vein', 'taiping-ward', 'west-market']); for (const p of o.parts) b.parts.push(p); } return b; }, spawn: { x, y: y + 0.1, z }, shots: c.SHOTS, sun: { mid: [-145, 222, 0], half: 80 }, within: [[-202, -68], [180, 268], [-34, 46]], under: l.UNDER }; },
  'west-market': async () => { const [l, c, q] = await Promise.all([import('./west-market/layout'), import('./west-market/cameras'), import('./dragon-gate-square/layout')]), [x, y, z] = l.place.spawn.at; return { name: l.place.name, beside: ['dragon-gate-square', 'through-tower-station'], build: () => { const people = new URLSearchParams(location.search).get('people') !== '0', b = l.buildMarket({ train: true, people }), s = q.buildSquare(people); s.openTo(['west-market']); for (const p of s.parts) b.parts.push(p); return b; }, spawn: { x, y: y + 0.1, z }, shots: c.SHOTS, sun: { mid: [-150, 268, 36], half: 130 } }; },
};

/** in a blackout: the few windows with a candle in them */
const candle = (p: Part): boolean => p.shade === 'warm' && Math.sin(p.x * 91 + p.y * 37 + p.z * 53) > 0.9;

export async function bootPlace(tier: Tier, q: URLSearchParams): Promise<void> {
  const id = q.get('place')!, load = PLACES[id], tag = document.getElementById('tag')!, canvas = document.getElementById('gl') as HTMLCanvasElement;
  if (!load) throw new Error(`no place ${id}; there is ${Object.keys(PLACES).join(', ')}`);
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
  renderer.shadowMap.enabled = true;
  const [phys, place0] = await Promise.all([Physics.create(), load(), renderer.init()]);
  const built = place0.build(), from = q.get('at')?.split(',').map(Number), spawn = from?.length === 3 && from.every(Number.isFinite) ? { x: from[0], y: from[1], z: from[2] } : place0.spawn;
  const geo = built.geo(spawn), place = new Place(phys, geo), rides = new Rides(phys, []);
  let shot: Shot | undefined = place0.shots[q.get('shot') ?? ''];
  const view = new View(renderer, tier, { ...geo, solids: [], anchors: shot && q.get('holds') !== '1' ? [] : geo.anchors }, rides);
  const dark = shot?.dark ?? false, light = daylight(built.parts, dark ? (p) => (p.shade === 'glow' ? 0.8 : candle(p) ? 1 : 0) : undefined, place0.within, place0.under);
  const grey = new Grey(dark ? built.parts.map((p) => (LIT.has(p.shade) && p.shade !== 'glow' && !candle(p) ? { ...p, shade: 'dark' as const } : p)) : built.parts, light);
  view.scene.add(grey.group);
  // the rest of the city past this District's edge, as plain blocks (places/massing.ts); &alone=1 leaves them out
  const massing = q.get('alone') === '1' ? null : new Massing({ built: [id, ...(place0.beside ?? [])] });
  if (massing) view.scene.add(massing.group);
  // the sky: pale at the edges, blue overhead; a little of it in the distance
  const high = new THREE.Color(0x5f9fd8), low = new THREE.Color(0xcfe0ea);
  (view.scene as any).backgroundNode = mix(color(low), color(high), smoothstep(-0.05, 0.75, positionWorldDirection.y));
  view.scene.fog = new THREE.Fog(0xc4d6e2, 150, 1400); view.camera.far = 1500;
  view.sun.visible = view.fill.visible = false;
  // one sun that stands still, and one shadow picture of everything, drawn once
  const sun = new THREE.DirectionalLight(0xffeccc, 4.6), half = place0.sun?.half ?? 78, mid = new THREE.Vector3(...(place0.sun?.mid ?? [-92, 214, 60]));
  sun.target.position.copy(mid); sun.position.copy(mid).addScaledVector(new THREE.Vector3(...SUN), half + 52); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(tier.shadowMap * 2); sun.shadow.normalBias = 0.12; sun.shadow.bias = -0.0004; Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 2 * half + 114 }); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
  view.scene.add(sun, sun.target);
  // &dress=1: the look lane's materials, light and sky in place of the grey (look/placed.ts)
  const dress = q.get('dress') === '1';
  const body = courier(grey);
  if (!dress) { view.setBody(body); view.onPose = (h, feet) => { body.position.set(feet.x, feet.y, feet.z); body.rotation.y = h.facing; }; }
  // (for a picture: thugs, dark but for their visors)
  for (const [x, y, z] of shot?.foes ?? []) { const c = courier(grey); c.position.set(x, y, z); c.rotation.y = Math.atan2(shot!.hero[0] - x, shot!.hero[2] - z); const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.06), new THREE.MeshBasicNodeMaterial({ color: 0x3dff9a })); visor.position.set(0, 1.64, 0.13); c.add(visor); view.scene.add(c); }
  // &dress=1: the look lane's materials, light and sky in place of the grey (look/placed.ts)
  const hero = new Mover(place, spawn), rescue = new Rescue(hero, () => spawn), cam = new SpringCamera(phys), input = new Input(canvas);
  cam.yaw = place0.north ? 0 : Math.PI / 2; hero.facing = place0.north ? Math.PI : -Math.PI / 2;
  const drawTouch = touchControls(input, !shot && (matchMedia('(pointer: coarse)').matches || q.get('touch') === '1'));
  const resize = (): void => view.resize(innerWidth, innerHeight, fullRatio(tier, innerWidth, innerHeight, devicePixelRatio));
  addEventListener('resize', resize); resize();
  if (dress) await (await import('../look/placed')).PlaceLook.create({ renderer, view, tier, builds: [built], far: massing ? plainBlocks(new Set([id])) : undefined, at: spawn, body: true, hide: [grey.group, sun, sun.target, ...(massing ? [massing.group] : [])] });
  const draws = (): string => { const r = renderer.info.render; return `${r.drawCalls} draws, ${(r.triangles / 1000).toFixed(0)}k triangles`; };
  const live = q.get('live') === '1' ? livePanel(tier.fps, () => `${tier.name} tier\n${draws()}\n${light.lamps} lamps in ${light.ms.toFixed(0)} ms`) : null;
  const governor = new FrameGovernor(tier.fps), clock = new TickClock(), was = { ...hero.pos }, feet = { ...hero.pos }, looked = { x: 0, y: 0 };
  let last = 0, time = 0, tagged = 0, frames = 0;
  const fixed: Lens = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0, pitch: 0 }, roll: 0, fov: 52, heroShown: true };
  const pose = (s: Shot): void => {
    Object.assign(feet, { x: s.hero[0], y: s.hero[1], z: s.hero[2] }); hero.facing = Math.PI - (s.heading * Math.PI) / 180;
    const [dx, dy, dz] = s.look.map((v, k) => v - s.eye[k]);
    Object.assign(fixed.eye, { x: s.eye[0], y: s.eye[1], z: s.eye[2] }); fixed.look.yaw = Math.atan2(-dx, -dz); fixed.look.pitch = Math.atan2(dy, Math.hypot(dx, dz)); fixed.fov = s.fov ?? 52;
  };
  if (shot) { tag.style.display = 'none'; pose(shot); }
  const tick = (): void => {
    time += M.tick; input.update(time); Object.assign(was, hero.pos);
    hero.tick(input, cam);
    if (rescue.tick()) Object.assign(was, hero.pos);
    phys.step();
    if (input.consume('reload')) { hero.teleport(spawn, -Math.PI / 2); rescue.placed(); Object.assign(was, hero.pos); }
  };
  renderer.setAnimationLoop((now: number) => {
    if (!governor.due(now)) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now; frames++;
    if (shot) { view.draw(hero, feet, fixed, 1); (window as any).__place.frames = frames; return; }
    input.consumeLook(looked); cam.turn(looked.x, looked.y);
    for (let n = clock.advance(dt); n > 0; n--) tick();
    const k = clock.between;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = was[a] + (hero.pos[a] - was[a]) * k;
    cam.speedFov = damp(cam.speedFov, Math.max(0, (hero.speed - M.sprintSpeed) / (M.topSpeed - M.sprintSpeed)) * 12, 5, dt);
    cam.update(dt, feet, innerWidth / innerHeight, { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
    view.draw(hero, feet, cam, k); drawTouch(hero.hook !== null); live?.(now);
    if (now - tagged > 250) { tagged = now; tag.textContent = `${place0.name}, height ${hero.pos.y.toFixed(0)} m at ${hero.pos.x.toFixed(0)}, ${hero.pos.z.toFixed(0)}\n${hero.st}, ${hero.speed.toFixed(1)} m/s${document.body.classList.contains('touch') ? '' : '\nclick to look; WASD run, Space jump (hold to glide), Shift dodge, Q hook, R start'}`; }
  });
  (window as any).__place = { hero, cam, place, view, grey, light, renderer, input, shots: place0.shots, frames: 0, fixed, draws, massing, pose: (s: Shot | string) => { shot = typeof s === 'string' ? place0.shots[s] : s; tag.style.display = 'none'; pose(shot); } };
}

// `?city=1`: the whole city in grey, to walk, climb, hook, glide and fall through.
//   ?at=<district id>    start there; also a street or place id, or x,y,z (default: Dragon Gate Square)
//   ?yaw=90&pitch=20     look that way at the start (degrees; yaw 0 is north, 90 east; pitch up)
//   ?story=<state>       netsUp, fallen, returned, fortDone, climbedOut (default: netsUp)
//   (none of these)      the game itself, from a fresh start (game/play.ts); ?walk=1 walks in the empty city instead
//   ?rain=0..1           how hard it rains, to the ear (default 0.7); ?mute=1 for no sound
//   ?town=0              nobody on the street, to see what its people cost
//   ?still=1             no hero and no readings: a picture from eye height at the start
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { Mover } from '../actors/mover';
import { PageSound } from '../audio/page';
import { centroid, pathLength } from '../city/geom';
import { PLAN, STORY } from '../city/plan';
import { CityQuery } from '../city/query';
import type { Vec } from '../core/hook';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rescue } from '../core/rescue';
import { Rides } from '../core/rides';
import { damp } from '../core/rng';
import { CellStream, type CellMeshes } from '../core/stream';
import { livePanel } from '../dev/live';
import { M } from '../metrics';
import { FrameGovernor, TickClock } from '../render/frames';
import { keepShaders } from '../render/keep';
import type { Tier } from '../render/tier';
import { View } from '../render/view';
import { drawStops } from '../ui/stops';
import { touchControls } from '../ui/touch';
import { NO_SCENES, scenePage } from '../scene/page';
import { cast, street } from '../town/game';
import { orders } from '../town/tailoring';
import { plans } from '../town/plans';
import { Town } from '../town/town';
import { warmLook } from '../render/warm';
import { cellOf } from '../core/space';
import { CityLook } from './look';
import { rideSpecs, shutRides } from './rides';
import { CitySource } from './source';

/** where `at` names, a little over the paving */
export function startAt(at: string): Vec {
  const n = at.split(',').map(Number);
  if (n.length === 3 && n.every(Number.isFinite)) return { x: n[0], y: n[1], z: n[2] };
  const d = PLAN.districts.find((k) => k.id === at.split('/')[0]) ?? PLAN.districts.find((k) => k.id === 'dragon-gate-square')!;
  const place = d.places.find((p) => p.id === at), street = d.streets.find((s) => s.id === at);
  if (place || (!street && d.places.length)) { 
    // the open paving nearest the middle: a landmark may stand there
    const p = place ?? d.places[0], c = centroid(p.poly), q = new CityQuery(PLAN);
    const free = (x: number, z: number) => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => q.at(x + a, p.y + 1, z + b).fill === 'place');
    for (let r = 0; r < 60; r += 2) for (let a = 0; a < 16; a++) {
      const x = c[0] + Math.sin((a * Math.PI) / 8) * r, z = c[1] + Math.cos((a * Math.PI) / 8) * r;
      if (free(x, z)) return { x, y: p.y + 0.8, z };
    }
    return { x: c[0], y: p.y + 0.8, z: c[1] };
  }
  const path = (street ?? d.streets[0]).path;
  let run = pathLength(path) / 2, i = 0;
  const leg = (k: number) => Math.hypot(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1], path[k + 1][2] - path[k][2]);
  while (i + 2 < path.length && run > leg(i)) run -= leg(i++);
  const t = run / leg(i), a = path[i], b = path[i + 1];
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t + 0.8, z: a[2] + (b[2] - a[2]) * t };
}

export async function bootCity(tier: Tier, q: URLSearchParams): Promise<void> {
  const tag = document.getElementById('tag')!, canvas = document.getElementById('gl') as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
  renderer.shadowMap.enabled = true;
  const [phys] = await Promise.all([Physics.create(), renderer.init()]);
  keepShaders(renderer);
  const backend = (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU';
  const still = q.get('still') === '1';

  const game = await import('../game/play'), begin = game.played(q) ? game.begin(q) : null;
  const peopled = !still && q.get('town') !== '0';
  if (peopled) { void plans(); orders(tier.name); } // the street's people are worked out, and made, while the city loads
  const spawn = begin?.spawn ?? startAt(q.get('at') ?? 'dragon-gate-square'), name = q.get('story') ?? 'netsUp';
  const story = (name in STORY ? name : 'netsUp') as keyof typeof STORY;
  const geo = { solids: [], anchors: [], updrafts: [], labels: [], spawn };
  const place = new Place(phys), source = new CitySource(story), rides = new Rides(phys, rideSpecs(PLAN));
  for (const id of shutRides(PLAN, STORY[story])) rides.get(id).setShut(true);
  const view = new View(renderer, tier, geo, rides), look = new CityLook(view.scene, source);
  // ?dress=1: the look kit (look/city.ts) dresses cells as they stream, beside the grey mesh
  let dressed: CellMeshes | null = null;
  const stream = new CellStream(place, source, { add: (id, d) => { look.add(id, d); dressed?.add(id, d); }, remove: (id) => { look.remove(id); dressed?.remove(id); } });
  view.camera.far = 420;
  const sky = new THREE.Color(0xb9c9d4);
  view.scene.background = sky;
  view.scene.fog = new THREE.Fog(0x8796a1, 50, 260);
  const hero = new Mover(place, spawn), rescue = new Rescue(hero, () => spawn), cam = new SpringCamera(phys), input = new Input(canvas);
  cam.yaw = (-Number(q.get('yaw') ?? 0) * Math.PI) / 180;
  cam.pitch = (Number(q.get('pitch') ?? -4) * Math.PI) / 180;
  const drawTouch = touchControls(input, !still && (matchMedia('(pointer: coarse)').matches || q.get('touch') === '1'));
  if (still) tag.style.display = 'none';

  const resize = () => view.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, tier.maxDpr));
  addEventListener('resize', resize);
  resize();
  // the game is played in the dressed city; a grey one is ?dress=0. The dressing follows the hero, so it starts where they stand
  const look2 = q.get('dress') === '1' || (begin && q.get('dress') !== '0') ? await (await import('../look/city')).CityDress.create({ renderer, view, tier, source, at: spawn, cam, hero, yawGiven: q.has('yaw') || !!begin }) : null;
  dressed = look2;
  const where = new CityQuery(PLAN), size = () => `${canvas.width}x${canvas.height}`;
  const draws = () => { const r = renderer.info.render; return `${r.drawCalls} draws, ${(r.triangles / 1000).toFixed(0)}k triangles`; };
  const live = q.get('live') === '1' ? livePanel(tier.fps, () => `${tier.name} tier, ${backend}, ${size()}\n${draws()}\ncells in ${stream.loaded}, stood still for one ${stream.heldFor.toFixed(1)} s\nslowest cell ${source.worst.id} ${source.worst.ms.toFixed(0)} ms`) : null;

  const sound = new PageSound(q, tier.name, { where, phys });
  // the street's people. In the game they know its foes, its folk and its quests (town/game.ts)
  const town = peopled ? new Town({ scene: view.scene, camera: view.camera, phys, tier, sound, rides, ready: (p) => stream.ready(cellOf(p.x, p.y, p.z)) }) : null;
  const play = begin && new game.Play({ begin, town, scene: view.scene, camera: view.camera, place, hero, rides, cam, input, sound, q, view, dress: look2, phone: tier.name === 'phone' });
  const subs = town && !play ? scenePage(NO_SCENES, () => town.said()) : null, folk = () => (play ? cast(play.game, hero, sound.teller, sound.audio.latency) : []);
  if (look2) view.onWarm = (only) => warmLook(look2.look, renderer, only);
  await town?.load((only) => view.warm(only), folk().filter((f) => Math.hypot(f.pos.x - spawn.x, f.pos.y - spawn.y, f.pos.z - spawn.z) < 90));
  const governor = new FrameGovernor(tier.fps), clock = new TickClock();
  const was = { ...hero.pos }, feet = { ...hero.pos }, looked = { x: 0, y: 0 };
  let last = 0, time = 0, tagged = 0, said = 0, news = '', st = hero.st;
  const turn = { was: 0, now: 0, shown: 0 };
  const tick = () => {
    time += M.tick;
    input.update(time);
    Object.assign(was, hero.pos);
    turn.was = turn.now;
    stream.tick(hero.pos, hero.vel);
    if (stream.holds(hero.pos, hero.vel)) { rides.still(); phys.step(); return; }
    if (play) { play.tick(); town?.tick(street(play.game, hero)); turn.now += play.game.turned; if (Math.hypot(hero.pos.x - was.x, hero.pos.y - was.y, hero.pos.z - was.z) > 3) Object.assign(was, hero.pos); return; }
    hero.tick(input, cam);
    turn.now += rides.tick(hero);
    if (rescue.tick()) { Object.assign(was, hero.pos); said = time + 3; news = 'back on solid ground'; }
    if (rides.news) { said = time + 3; news = `open: ${rides.news}`; rides.news = null; }
    phys.step();
    town?.tick({ hero: hero.pos, vel: hero.vel, grounded: hero.grounded || rides.carrying !== null });
    if (hero.st === 'stun' && st !== 'stun') cam.shake(0.5);
    st = hero.st;
    if (input.consume('reload')) { hero.teleport(spawn, Math.PI); rescue.placed(); Object.assign(was, hero.pos); }
  };

  renderer.setAnimationLoop((now: number) => {
    if (!governor.due(now)) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    input.consumeLook(looked);
    if (!still) cam.turn(looked.x * (play?.slow ?? 1), looked.y * (play?.slow ?? 1));
    for (let n = clock.advance(play?.paused ? 0 : dt); n > 0; n--) tick();
    const k = clock.between;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = was[a] + (hero.pos[a] - was[a]) * k;
    const turned = turn.was + (turn.now - turn.was) * k;
    cam.yaw += turned - turn.shown;
    turn.shown = turned;
    cam.riding = rides.carrying !== null;
    const rush = Math.max(0, (hero.speed - M.sprintSpeed) / (M.topSpeed - M.sprintSpeed));
    cam.speedFov = damp(cam.speedFov, rush * 12, 5, dt);
    play?.frame(dt, feet, innerWidth / innerHeight);
    if (still) {
      Object.assign(cam.eye, { x: feet.x, y: feet.y + M.pivotTall, z: feet.z });
      Object.assign(cam.look, { yaw: cam.yaw, pitch: cam.pitch });
      cam.arm = 0;
      cam.fov = Number(q.get('fov') ?? 72);
    } else cam.update(dt, feet, innerWidth / innerHeight, play?.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) });
    const arm = play?.lens(feet, innerWidth / innerHeight);
    play?.draw(dt);
    look.draw(now, cam.eye, hero.zip?.a ?? (still ? null : hero.hook));
    const lens = play?.eye(dt, innerWidth / innerHeight, k) ?? cam;
    view.draw(hero, feet, lens, k);
    play?.after(dt);
    sound.draw(dt, lens.eye, lens.look.yaw, !play?.paused && !stream.holds(hero.pos, hero.vel), play?.speaking());
    if (arm !== undefined) cam.arm = arm;
    drawTouch(hero.hook !== null, play?.thumbs());
    drawStops(rides);
    town?.draw(play?.paused ? 0 : dt, lens.eye, folk());
    subs?.draw(dt);
    live?.(now);
    if (play) tag.style.display = stream.holds(hero.pos, { x: 0, y: 0, z: 0 }) ? '' : 'none';
    else if (now - tagged > 250 && !still) {
      tagged = now;
      const at = where.at(hero.pos.x, hero.pos.y + 1, hero.pos.z), d = at.district ? PLAN.districts.find((x) => x.id === at.district) : null;
      const keys = document.body.classList.contains('touch') ? '' : '\nclick to look; WASD run, Space jump (again in the air; hold to glide), Shift dodge, then sprint (dive when high), Q hook, R start';
      tag.textContent = `${d?.name ?? 'In the Mass'}, height ${hero.pos.y.toFixed(0)} m at ${hero.pos.x.toFixed(0)}, ${hero.pos.z.toFixed(0)}\n${stream.holds(hero.pos, { x: 0, y: 0, z: 0 }) ? 'building the city' : `${hero.st}, ${hero.speed.toFixed(1)} m/s`}${time < said ? `\n${news}` : ''}${keys}`;
    }
  });
  (window as any).__city = { play, hero, rides, rescue, stream, source, cam, place, input, renderer, view, look, spawn, sound, town };
}

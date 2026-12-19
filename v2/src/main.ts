// Nine Dragon City V2: boot and loop.
//   ?tier=phone|desktop  the tier (else by device)     ?gl=1    WebGPURenderer's WebGL2 backend
//   ?course=1            the movement test course      ?live=1  frame readings on the page
//   ?city=1              the whole city in grey (world/page.ts)
//   ?touch=1             the touch controls from the start (else by device, or at the first finger)
//   ?mute=1              no sound (always so for a driven browser)
//   ?scene=dont-go       the first cutscene, "Don't go up there", with its own people and place (scene/proof.ts)
//   ?scene=demo          a cutscene in stand-ins on the course, then people talking as you walk (scene/demo.ts)
//                        P pauses, hold Enter or the button skips
import * as THREE from 'three/webgpu';
import { SpringCamera } from './actors/camera';
import { Mover } from './actors/mover';
import { AudioEngine, listenToPage, wantsSilence } from './audio/engine';
import { Shelf } from './audio/voices/shelf';
import { files, unpack } from './audio/voices/files';
import { Input } from './core/input';
import { Physics } from './core/physics';
import { cutPlace, Place } from './core/place';
import { damp } from './core/rng';
import { Rescue } from './core/rescue';
import { Rides } from './core/rides';
import { CellStream } from './core/stream';
import { buildCourse } from './course/course';
import { buildYard } from './course/yard';
import { livePanel } from './dev/live';
import { M } from './metrics';
import { FrameGovernor, TickClock } from './render/frames';
import { pickTier } from './render/tier';
import { View } from './render/view';
import { scenePage } from './scene/page';
import { ScenePlayer } from './scene/player';
import { drawStops } from './ui/stops';
import { touchControls } from './ui/touch';

const q = new URLSearchParams(location.search);
// before anything is built: everything after this may depend on it
const tier = pickTier(q, { coarse: matchMedia('(pointer: coarse)').matches, width: innerWidth, height: innerHeight });
const tag = document.getElementById('tag')!;
tag.textContent = `${tier.name} tier, loading`;

async function boot() {
  const canvas = document.getElementById('gl') as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
  renderer.shadowMap.enabled = true;
  const [phys] = await Promise.all([Physics.create(), renderer.init()]);
  const backend = (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU';

  const proof = q.get('scene') === 'dont-go' ? await import('./scene/proof') : null;
  const course = q.get('course') === '1' || q.get('scene') === 'demo';
  const geo = proof ? proof.proofGeo() : course ? buildCourse() : buildYard();
  const place = new Place(phys), cut = cutPlace(geo);
  // these two scenes are built whole, so a load is a lookup; the city's generator will be a slower source
  const stream = new CellStream(place, { has: (id) => cut.has(id), load: async (id) => cut.get(id)! });
  const rides = new Rides(phys, geo.rides ?? []);
  const hero = new Mover(place, geo.spawn);
  const rescue = new Rescue(hero, () => geo.spawn);
  const cam = new SpringCamera(phys);
  const view = new View(renderer, tier, geo, rides, proof !== null);
  const input = new Input(canvas);
  const coarse = matchMedia('(pointer: coarse)').matches;
  const drawTouch = touchControls(input, coarse || q.get('touch') === '1');

  const audio = new AudioEngine(tier.name);
  audio.setMuted(wantsSilence(q, navigator.webdriver));
  audio.setAmbience('roofs'); // (the city will say which stratum this is)
  listenToPage(audio, document, window);

  // what a scene may touch: events, the place's numbers, sound. (The quests and the sky will listen here.)
  const told: string[] = [];
  const scenes = new ScenePlayer({
    hero, cam, phys, rides, shelf: new Shelf(files, unpack, tier.name),
    stage: {
      do: (event, value) => { told.push(value === undefined ? event : `${event} ${value}`); },
      get: (name) => (name === 'sun' ? view.light : 0), set: (name, v) => { if (name === 'sun') view.light = v; },
      sound: (id, at) => audio.play(id, at && { pos: at }), mood: () => audio.currentMood,
      music: (mood, intensity) => { audio.setMood(mood); if (intensity !== undefined) audio.setIntensity(intensity); },
    },
  });
  const page = scenePage(scenes);
  const show = proof ? proof.bootProof(scenes, view.scene, renderer, hero, tier.name) : q.get('scene') === 'demo' ? (await import('./scene/demo')).bootDemo(scenes, view.scene) : null;
  if (proof) { hero.facing = 0; cam.yaw = Math.PI; }
  // (until the game has its own pause)
  if (show) addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat) scenes.paused = !scenes.paused; });

  const resize = () => view.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, tier.maxDpr));
  addEventListener('resize', resize);
  resize();

  const size = () => `${canvas.width}x${canvas.height}`;
  const name = () => `${tier.name} tier, ${backend}, ${size()}, held to ${tier.fps} fps`;
  const live = q.get('live') === '1' ? livePanel(tier.fps, () => `${tier.name} tier, ${backend}, ${size()}\ncells in ${stream.loaded}, stood still for one ${stream.heldFor.toFixed(1)} s`) : null;
  const keys = () => (course && !document.body.classList.contains('touch')
    ? '\nclick to look; WASD run, Space jump (again in the air; hold to glide), Shift dodge, then sprint (dive when high), Q hook, R start' : '');

  const governor = new FrameGovernor(tier.fps), clock = new TickClock();
  const was = { ...hero.pos }, feet = { ...hero.pos }, looked = { x: 0, y: 0 };
  let last = 0, time = 0, tagged = 0, st = hero.st, said = 0, news = '';
  // a ride turns the hero, and the camera with them, between ticks as smoothly as it moves them
  const turn = { was: 0, now: 0, shown: 0 };

  let held = false;
  const tick = () => {
    time += M.tick;
    input.update(time);
    Object.assign(was, hero.pos);
    turn.was = turn.now;
    stream.tick(hero.pos, hero.vel);
    // a cell the hero could touch is not in yet: time stands still for everyone
    held = stream.holds(hero.pos, hero.vel);
    if (held) { rides.still(); phys.step(); return; }
    show?.tick();
    scenes.tick();
    hero.tick(scenes.controls(input), cam);
    turn.now += rides.tick(hero);
    if (rescue.tick(scenes.framed)) { Object.assign(was, hero.pos); said = time + 3; news = 'back on solid ground'; }
    if (rides.news) { said = time + 3; news = `open: ${rides.news}`; rides.news = null; }
    phys.step();
    if (hero.st === 'stun' && st !== 'stun') cam.shake(0.5);
    st = hero.st;
    if (input.consume('reload')) { hero.teleport(geo.spawn, Math.PI); rescue.placed(); Object.assign(was, hero.pos); }
  };

  // three's own loop: a frame drawn outside it skips the scene pass (docs/v2/SPIKE-WEBGPU.md, trap 1)
  renderer.setAnimationLoop((now: number) => {
    if (!governor.due(now)) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    input.consumeLook(looked);
    cam.turn(looked.x, looked.y);
    // paused: nothing moves, nothing sounds
    if (!scenes.paused) for (let n = clock.advance(dt); n > 0; n--) tick();
    // between two ticks: smooth on a display that beats off the simulation
    const k = clock.between;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = was[a] + (hero.pos[a] - was[a]) * k;
    const turned = turn.was + (turn.now - turn.was) * k;
    cam.yaw += turned - turn.shown;
    turn.shown = turned;
    cam.riding = rides.carrying !== null;
    const rush = Math.max(0, (hero.speed - M.sprintSpeed) / (M.topSpeed - M.sprintSpeed));
    cam.speedFov = damp(cam.speedFov, rush * 12, 5, dt);
    cam.update(dt, feet, innerWidth / innerHeight, { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) });
    const lens = scenes.lens(dt, innerWidth / innerHeight, k);
    if (!scenes.paused && dt > 0) show?.draw(dt, scenes.actors(k, audio.latency), feet, lens, k);
    view.draw(hero, feet, lens, k);
    page.draw(dt);
    audio.setListener(lens.eye, { x: -Math.sin(lens.look.yaw), y: 0, z: -Math.cos(lens.look.yaw) });
    audio.speech(scenes.speaking(), scenes.running && !held);
    audio.update(dt);
    drawTouch(hero.hook !== null);
    drawStops(rides);

    live?.(now);
    if (now - tagged > 200) {
      tagged = now;
      const pace = hero.grounded ? Math.hypot(hero.vel.x, hero.vel.z) : hero.speed;
      tag.textContent = `${name()}\n${hero.st}, ${pace.toFixed(1)} m/s, height ${hero.pos.y.toFixed(1)} m, stamina ${hero.stamina.toFixed(0)}${time < said ? `\n${news}` : ''}${keys()}`;
    }
  });
  (window as any).__v2 = { tier, backend, hero, rescue, rides, stream, cam, place, input, renderer, view, geo, audio, scenes, page, told };
}

(q.get('arena') === '1' ? import('./combat/page').then((m) => m.bootArena(tier, q)) : q.get('city') === '1' ? import('./world/page').then((m) => m.bootCity(tier, q)) : boot()).catch((e) => {
  tag.textContent = `could not start: ${e?.message ?? e}`;
  throw e;
});

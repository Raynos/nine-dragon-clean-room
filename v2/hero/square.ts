// "Don't go up there" in the real Dragon Gate Square, played by the game's own scene player (v2/src/scene) on the city's
// stream, dressed by the look lane (v2/src/look/city.ts). The set's origin stands at the foot of the rim stairs.
// A page of its own until the city page plays cutscenes: square.html here, and `bootSquare(tier, q)` for whoever routes to it.
//   ?cap=1&fps=30       stands still until asked: square-clip.mjs steps it a frame at a time and photographs the page
//   ?at=12.5            holds the scene at that second (for a still); ?mute=1 for no sound
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../src/actors/camera';
import { Mover } from '../src/actors/mover';
import { AudioEngine, listenToPage, wantsSilence } from '../src/audio/engine';
import { files, lengthOf, unpack, wordsOf } from '../src/audio/voices/files';
import { Shelf } from '../src/audio/voices/shelf';
import { PLAN, STORY } from '../src/city/plan';
import { Input } from '../src/core/input';
import { G_PLATFORM, G_WORLD, Physics } from '../src/core/physics';
import { Place } from '../src/core/place';
import { Rescue } from '../src/core/rescue';
import { Rides } from '../src/core/rides';
import { CellStream, type CellMeshes } from '../src/core/stream';
import { create, type Hero } from '../src/hero/hero';
import { CityDress, STAIRS } from '../src/look/city';
import { M } from '../src/metrics';
import { FrameGovernor, TickClock } from '../src/render/frames';
import type { Tier } from '../src/render/tier';
import { View } from '../src/render/view';
import { Bodies } from '../src/scene/bodies';
import type { P3, SceneData } from '../src/scene/data';
import { scenePage } from '../src/scene/page';
import { ScenePlayer } from '../src/scene/player';
import { DONT_GO_SCENE } from '../src/scene/proof';
import { Score, type ActorPose } from '../src/scene/score';
import { CityLook } from '../src/world/look';
import { rideSpecs, shutRides } from '../src/world/rides';
import { CitySource, wake } from '../src/world/source';
import { CAST } from './cast';
import { ground as setGround } from './stage';

const [OX, OY, OZ] = STAIRS.origin, YAW = STAIRS.yaw, COS = Math.cos(YAW), SIN = Math.sin(YAW), RAD = Math.PI / 180;
/** the set's [x, z] in the city */
const world = (x: number, z: number, y = 0): P3 => ({ x: OX + x * COS + z * SIN, y: OY + y, z: OZ - x * SIN + z * COS });
/** The real stairs are 5 m wide and rise 4 m over 20: gentler than the set's. Heights the set wrote down by hand follow. */
const realGround = (x: number, z: number) => (x > -10 && x < -5 ? Math.min(4, Math.max(0, (z + 2) * 0.2)) : 0);
type V3 = readonly [number, number, number];
const lift = <T,>(p: T): T => (Array.isArray(p) && p.length === 3 ? [p[0], p[1] - setGround(p[0], p[2]) + realGround(p[0], p[2]), p[2]] as unknown as T : p);
const lifted = <T extends object>(list: readonly T[], ...keys: string[]): T[] => list.map((e) => { const o = { ...e } as Record<string, unknown>; for (const k of keys) if (o[k] !== undefined) o[k] = lift(o[k]); return o as T; });
const each = <T extends object>(rec: Readonly<Record<string, readonly T[]>> | undefined, ...keys: string[]) => rec && Object.fromEntries(Object.entries(rec).map(([k, v]) => [k, lifted(v, ...keys)]));

/** The scene as the square has it: turned onto the real stairs, its hand-set heights moved to the real steps. */
export const DONT_GO_SQUARE: SceneData = {
  ...DONT_GO_SCENE, origin: { x: OX, y: OY, z: OZ, yaw: YAW },
  turns: each(DONT_GO_SCENE.turns, 'to'),
  looks: each(DONT_GO_SCENE.looks, 'at', 'eyes'),
  shots: DONT_GO_SCENE.shots?.map((s) => ({ ...s, from: lift(s.from as V3 | undefined), to: lift(s.to as V3 | undefined), ...(s.tall ? { tall: { ...s.tall, from: lift(s.tall.from as V3 | undefined), to: lift(s.tall.to as V3 | undefined) } } : {}) })),
};

const around = (c: P3, a: number, e: number, d: number) => new THREE.Vector3(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z + Math.cos(a) * Math.cos(e) * d);

export async function bootSquare(tier: Tier, q: URLSearchParams): Promise<void> {
  wake();
  const tag = document.getElementById('tag')!, canvas = document.getElementById('gl') as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
  renderer.shadowMap.enabled = true;
  const [phys] = await Promise.all([Physics.create(), renderer.init()]);
  const cap = q.get('cap'), fps = Number(q.get('fps') ?? 30), hold = q.get('at') === null ? null : Number(q.get('at'));

  const c0 = DONT_GO_SQUARE.cast.courier, at0 = c0.at as readonly [number, number], spawn = world(at0[0], at0[1], 0.03);
  const geo = { solids: [], anchors: [], updrafts: [], labels: [], spawn };
  const place = new Place(phys), source = new CitySource('netsUp'), rides = new Rides(phys, rideSpecs(PLAN));
  for (const id of shutRides(PLAN, STORY.netsUp)) rides.get(id).setShut(true);
  const view = new View(renderer, tier, geo, rides), grey = new CityLook(view.scene, source);
  let dressed: CellMeshes | null = null;
  const stream = new CellStream(place, source, { add: (id, d) => { grey.add(id, d); dressed?.add(id, d); }, remove: (id) => { grey.remove(id); dressed?.remove(id); } });
  view.camera.far = 420;
  const hero = new Mover(place, spawn, YAW + (c0.facing ?? 0)), rescue = new Rescue(hero, () => spawn), cam = new SpringCamera(phys), input = new Input(canvas);
  cam.yaw = YAW + (c0.facing ?? 0) + Math.PI;
  const resize = () => view.resize(innerWidth, innerHeight, cap ? 1 : Math.min(devicePixelRatio, tier.maxDpr));
  addEventListener('resize', resize);
  resize();
  const dress = await CityDress.create({ renderer, view, tier, source, at: { x: spawn.x, y: OY + 0.8, z: spawn.z } });
  dressed = dress;
  // the scene lights its own people
  dress.lightCourier = false;

  const audio = new AudioEngine(tier.name);
  audio.setMuted(wantsSilence(q, navigator.webdriver));
  audio.setAmbience('roofs');
  listenToPage(audio, document, window);
  const told: string[] = [];
  const scenes = new ScenePlayer({
    hero, cam, phys, rides, shelf: new Shelf(files, unpack, tier.name),
    stage: {
      do: (event, value) => { told.push(value === undefined ? event : `${event} ${value}`); },
      get: () => 0, set: () => {},
      sound: (id, at) => audio.play(id, at && { pos: at }), mood: () => audio.currentMood,
      music: (mood, intensity) => { audio.setMood(mood); if (intensity !== undefined) audio.setIntensity(intensity); },
    },
  });
  const page = scenePage(scenes);

  // the people: the three of the cast, standing on whatever the city has under them
  const floor = (h: Hero) => (x: number, z: number) => { const y = h.group.position.y, hit = phys.cast(x, y + 1.1, z, 0, -1, 0, 2.6, G_WORLD | G_PLATFORM); return hit && hit.t > 0 ? y + 1.1 - hit.t : y; };
  const bodies = new Bodies(view.scene, () => OY);
  for (const [who, c] of Object.entries(DONT_GO_SQUARE.cast)) {
    const r = CAST[c.role!], h = create(r.params, r.seed, tier.name === 'phone' ? 'heroPhone' : 'hero', { outfit: r.outfit });
    bodies.add(who, h);
    h.ground = floor(h);
  }
  scenes.prime([DONT_GO_SQUARE]);
  const score = new Score(DONT_GO_SQUARE, { take: () => 1, length: lengthOf, words: wordsOf });
  const live = { aspect: 1, base: { x: OX, y: OY, z: OZ, yaw: YAW }, hero: { pos: hero.pos, facing: hero.facing, vel: hero.vel }, floor: (p: P3) => { const hit = phys.cast(p.x, p.y + 1.2, p.z, 0, -1, 0, 3.2, G_WORLD | G_PLATFORM); return hit && hit.t > 0 ? p.y + 1.2 - hit.t : p.y; } };
  const idle = (who: string, t: number): ActorPose => ({ ...score.actor(who, t, live), vel: { x: 0, y: 0, z: 0 }, action: null, line: null });
  const rest = new Map(score.others.map((who) => [who, idle(who, 0)]));
  // the Courier in place of the capsule, and of the dressing's own
  view.setBody(bodies.get(score.hero)!.group);
  view.onPose = null;

  const governor = new FrameGovernor(tier.fps), clock = new TickClock();
  const was = { ...hero.pos }, feet = { ...hero.pos }, looked = { x: 0, y: 0 };
  let last = 0, time = 0, waited = 0, left = false, shot = -1, bearing = 0, held = true, played = false;
  const tick = () => {
    time += M.tick;
    input.update(time);
    Object.assign(was, hero.pos);
    stream.tick(hero.pos, hero.vel);
    held = stream.holds(hero.pos, hero.vel);
    if (held) { rides.still(); phys.step(); return; }
    if (scenes.main) left = true;
    else {
      if (left) { left = false; for (const who of score.others) rest.set(who, idle(who, score.length)); }
      waited += M.tick;
      if (waited > 1 && !played) { played = true; scenes.play(DONT_GO_SQUARE); }
    }
    scenes.tick();
    hero.tick(scenes.controls(input), cam);
    rides.tick(hero);
    rescue.tick(scenes.framed);
    phys.step();
  };
  const draw = (dt: number, k: number, now: number) => {
    for (const a of ['x', 'y', 'z'] as const) feet[a] = was[a] + (hero.pos[a] - was[a]) * k;
    const aspect = innerWidth / innerHeight;
    cam.update(dt, feet, aspect, { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) });
    const lens = scenes.lens(dt, aspect, k);
    if (dt > 0) {
      const act = scenes.actors(k, audio.latency);
      for (const who of score.others) bodies.act(who, act.get(who) ?? rest.get(who)!, dt);
      bodies.play(score.hero, hero, feet, act.get(score.hero) ?? null, dt, lens.heroShown);
    }
    // a key from the lens's side and a wet rim from behind, set at the cut so that the light holds still through a shot
    const s = scenes.staged(k), look = dress.look;
    if (s) {
      if (s.i !== shot) { shot = s.i; bearing = Math.atan2(lens.eye.x - s.centre.x, lens.eye.z - s.centre.z); }
      const key = (s.shot.key ?? 55) * RAD, way = Math.sign(key) || 1, soft = (s.shot as { soft?: number }).soft ?? 1;
      // (short reaches: the rain catches these lights too, and a lit streak in front of a face is all anyone sees)
      look.actorLight(0, around(s.centre, bearing + key * 0.75, 0.5, 2.4), [1, 0.84, 0.66], 11 * Math.sqrt(soft), 5);
      look.actorLight(1, around(s.centre, bearing + way * -150 * RAD, 0.42, 2.6), [0.45, 0.8, 1], 15, 5);
    } else { shot = -1; look.lightActor(new THREE.Vector3(feet.x, feet.y, feet.z), { power: 9 }); }
    grey.draw(now, lens.eye, null);
    view.draw(hero, feet, lens, k);
    page.draw(dt);
    audio.setListener(lens.eye, { x: -Math.sin(lens.look.yaw), y: 0, z: -Math.cos(lens.look.yaw) });
    audio.speech(scenes.speaking(), scenes.running && !held);
    audio.update(dt);
  };

  // ---- recording: the recorder (square-clip.mjs) asks for one frame at a time and photographs the page itself, so what is
  // kept is what the game shows, subtitles and all. Each frame is drawn inside three's own loop.
  const state = { done: false as boolean | string, frames: 0, length: 0, cues: [] as { key: string; at: number; who: string }[] };
  let job: (() => void) | null = null;
  const inLoop = (f: () => void) => new Promise<void>((res) => { job = () => { f(); res(); }; });
  // the look's rain, steam and signs run on the page's clock: while recording, that clock is the clip's
  let fake = performance.now();
  const step = (ticks: number) => inLoop(() => { for (let i = 0; i < ticks; i++) tick(); fake += ticks * M.tick * 1000; draw(ticks * M.tick, 1, fake); });
  /** to the scene's start, or on to `to` seconds of it */
  async function seek(to: number | null): Promise<number> {
    performance.now = () => fake;
    while (!scenes.main && !state.done) await step(1);
    const run = scenes.main;
    if (run && !state.length) { state.length = run.score.length; state.cues = run.score.lines.map((l) => ({ key: l.key, at: l.t, who: l.who })); }
    while (to !== null && scenes.main && scenes.time < to - 1e-6) await step(1);
    return scenes.time;
  }
  /** one frame of the clip on; false when the scene is over */
  async function next(): Promise<boolean> {
    if (!scenes.main) return false;
    await step(Math.round(1 / fps / M.tick));
    state.frames++;
    return !!scenes.main && scenes.time < state.length - 1e-6;
  }

  renderer.setAnimationLoop((now: number) => {
    if (cap) { const j = job; job = null; try { j?.(); } catch (e) { state.done = `error: ${(e as Error)?.stack ?? e}`; } return; }
    if (!governor.due(now)) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    input.consumeLook(looked);
    cam.turn(looked.x, looked.y);
    if (!scenes.paused && !(hold !== null && scenes.main && scenes.time >= hold)) for (let n = clock.advance(dt); n > 0; n--) tick();
    draw(scenes.paused ? 0 : dt, clock.between, now);
    tag.textContent = held ? 'building the square' : scenes.main ? `${DONT_GO_SQUARE.title}  ${scenes.time.toFixed(1)} s` : 'Dragon Gate Square, the foot of the rim stairs';
  });
  addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat) scenes.paused = !scenes.paused; });
  (window as any).__square = { state, seek, next, hero, scenes, view, dress, bodies, stream, told, renderer, info: () => ({ draws: dress.stats.draws, tris: dress.stats.tris, frames: state.frames }) };
  if (cap) { tag.style.display = 'none'; document.body.classList.add('recording'); seek(hold).then(() => { state.done = true; }, (e) => { state.done = `error: ${e?.message ?? e}`; }); }
}

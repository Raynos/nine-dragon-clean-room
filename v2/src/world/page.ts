// `?city=1`: the whole city in grey, to walk, climb, hook, glide and fall through.
//   ?at=<district id>    start there; also a street or place id, or x,y,z (default: Dragon Gate Square)
//   ?yaw=90&pitch=20     look that way at the start (degrees; yaw 0 is north, 90 east; pitch up)
//   ?story=<state>       netsUp, fallen, returned, fortDone, climbedOut (default: netsUp)
//   (none of these)      the game itself, from a fresh start (game/play.ts); ?walk=1 walks in the empty city instead
//   ?rain=0..1           hold showers at a fixed intensity. ?mute=1 for no sound
//   ?town=0              nobody on the street, to see what its people cost
//   ?still=1             no hero and no readings: a picture from eye height at the start
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { Mover } from '../actors/mover';
import { PageSound } from '../audio/page';
import { centroid, pathLength } from '../city/geom';
import { fetchPlan } from '../city/held';
import type { CityPlan } from '../city/types';
import type { STORY } from '../city/plan';
import { CityQuery } from '../city/query';
import { fetchHeads } from '../heads/heads';
import { headsUrl } from '../heads/urls';
import type { Vec } from '../core/hook';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rescue } from '../core/rescue';
import { Rides } from '../core/rides';
import { damp } from '../core/rng';
import { CellStream, type CellMeshes, type CellSource } from '../core/stream';
import { PlainDay } from '../ground/day';
import { rainfall } from './weather';
import { massing } from '../places/massing';
import { ears } from '../ground/ears';
import { livePanel } from '../dev/live';
import { M } from '../metrics';
import { FrameGovernor, PixelGovernor, TickClock } from '../render/frames';
import { warmStreetShaders } from '../render/warm';
import { keepShaders } from '../render/keep';
import { fullRatio, type Tier } from '../render/tier';
import { View } from '../render/view';
import { cover, PLAY } from '../ui/cover';
import { onSettings, openSettings } from '../ui/settings';
import { drawStops } from '../ui/stops';
import { touchControls } from '../ui/touch';
import { NO_SCENES, scenePage } from '../scene/page';
import { cast, street, witnesses } from '../town/game';
import { commuters } from '../chapter/passengers';
import { tailoring, warmStreet } from '../town/tailoring';
import { plans, settlers } from '../town/plans';
import groundFile from 'virtual:sunny.nav';
import stackFile from 'virtual:stack.nav';
import { StackCity } from '../ground/stack';
import { archiveLift } from '../places/stack/archive';
import { rackRide } from '../places/stack/rack';
import { switchLift } from '../places/stack/switch-house';
import { stackRail } from '../ground/stack-rail';
import { Town } from '../town/town';
import { cellOf } from '../core/space';
import { CityLook } from './look';
import { openRides } from './open-rides';
import { rideSpecs, shutRides } from './rides';
import { CitySource } from './source';

type ReleasableBuffer = ArrayBuffer & { transferToFixedLength?(length: number): ArrayBuffer };

/** A departing document may still own its scene as the replacement starts.
 * Retire its vertex arrays once no renderer can read them. */
function releasePhoneDrawing(scene: THREE.Scene): void {
  if (!(ArrayBuffer.prototype as ReleasableBuffer).transferToFixedLength) return;
  const release = (a?: ArrayBufferView): void => {
    const b = a?.buffer as ReleasableBuffer | undefined;
    if (!b?.byteLength) return;
    try { b.transferToFixedLength?.(0); } catch { /* Some platforms own their buffers. */ }
  };
  scene.traverse(o => {
    const g = (o as THREE.Mesh).geometry;
    if (!g) return;
    release(g.index?.array);
    release((o as THREE.InstancedMesh).instanceMatrix?.array);
    for (const a of Object.values(g.attributes)) release(a.array);
    for (const list of Object.values(g.morphAttributes)) for (const a of list ?? []) release(a.array);
  });
}

/** where `at` names, a little over the paving */
export function startAt(at: string, PLAN: CityPlan): Vec {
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
  // (?depth=1: depth reversed, which tells two faces 2 cm apart at any distance, where the usual way round ends at about 180 m. Not yet the rule: the wet floor's mirror is lost with it)
  const renderer = new THREE.WebGPURenderer({
    canvas, antialias: false, forceWebGL: q.get('gl') === '1', reversedDepthBuffer: q.get('depth') === '1',
    // The Stack grades its offscreen picture on the canvas. The scene pass owns depth.
    depth: tier.name !== 'phone' || q.get('old') === '1' || q.get('stack') === '0' ||
      ['still', 'walk', 'at', 'plain', 'proof'].some(key => q.has(key)),
  });
  renderer.shadowMap.enabled = true;
  // the graphics can be taken away at any moment, and then nothing is drawn any more: the game stops there, and says so
  const onLost = renderer.onDeviceLost;
  let left = (): boolean => false;
  renderer.onDeviceLost = (info) => { onLost.call(renderer, info); if (!cover.lost) cover.drop(left()); };
  const pending = new Set(['movement and physics','graphics','the chapter']);
  const started = (task: string) => {
    pending.delete(task);
    if (pending.size) cover.step('engines', (3-pending.size)/3, 'Loading '+[...pending].join(' and '));
  };
  // (the heads put together before play, out of their file: src/heads. The gang's are fetched by the worker that makes them)
  const headPart = tier.name === 'phone' && q.get('old') !== '1' && q.get('stack') !== '0' ? 'stack' : 'first';
  const heads = q.has('still') || q.has('walk') || q.has('at') ? null : fetchHeads(headsUrl(tier.name, headPart));
  // The chapter module and player faces need no GPU or physics. Start
  // both with the engines, keeping save selection after successful init.
  const [phys, , game] = await Promise.all([
    Physics.create().then(p => { started('movement and physics'); return p; }),
    renderer.init().then(() => started('graphics')),
    import('../game/play').then(g => { started('the chapter'); return g; }),
  ]);
  keepShaders(renderer);
  cover.step('engines');
  const backend = (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU';
  const still = q.get('still') === '1';

  cover.step('plan', .4, 'Reading street routes and saved progress');
  const begin = game.played(q) ? await game.begin(q) : null, hand = begin?.hand ?? null;
  cover.step('plan');
  // (the hand-built city says itself who lives in it: town/spots.ts)
  const peopled = !still && q.get('town') !== '0';
  const stack = hand instanceof StackCity ? hand : null;
  const who = () => (stack ? settlers(stackFile, true) : hand ? settlers(groundFile) : plans());
  if (peopled && tier.name === 'phone' && stack && begin &&
    (!begin.back || stack.at(begin.spawn)?.id === 'dragon-gate-square')) tailoring().heads(headsUrl('phone', 'square'));
  if (peopled) { void who(); warmStreet(tier.name); } // the street's people are worked out, and made, while the city loads
  if (begin && !(stack && tier.name === 'phone')) game.gang(tier.name); // the phone Stack prepares foes near the player
  const was0 = hand ? null : await fetchPlan(), PLAN = was0?.PLAN;
  const spawn = begin?.spawn ?? startAt(q.get('at') ?? 'dragon-gate-square', PLAN!), name = q.get('story') ?? 'netsUp';
  const story = (was0 && name in was0.STORY ? name : 'netsUp') as keyof typeof STORY;
  const geo = { solids: [], anchors: [], updrafts: [], labels: [], spawn };
  const place = new Place(phys), old = hand ? null : new CitySource(story), source: CellSource = hand ?? old!, rides = new Rides(phys, stack ? [stackRail(), switchLift(), rackRide(), archiveLift()] : hand ? openRides(hand.places) : rideSpecs(PLAN!));
  if (was0) for (const id of shutRides(was0.PLAN, was0.STORY[story])) rides.get(id).setShut(true);
  const view = new View(renderer, tier, geo, rides), look = old && new CityLook(view.scene, old);
  // ?dress=1: the look kit (look/city.ts) dresses cells as they stream, beside the grey mesh
  let dressed: CellMeshes | null = null;
  const stream = new CellStream(place, source, { add: (id, d) => { look?.add(id, d); dressed?.add(id, d); }, remove: (id) => { look?.remove(id); dressed?.remove(id); } });
  const STILL = { x: 0, y: 0, z: 0 }, phone = tier.name === 'phone';
  // The Stack's ground is already baked. Fill the first ring as scenery
  // and materials load, so cell batches need no intervening GPU draws.
  let bootGround = phone && !!stack && !still;
  const groundReady = (async () => {
    while (bootGround) {
      for (let i = 0; i < 3; i++) stream.tick(spawn, STILL);
      rides.still(); phys.step();
      const [got, all] = stream.around(spawn);
      if (got === all && !stream.holds(spawn, STILL)) break;
      await new Promise<void>(resume => setTimeout(resume, 0));
    }
  })();
  view.camera.far = 420;
  const sky = new THREE.Color(0xb9c9d4);
  view.scene.background = sky;
  view.scene.fog = new THREE.Fog(0x8796a1, 50, 260);
  // the Sunny City stands whole from the first frame: nothing of it streams in
  // (?plain=1: in plain shades, ground/day.ts; else in the look's materials and light, look/placed.ts, further down)
  const plain = hand && !stack && q.get('plain') === '1' ? new PlainDay(view, tier, hand, begin!.shade!, (p) => { const t = phys.cast(p.x, p.y + 0.5, p.z, 0, -1, 0, 30)?.t; return t === undefined ? null : p.y + 0.5 - t; }) : null;
  const hero = new Mover(place, spawn), rescue = new Rescue(hero, () => spawn), cam = new SpringCamera(phys), input = new Input(canvas);
  cam.yaw = (-Number(q.get('yaw') ?? (stack ? 90 : 0)) * Math.PI) / 180;
  cam.pitch = (Number(q.get('pitch') ?? -4) * Math.PI) / 180;
  const drawTouch = touchControls(input, !still && (matchMedia('(pointer: coarse)').matches || q.get('touch') === '1'));
  if (still) tag.style.display = 'none';

  // (?ratio=1.5: that pixel ratio and no governor, for a measurement or a picture)
  const pixels = new PixelGovernor(tier.fps), fixed = Number(q.get('ratio')) || 0, queue = (renderer.backend as { device?: GPUDevice }).device?.queue ?? null;
  let card = 0, drawn = 0, faceWas = 0;
  const resize = () => view.resize(innerWidth, innerHeight, fixed || fullRatio(tier, innerWidth, innerHeight, devicePixelRatio) * pixels.scale);
  addEventListener('resize', resize);
  resize();
  // the game is played in the dressed city; a grey one is ?dress=0. The dressing follows the hero, so it starts where they stand
  const look2 = old && (q.get('dress') === '1' || (begin && q.get('dress') !== '0')) ? await (await import('../look/city')).CityDress.create({ renderer, view, tier, source: old, at: spawn, cam, hero, yawGiven: q.has('yaw') || !!begin, done: (part) => cover.step('dress', part) }) : null;
  dressed = look2;
  // the Sunny City dressed whole, before the title lifts: every District built by hand, and the blocks of the rest round them
  const shaders = phone && stack && !still ? warmStreetShaders(renderer) : null;
  const day = plain ?? (hand ? await (await import('../look/placed')).PlaceLook.create({ renderer, view, tier, shaders, builds: stack ? stack.drawBuilds() : [...hand.builds.values()], regions: stack?.places, far: stack ? undefined : massing(new Set(hand.places.map((p) => p.id))), at: spawn, done: (part, task) => cover.batch('dress', part, task) }) : null);
  const skyline = stack && q.get('skyline') !== '0'
    ? new (await import('../cityscape/skyline')).Skyline(view.scene, tier.name === 'phone', day && 'look' in day ? day.look : undefined) : null;
  cover.step('dress');
  const where = PLAN ? new CityQuery(PLAN) : null, size = () => `${canvas.width}x${canvas.height}`;
  const draws = () => { const r = renderer.info.render; return `${r.drawCalls} draws, ${(r.triangles / 1000).toFixed(0)}k triangles`; };
  const live = q.get('live') === '1' ? livePanel(tier.fps, () => `${tier.name} tier, ${backend}, ${size()}\n${draws()}\ncells in ${stream.loaded}, stood still for one ${stream.heldFor.toFixed(1)} s\nslowest cell ${old?.worst.id} ${old?.worst.ms.toFixed(0)} ms`) : null;

  // Wet stones in the opening, then passing showers. The crowd, costume,
  // lamps, ripples, roof impacts and audio all follow the same front.
  const showers = stack && day && 'look' in day ? day.look.ctx.showers : undefined;
  const sound = new PageSound(q, tier.name, { playEvent: PLAY, where: hand ? ears(hand, showers?.at.bind(showers)) : where!, phys });
  if (hand && !q.has('rain')) sound.wet = 0;
  const autoRain = !q.has('rain') && !q.has('day');
  const train = view.lines.find(line => line);
  if (stack && day && 'look' in day) day.look.lamps.passing = train?.lamp;
  if (showers) {
    showers.cars = train?.cars;
    showers.amount.value = sound.wet;
  }
  // the street's people. In the game they know its foes, its folk and its quests (town/game.ts)
  const town = peopled ? new Town({ shopCats: !!stack, scene: view.scene, camera: view.camera, sun: day && 'look' in day ? day.look.day : null, phys, tier, sound, rides, plans: who, ready: (p) => stream.ready(cellOf(p.x, p.y, p.z)) }) : null;
  await cover.batch('scenery', 0, 'Loading character faces');
  await heads;
  const play = begin && await game.Play.create({ begin, town, scene: view.scene, camera: view.camera, place, hero, rides, cam, input, sound, q, view, dress: look2, lights: day && 'look' in day ? day : undefined, phone: tier.name === 'phone' },
    (part, task) => cover.batch('scenery', part, task));
  cover.step('scenery');
  // Hand the streamer to the normal startup loop, which handles the
  // progress and any cells that did not finish during world setup.
  bootGround = false;
  await groundReady;
  if (town && play?.game.chapter) play.game.chapter.shan.traffic = town.crowd.awake;
  const leadCar = train?.cars[0];
  const subs = town && !play ? scenePage(NO_SCENES, () => town.said()) : null, folk = (k = 1) => {
    if (!play) return [];
    const all = cast(play.game, hero, sound.teller, sound.audio.latency, play.sight);
    if (play.game.chapter) commuters(rides, k, all, leadCar?.driverVisible);
    return all;
  };
  let castDt = 0;
  if (town) view.onCast = (eye, k) => town.draw(castDt, eye, folk(k));
  // (beside the cells and the first frames; the title waits for them too)
  const localCast = folk().filter(f => !f.plain && (
    Math.hypot(f.pos.x - spawn.x, f.pos.y - spawn.y, f.pos.z - spawn.z) < (phone && stack ? 28 : 90)
    || phone && !!stack && !begin?.back && f.key === 'shan'
  ));
  if (play?.game.chapter) {
    const log = play.game.log;
    const extras = log.flag('charge-fired') ? ['tenant','boy'] : log.flag('vein-open') ? ['hawk'] : log.flag('ward-open') ? ['tenant','visor','mask'] :
      log.flag('steps-open') ? ['tenant','visor'] : log.flag('market-open') ? ['pole'] : log.flag('bounty') ? ['tenant','guard'] : [];
    localCast.push(...witnesses(extras.filter(k=>!localCast.some(f=>f.key===k)),spawn));
  }
  void town?.load(() => view.drawn().then(() => shaders?.waiting ?? undefined), localCast).catch(error => {
    console.error('Could not prepare the crowd', error);
    cover.fail('The crowd could not load. Check your connection.');
  });
  left = () => { sound.audio.suspend(); return play ? play.save() : false; };
  addEventListener('pagehide', (event) => {
    // A reload can start building the next copy while the previous page
    // still owns its GPU buffers. A cached history entry still needs them.
    if (event.persisted) return;
    renderer.setAnimationLoop(null);
    renderer.onDeviceLost = onLost;
    void renderer.dispose().catch(() => {}).then(() => {
      if (phone) releasePhoneDrawing(view.scene);
    });
  });
  const own = { touch: input.touchSens, mouse: input.mouseSens };
  onSettings((s) => { input.touchSens = own.touch * s.turn; input.mouseSens = own.mouse * s.turn; input.invertY = s.invert; input.setKeys(s.keys); cam.shakes = s.shake; sound.audio.setVolumes(s); });

  // Before play: the cells round the hero come in and are dressed; then one look all round, so every shader is built
  // behind the title and none in play; then frames until they come evenly. Then cover.ready(): the signal
  const LOOKS = phone ? 3 : 10, EVEN = phone ? 2 : 12, dev = q.get('dev') === '1';
  let stage: 'cells' | 'look' | 'even' | 'choose' | 'play' = still ? 'play' : 'cells', looks = 0, even = 0, since = 0, asked = 0, faced = cam.yaw, wide = cam.pitch;
  if (play) input.blocked = true;
  document.addEventListener(PLAY, () => { stage = 'play'; input.blocked = false; last = 0; looked.x = looked.y = 0; });
  const start = (): void => { if (input.device === 'desktop' && !document.body.classList.contains('touch')) try { void (canvas.requestPointerLock?.() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* then at the first click */ } cover.begin(); };
  const prepare = (now: number, gap: number): void => {
    since ||= now;
    for (let i = 0; i < 3; i++) stream.tick(hero.pos, STILL);
    rides.still(); phys.step();
    if (stage === 'cells') {
      const [got, all] = stream.around(hero.pos);
      cover.step('cells', got / Math.max(1, all), `Nearby blocks · ${got} of ${all}`);
      if (got === all && !stream.holds(hero.pos, STILL) && (!look2 || look2.settled(hero.pos)) || (now - since > 45000 && !stream.holds(hero.pos, STILL))) { stage = 'look'; faced = cam.yaw; wide = cam.pitch; }
    } else if (stage === 'look') {
      looks++;
      if (phone) {
        // Draw near the starting viewpoint. The full warm-up also uploads
        // the far city and every hidden set piece into the GPU working set.
        cam.yaw = faced + (looks === 1 ? 0 : looks === 2 ? .85 : -.85);
        cam.pitch = looks === 2 ? .35 : wide;
      } else {
        cam.yaw = faced + (looks * 2 * Math.PI) / (LOOKS - 2);
        cam.pitch = looks === LOOKS - 1 ? 0.7 : looks === LOOKS ? -0.9 : wide;
        play?.warm(cam.yaw);
      }
      if (looks <= LOOKS) cover.step('look', looks / LOOKS, `Street view ${looks} of ${LOOKS}`);
      if (looks > LOOKS) { play?.warm(null); stage = 'even'; cam.yaw = faced; cam.pitch = wide; since = now; }
    } else if (stage === 'even') {
      even = gap < 1600 / tier.fps ? even + 1 : 0;
      const { done, total } = town?.view.rehearsal ?? { done: 0, total: 0 };
      const crowd = town && !town.there ? done / Math.max(1, total) : 1;
      const fighters = play?.fightersPrepared ?? 1;
      const steady = now - since > 4000 ? 1 : Math.min(1, even / EVEN);
      const task = crowd < 1 ? (total ? `Crowd models · ${done} of ${total}` : 'Preparing the people on your street')
        : fighters < 1 ? `Preparing fighters · ${Math.floor(fighters * 100)}%` : 'Checking the opening view';
      cover.step('people', .6 * crowd + .2 * fighters + .2 * steady, task);
      if ((even >= EVEN || now - since > 4000) && (!town || town.there) && (!play || play.peopled)) { stage = 'choose'; cover.ready(begin ? game.choices(begin, q, start) : [], openSettings); }
    }
  };
  // in play: the same picture over anything that has to be fetched, until it is there and dressed
  let gone = 0, upFor = 0;
  const fetching = (dt: number): void => {
    const held = stream.holds(hero.pos, STILL);
    gone = held ? gone + dt : 0;
    if (!cover.up) { if (gone > 0.12) { upFor = 0; cover.wait(true); } return; }
    upFor += dt;
    if (!held && upFor > 0.35 && (upFor > 6 || !look2 || look2.settled(hero.pos))) cover.wait(false);
  };
  const linked = (n: number, count: number) => {
    const task = `${n} of ${count} shaders`;
    if (stage === 'cells') {
      const [got, total] = stream.around(hero.pos);
      cover.step('cells', got / Math.max(1, total), `Street lighting · ${task}`);
    } else if (stage === 'look' && looks < LOOKS) cover.step('look', (looks + n / count) / LOOKS, `View ${looks + 1} lighting · ${task}`);
    else cover.step('people', 0, `Character lighting · ${task}`);
  };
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
    if (stream.holds(hero.pos, hero.vel) || cover.up) { rides.still(); phys.step(); return; }
    if (showers && autoRain) showers.amount.value = sound.wet = rainfall(play?.game.time ?? time);
    if (town?.view.cats && showers) town.view.cats.rain = showers.amount.value;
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
    if (cover.lost || shaders?.waiting || !governor.due(now)) return;
    // (a title somebody is reading needs no thirty pictures a second behind it)
    if (stage === 'choose') { if (now - asked < 500) return; asked = now; }
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    const gap = last ? now - last : Infinity;
    last = now;
    const began = performance.now();
    if (stage !== 'play') prepare(now, gap); else fetching(dt);
    input.consumeLook(looked);
    if (!still) cam.turn(looked.x * (play?.slow ?? 1), looked.y * (play?.slow ?? 1));
    const framed = !!play?.game.framed && !cover.up && gap <= 350 && !document.hidden;
    const elapsed = framed ? gap / 1000 : dt;
    const paced = play?.paused || stage !== 'play' ? 0 : play ? play.pace(elapsed) : elapsed;
    for (let n = clock.advance(paced, framed); n > 0; n--) tick();
    const k = clock.between;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = was[a] + (hero.pos[a] - was[a]) * k;
    const turned = turn.was + (turn.now - turn.was) * k;
    cam.yaw += turned - turn.shown;
    turn.shown = turned;
    cam.riding = rides.carrying !== null; cam.outlook = rides.carrying?.outlook ?? null;
    const rush = Math.max(0, (hero.speed - M.sprintSpeed) / (M.topSpeed - M.sprintSpeed));
    cam.speedFov = damp(cam.speedFov, rush * 12, 5, dt);
    play?.frame(dt, feet, innerWidth / innerHeight);
    if (still) {
      Object.assign(cam.eye, { x: feet.x, y: feet.y + M.pivotTall, z: feet.z });
      Object.assign(cam.look, { yaw: cam.yaw, pitch: cam.pitch });
      cam.arm = 0;
      cam.fov = Number(q.get('fov') ?? 72);
    } else cam.update(dt, feet, innerWidth / innerHeight, play && !play.followRunner ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, play?.movement ?? input.move);
    const arm = play?.lens(feet, innerWidth / innerHeight);
    play?.draw(dt);
    // (looked at from near by, they stand in the light, however deep the place)
    if (day && 'portrait' in day) (day as { portrait: number }).portrait = play?.posing ? 1 : 0;
    day?.follow(feet);
    look?.draw(now, cam.eye, hero.zip?.a ?? (still ? null : hero.hook));
    const lens = play?.eye(dt, innerWidth / innerHeight, k) ?? cam;
    skyline?.update(lens.eye, now / 1000);
    // onPose stages the speakers on the interpolated deck. Move everyone onto
    // that deck before rendering, or the camera leads them by a frame at speed.
    castDt = play?.paused ? 0 : dt;
    if (shaders && !cover.choosing && !cover.playing) {
      shaders.frame(() => view.draw(hero, feet, lens, k), linked)?.catch(() => cover.fail('Could not prepare graphics. Try opening the city again.'));
    } else view.draw(hero, feet, lens, k);
    play?.after(dt);
    if (stage === 'play') sound.draw(dt, lens.eye, lens.look.yaw, !cover.up && !play?.paused && !stream.holds(hero.pos, hero.vel), play?.speaking());
    if (arm !== undefined) cam.arm = arm;
    drawTouch(hero.hook !== null, play?.thumbs());
    drawStops(rides);
    subs?.draw(dt);
    live?.(now);
    // the picture's size follows what the card can carry, from the last frames behind the title on
    const ended = performance.now(), face = cam.yaw + cam.pitch;
    if (!fixed && (stage === 'play' || stage === 'even') && !cover.lost && pixels.frame(gap, drawn, queue && card, Math.abs(face - faceWas) > 0.004 || hero.speed > 3)) resize();
    void queue?.onSubmittedWorkDone().then(() => { card = performance.now() - ended; }, () => {});
    drawn = ended - began; faceWas = face;
    if (now - tagged > 250 && !still && (!play || dev)) {
      tagged = now;
      const at = where?.at(hero.pos.x, hero.pos.y + 1, hero.pos.z), d = at?.district ? PLAN!.districts.find((x) => x.id === at.district) : hand?.at(hero.pos);
      const keys = document.body.classList.contains('touch') ? '' : '\nclick to look; WASD run, Space jump (again in the air; hold to glide), Shift dodge, then sprint (dive when high), Q hook, R start';
      tag.textContent = `${d?.name ?? 'In the Mass'}, height ${hero.pos.y.toFixed(0)} m at ${hero.pos.x.toFixed(0)}, ${hero.pos.z.toFixed(0)}\n${stream.holds(hero.pos, { x: 0, y: 0, z: 0 }) ? 'building the city' : `${hero.st}, ${hero.speed.toFixed(1)} m/s`}${time < said ? `\n${news}` : ''}${keys}`;
    }
  });
  (window as any).__city = { play, hero, rides, rescue, stream, source, cam, place, input, renderer, view, look, spawn, sound, town, pixels, skyline };
}

// The cable-car page (pages/car/): a fight on the roof of a car on its way, played with the real keys.
//   ?bot=1 somebody plays it   ?tier=phone six at once in place of ten   ?lv=4 his level   ?foes=20 how many come (0: none)   ?at=roof on the car
//   ?hints=new he has been told nothing yet   ?hints=0 no prompts
//   ?still=1 nothing runs by itself: car.go(seconds) steps it
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { Bot } from '../combat/bot';
import { feel } from '../combat/feel';
import { Fight } from '../combat/fight';
import { Framing } from '../combat/framing';
import { Kit } from '../combat/kit';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { drawn } from '../core/rides';
import { GridNav } from '../foes/nav';
import { Crowd } from '../foes/plain/crowd';
import { Marks } from '../foes/plain/marks';
import { M } from '../metrics';
import { TickClock } from '../render/frames';
import { apart } from '../life/shelf';
import { HintBox } from '../play/hint-box';
import { Hints, toldOn } from '../play/hints';
import { swordHints } from '../play/sword-hints';
import { settings } from '../ui/settings';
import { touchControls } from '../ui/touch';
import { Back } from './back';
import { CABLE_CAR, WayBack } from './cars';
import { Climber } from './climber';
import { clip, Deck, DeckFight, GUARDS } from './deck';
import { FallCam } from './fall-cam';
import { Grey } from './grey';
import { Guards } from './guards';
import { buildLineYard, lineRides } from './line-yard';
import { hookPicture, Sight } from './sight';

const q = new URLSearchParams(location.search), canvas = document.getElementById('gl') as HTMLCanvasElement, says = document.getElementById('says')!, black = document.getElementById('black')!;
const phone = q.get('tier') === 'phone' || (q.get('tier') !== 'desktop' && matchMedia('(pointer: coarse)').matches), level = Math.min(20, Math.max(1, Number(q.get('lv')) || 4));

async function boot(): Promise<void> {
  const yard = buildLineYard(), phys = await Physics.create(), place = new Place(phys, yard.geo), { rides, hooks } = lineRides(phys, yard.specs), cable = rides.get('cable');
  const deck = new Deck(cable, 0, CABLE_CAR.roof), onRoof = q.get('at') === 'roof', first = onRoof ? deck.point(0, -4) : yard.start;
  const hero = new Climber(place, { ...first, y: first.y + 0.05 }, 0, yard.catches); hero.umbrella = false;
  let all: DeckFight;
  const way = new WayBack(hero, rides.rides), cam = new SpringCamera(phys);
  const fight: Fight = new Fight({ place, hero, level, seed: 5, nav: new GridNav(phys, { min: { x: -16, y: 58, z: -340 }, max: { x: 0, y: 66, z: -306 } }), aboard: () => all.aboard,
    moved: () => { const t = rides.tick(hero); cam.ease(t); if (bot) bot.look.yaw += t; all.moved(); hooks.moved(); way.tick(); } });
  all = new DeckFight(fight, deck); hooks.give(hero);
  hero.vital = { get hp() { return fight.fighter.hp; }, set hp(v: number) { fight.fighter.hp = v; }, get max() { return fight.fighter.maxHp; } } as Climber['vital'];
  let bot: Bot | null = null;
  const play = (on: boolean) => { bot = on ? new Bot(fight, undefined, 4, { ranged: false, hook: false, heavy: true }) : null; bot?.holds(cam); };
  const total = Number(q.get('foes') ?? 20), guards = new Guards(fight, { kinds: Array.from({ length: total }, (_, i) => GUARDS[i % GUARDS.length]), level: Math.max(1, level - 2), phone, nav: deck,
    doors: () => [1.2 - CABLE_CAR.hz, CABLE_CAR.hz - 1.2].flatMap((z) => [-1.6, 0, 1.6].map((x) => deck.point(x, z))), each: (f, n) => { f.falls = 'his'; if (n % 2) f.line = clip(deck, f.pos); } });

  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' }), camera = new THREE.PerspectiveCamera(52, 1, 0.1, 1500), grey = new Grey(phone ? 1024 : 2048), sight = new Sight(hookPicture());
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const input = new Input(canvas), kit = new Kit(fight), framing = new Framing(cam, fight), fall = new FallCam(hero, cam), back = new Back(hero, () => ({ at: yard.start, facing: 0 })), crowd = new Crowd(fight), marks = new Marks(fight), clock = new TickClock(), touch = touchControls(input, phone);
  const shelf = await apart('car'); if (q.get('hints') === 'new') shelf?.removeItem('shown');
  const hints = new Hints(q.get('hints') === '0' ? [] : swordHints(fight), toldOn(shelf)), box = new HintBox(); input.device = phone ? 'touch' : 'desktop';
  back.aboard = () => way.find(); feel(fight, cam); cam.yaw = Math.PI; if (q.get('bot') === '1') play(true);
  grey.build(yard.geo, yard.catches); grey.scene.add(crowd.group, marks.group, sight.group);
  for (const r of rides.rides) r.cars.forEach((_, i) => grey.mover(`${r.spec.id}-${i}`, yard.boxes.get(r.spec.id)!.map((b) => ({ ...b, tone: r.spec.id === 'train' ? 'fail' as const : 'floor' as const }))));
  const size = () => { const w = Number(q.get('w')) || innerWidth, h = Number(q.get('h')) || innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.5 : 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  addEventListener('resize', size); size();

  const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 };
  let time = 0, down = 0;
  function tick(): void {
    Object.assign(was, hero.pos);
    time += M.tick; input.update(time); input.rangedMode = fight.fighter.drawn === 'ranged'; fight.thumb = input.device !== 'desktop';
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(input, cam);
    // they come once he is on the roof and it goes
    if (total && (guards.came || (all.aboard && hero.grounded && deck.on(hero.pos) && cable.v > 1))) guards.tick();
    back.tick(M.tick / hero.pace);
    if (!bot) hints.tick(M.tick / hero.pace);
    // beaten by a blade: up again where he was, and those who are left are still there
    down = fight.fighter.down && !hero.dead ? down + M.tick : 0;
    if (down > 1.6) { const to = way.find() ?? back.choose(); fight.fighter.revive(); hero.revive(to.at, to.facing, fight.fighter.maxHp); }
    if (Math.hypot(hero.pos.x - was.x, hero.pos.y - was.y, hero.pos.z - was.z) > 3) Object.assign(was, hero.pos);
  }
  function frame(dt: number, draw = true): void {
    input.consumeLook(turned); if (!bot) cam.turn(turned.x, turned.y);
    for (let n = clock.advance(fight.pace(dt * hero.pace)); n > 0; n--) tick();
    const k = clock.between, aspect = camera.aspect;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = was[a] + (hero.pos[a] - was[a]) * k;
    const falling = !hero.grounded && hero.drop > 3;
    if (guards.alive && !falling && !fall.k) framing.update(dt, feet, aspect); else fall.update(dt, aspect);
    cam.update(dt, feet, aspect, fight.fighting || cable.aboard !== null ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, fall.steers(input.move));
    camera.position.set(cam.eye.x, cam.eye.y, cam.eye.z); camera.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); camera.fov = cam.fov; camera.near = cam.near; camera.updateProjectionMatrix();
    for (const r of rides.rides) r.cars.forEach((c, i) => { const at = drawn(c, k); grey.move(`${r.spec.id}-${i}`, at, c.pose.rot); });
    crowd.draw(fight.slowed(dt), feet, cam.eye); marks.draw();
    const near = hooks.near(hero.eye, hero.hookReach + 9);
    sight.update(dt, hero, cam.eye, { x: feet.x, y: feet.y + 1.4, z: feet.z }, near);
    grey.update(dt, hero.catches); grey.follow(feet);
    const lit = box.draw(hero.dead || fight.fighter.down ? null : hints.now, input.device, settings.keys), now = kit.now(); touch(hero.hook !== null, lit ? { ...now, lit: [...now.lit ?? [], lit] } : now);
    black.style.opacity = `${back.black}`;
    const f = fight.fighter; says.textContent = `Health ${Math.ceil(f.hp)} of ${f.maxHp}.  ${total ? guards.done ? 'All of them are down.' : guards.came ? `${guards.alive} here, ${guards.left} to come.` : 'Up the moving stair and on to the roof of the car.' : ''}  ${cable.v.toFixed(1)} m/s`;
    if (draw) renderer.render(grey.scene, camera);
  }
  await renderer.init(); frame(M.tick); await renderer.compileAsync(grey.scene, camera);
  Object.assign(window, { car: { fight, hero, cam, rides, guards, deck, back, way, hooks, input, hints, frame, play, async go(secs: number, fps = 60) { for (let i = 0, n = Math.max(1, Math.round(secs * fps)); i < n; i++) { if (i === n - 1) await new Promise(requestAnimationFrame); frame(1 / fps, i === n - 1); } return says.textContent; } } });
  document.getElementById('wait')?.remove();
  if (q.get('still') === '1') return;
  let last = performance.now();
  renderer.setAnimationLoop((now: number) => { const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now; frame(dt); });
}
boot().catch((e: unknown) => { const p = document.getElementById('wait'); if (p) p.textContent = String(e instanceof Error ? e.stack : e); });

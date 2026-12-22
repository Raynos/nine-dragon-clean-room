// A real fight in the yard, with the real buttons: what the sword is judged by before there is a city to swing it in.
//   ?play=1             waves of the first family    ?set=visors  whose (combat/waves.ts)     ?lv=1..20
//   ?play=dummy         one man who only stands there, to feel the cuts on
//   ?bot=1              an ordinary player has the buttons
//   ?cam=side           looked at from the side
//   ?film=1             nothing runs by itself: window.yard.step(ticks) goes on by so many ticks and draws once
import { Mover } from '../actors/mover';
import { SpringCamera } from '../actors/camera';
import { Bot, Hand } from '../combat/bot';
import { feel } from '../combat/feel';
import { Fight } from '../combat/fight';
import { Framing } from '../combat/framing';
import { Kit } from '../combat/kit';
import { Waves } from '../combat/waves';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place, type Solid } from '../core/place';
import { GridNav } from '../foes/nav';
import type { Foe } from '../foes/foe';
import { M } from '../metrics';
import { TickClock } from '../render/frames';
import { touchControls } from '../ui/touch';
import { FoeBody, HeroBody } from './bodies';
import { Bits, SteelBlur } from './effects';
import type { Stage } from './stage';

const SIDE = 17, WALL = 3.2;
/** a yard thirty-odd metres across with a wall round it and two low blocks to fight round */
export const YARD: Solid[] = [
  { tone: 'floor', x: 0, y: -0.5, z: 0, hx: SIDE + 1, hy: 0.5, hz: SIDE + 1 },
  ...[-1, 1].flatMap((s): Solid[] => [{ tone: 'wall', x: s * (SIDE + 0.5), y: WALL / 2, z: 0, hx: 0.5, hy: WALL / 2, hz: SIDE + 1 }, { tone: 'wall', x: 0, y: WALL / 2, z: s * (SIDE + 0.5), hx: SIDE, hy: WALL / 2, hz: 0.5 }]),
  { tone: 'wall', x: -8, y: 0.5, z: -6, hx: 1.4, hy: 0.5, hz: 1.4 }, { tone: 'wall', x: 9, y: 0.5, z: 5, hx: 1.2, hy: 0.5, hz: 2 },
];

export async function play(stage: Stage, q: URLSearchParams): Promise<Record<string, unknown>> {
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 6 }, level = Number(q.get('lv') ?? 1) || 1;
  const place = new Place(phys, { solids: YARD, anchors: [], updrafts: [], labels: [], spawn });
  const nav = new GridNav(phys, { min: { x: -SIDE, y: -1, z: -SIDE }, max: { x: SIDE, y: 4, z: SIDE } });
  const hero = new Mover(place, spawn), fight = new Fight({ place, hero, nav, level, seed: q.get('seed') ?? 'yard' });
  const cam = new SpringCamera(phys), framing = new Framing(cam, fight), input = new Input(stage.canvas), body = new HeroBody(fight), people = new Map<Foe, FoeBody>();
  stage.build(YARD); stage.scene.add(body.body.group);
  const dummy = q.get('play') === 'dummy', film = q.get('film') === '1', hand = new Hand(), waves = dummy ? null : new Waves(fight, spawn, q.get('set'));
  const bot = q.get('bot') === '1' ? new Bot(fight, undefined, q.get('seed') ?? 'yard') : null;
  bot?.holds(cam); feel(fight, cam);
  const blur = new SteelBlur(), bits = new Bits();
  stage.scene.add(blur.mesh, bits.mesh);
  fight.on((e) => {
    const me = hero.pos, sin = Math.sin(hero.facing), cos = Math.cos(hero.facing);
    if (e.type === 'hit') {
      const { hit: h } = e, across = h.move === 'cut' || h.move === 'draw cut' ? 1 : h.move === 'back cut' ? -1 : 0;
      // (thrown the way the edge went: across him for a cut, straight on for a thrust)
      const dx = h.dx * (across ? 0.45 : 1) + h.dz * across * 0.9, dz = h.dz * (across ? 0.45 : 1) - h.dx * across * 0.9, at = { x: h.at.x - h.dx * 0.18, y: h.at.y, z: h.at.z - h.dz * 0.18 };
      if (h.blocked) bits.sparks(at, -h.dx * 0.4, -h.dz * 0.4, 14, h.foe.pos.y); else bits.blood(at, dx, dz, h.killed ? 26 : h.heavy ? 20 : 9, h.foe.pos.y);
    }
    if (e.type === 'parry') bits.sparks(e.at, sin * 0.2, cos * 0.2, 18, me.y);
    if (e.type === 'hurt') bits.blood({ x: me.x, y: me.y + 1.2, z: me.z }, -sin, -cos, 8, me.y);
    if (e.type === 'swing' && hero.grounded) bits.dust(me, e.heavy ? 6 : 3);
  });
  const stand = (d: number) => { const f = fight.spawn('cleaver_boy', level, { x: 0, y: M.bodySkin, z: hero.pos.z - d }); f.facing = 0; f.wake = () => {}; return f; };
  if (dummy) stand(2.6);
  const touch = film ? null : touchControls(input, matchMedia('(pointer: coarse)').matches || q.get('touch') === '1'), kit = new Kit(fight);
  let time = 0, down = 0;
  const tick = () => {
    time += M.tick; input.update(time); input.rangedMode = false; fight.thumb = input.device !== 'desktop'; hand.now += M.tick;
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(film ? hand : input, cam);
    fight.fighter.drawn = 'melee';
    waves?.tick(cam.yaw);
    down = fight.fighter.down ? down + M.tick : 0;
    if (dummy && !fight.foes.some((f) => f.alive)) stand(2.6);
  };
  const aside = q.get('cam') === 'side', mid = { x: 0, z: 4.7 };
  const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 };
  const show = (dt: number, k: number) => {
    // (held for a blow, both of them are held: nothing in them goes on)
    const gone = fight.frozen ? 0 : fight.slowed(dt), aspect = stage.camera.aspect;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    framing.update(dt, feet, aspect);
    cam.update(dt, feet, aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
    body.draw(gone, feet);
    for (const f of fight.foes) { let p = people.get(f); if (!p) { people.set(f, (p = new FoeBody(f))); stage.scene.add(p.body.group); } p.draw(gone, feet, fight.fighter.act?.move.id ?? ''); }
    for (const [f, p] of people) if (!fight.foes.includes(f)) { stage.scene.remove(p.body.group); people.delete(f); }
    const c = stage.camera;
    if (aside) {
      // from the side, going along with the two of them and not with each step: this is how footwork is looked at
      const f = [...fight.foes].sort((a, b) => Math.hypot(a.pos.x - feet.x, a.pos.z - feet.z) - Math.hypot(b.pos.x - feet.x, b.pos.z - feet.z))[0]?.pos ?? feet, k2 = 1 - Math.exp(-3 * dt);
      mid.x += ((feet.x + f.x) / 2 - mid.x) * k2; mid.z += ((feet.z + f.z) / 2 - mid.z) * k2;
      c.position.set(mid.x - 7.4, 1.4, mid.z); c.fov = 30; c.lookAt(mid.x, 1.0, mid.z);
    } else { c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); c.fov = cam.fov; }
    c.updateProjectionMatrix();
    const edge = body.edge(); blur.draw(gone, edge?.[0] ?? null, edge?.[1] ?? null); bits.update(gone);
    stage.follow(feet); stage.draw();
  };
  const step = (n = 1) => { for (let i = 0; i < n; i++) { Object.assign(was, hero.pos); tick(); } show(n * M.tick, 1); };
  const resize = () => stage.size(innerWidth, innerHeight, Math.min(devicePixelRatio, 2));
  if (!film) {
    addEventListener('resize', resize); resize();
    const clock = new TickClock(); let last = 0;
    stage.renderer.setAnimationLoop((now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      input.consumeLook(turned); if (!bot) cam.turn(turned.x, turned.y);
      for (let n = clock.advance(fight.pace(dt)); n > 0; n--) { Object.assign(was, hero.pos); tick(); }
      show(dt, clock.between);
      touch?.(hero.hook !== null, kit.now());
    });
  } else { stage.size(Number(q.get('w') ?? 1280), Number(q.get('h') ?? 720), 1); for (let i = 0; i < 40; i++) step(); }
  return { fight, hero, cam, hand, input, bot, waves, step, body, people };
}

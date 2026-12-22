// The duel in a grey room (pages/duel/): Zhen, one hand, and the real buttons.
//   ?fight=first|second  which of her fights (zhen.ts)     ?bot=front|left|any|round|parry  somebody else has the buttons
//   ?film=1              nothing runs by itself: window.duel.step(ticks) goes on so many ticks and draws once
//   ?cam=side            looked at from the side
import * as THREE from 'three/webgpu';
import { NEAR, SpringCamera } from '../actors/camera';
import { Mover } from '../actors/mover';
import { fightCues } from '../audio/fight-cues';
import { HisSounds } from '../audio/his-sounds';
import { Hand } from '../combat/bot';
import { feel } from '../combat/feel';
import { Fight } from '../combat/fight';
import { Framing } from '../combat/framing';
import { Kit } from '../combat/kit';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place, type Solid } from '../core/place';
import { GridNav } from '../foes/nav';
import { M } from '../metrics';
import { TickClock } from '../render/frames';
import { touchControls } from '../ui/touch';
import { HeroBody } from '../yard/bodies';
import { Contact } from '../yard/contact';
import { SteelBlur } from '../yard/effects';
import { Stage } from '../yard/stage';
import { DuelBot, type Style } from './bots';
import { OneOnOne, type OneEvent } from './one';
import type { WayId } from './zhen';

const q = new URLSearchParams(location.search), canvas = document.getElementById('gl') as HTMLCanvasElement, says = document.getElementById('says')!;
const page = window as unknown as { duel: { done: boolean | string } };
page.duel = { done: false };
const R = 9, H = 3;
const ROOM: Solid[] = [
  { tone: 'floor', x: 0, y: -0.5, z: 0, hx: R + 1, hy: 0.5, hz: R + 1 },
  ...[-1, 1].flatMap((s): Solid[] => [{ tone: 'wall', x: s * (R + 0.5), y: H / 2, z: 0, hx: 0.5, hy: H / 2, hz: R + 1 }, { tone: 'wall', x: 0, y: H / 2, z: s * (R + 0.5), hx: R, hy: H / 2, hz: 0.5 }]),
];

async function boot(): Promise<void> {
  const stage = await Stage.make(canvas, { gl: q.get('gl') === '1' }), film = q.get('film') === '1';
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 4 }, place = new Place(phys, { solids: ROOM, anchors: [], updrafts: [], labels: [], spawn });
  const nav = new GridNav(phys, { min: { x: -R, y: -1, z: -R }, max: { x: R, y: 4, z: R } }), id = (q.get('fight') ?? 'first') as WayId, seed = q.get('seed') ?? 'duel';
  const hero = new Mover(place, spawn), fight = new Fight({ place, hero, nav, level: Number(q.get('lv') ?? 1), seed });
  const cam = new SpringCamera(phys), framing = Object.assign(new Framing(cam, fight), { duel: true }), input = new Input(stage.canvas), him = new HeroBody(fight), hand = new Hand(), log: (OneEvent & { at: number })[] = [], at = { x: 0, y: 0, z: 0 };
  let said = 0;
  // (what is said here is only for whoever tries the room: the words of the story are the story's)
  const say = (text: string, secs = 2.6) => { says.textContent = text; said = secs; };
  const tells = (e: OneEvent) => {
    log.push({ ...e, at: fight.time });
    if (e.type === 'clean' && e.n === 1) say('“Good.”');
    if (e.type === 'means' && e.on) say('“All right.”');
    if (e.type === 'left') say('“You always went left.” “You always let me.”', 5);
    if (e.type === 'cut') say(e.left ? `Through. ${e.left} more.` : 'Through.');
    if (e.type === 'over') say(id === 'first' ? 'It is over. She lowers the sword.' : 'It is over. You cut her robe.', 99);
  };
  // (the walls of this room stand round it: straight back is toward one, wherever he is)
  const one = new OneOnOne(fight, id, { start: () => ({ at: { x: 0, y: 0, z: 0 }, facing: 0 }), floor: stage.scene, y: 0 }, tells, him.body);
  if (q.get('head') !== '0') await one.ready();
  const bot = q.get('bot') ? new DuelBot(fight, one.foe, q.get('bot') as Style, seed) : null;
  stage.build(ROOM); stage.scene.add(him.body.group, one.group); feel(fight, cam);
  const blur = new SteelBlur(), contact = new Contact(fight); stage.scene.add(blur.mesh, contact.group);
  const touch = film ? null : touchControls(input, matchMedia('(pointer: coarse)').matches || q.get('touch') === '1'), kit = new Kit(fight);
  const his = film ? null : HisSounds.open(hero, matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop', q); if (his) fightCues(fight, his.audio);
  let time = 0;
  const tick = () => {
    time += M.tick; input.update(time); input.rangedMode = false; fight.thumb = input.device !== 'desktop'; hand.now += M.tick;
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(film ? hand : input, cam);
    one.tick(); fight.fighter.drawn = 'melee';
  };
  const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 }, mid = { x: 0, z: 2 };
  const show = (dt: number, k: number) => {
    const world = film ? dt : fight.slowed(dt), gone = fight.frozen ? 0 : world;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    framing.update(dt, feet, stage.camera.aspect); cam.update(dt, framing.hangs(feet, dt), stage.camera.aspect, undefined, input.move); his?.update(dt, cam);
    him.draw(gone, feet); one.draw(dt, k, world);
    const c = stage.camera;
    if (q.get('cam') === 'side') {
      const e = 1 - Math.exp(-3 * dt); mid.x += ((feet.x + one.foe.pos.x) / 2 - mid.x) * e; mid.z += ((feet.z + one.foe.pos.z) / 2 - mid.z) * e;
      c.position.set(mid.x + 7.4, 1.4, mid.z); c.fov = 30; c.near = NEAR; c.lookAt(mid.x, 1, mid.z);
    } else { c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); c.fov = cam.fov; c.near = cam.near; }
    c.updateProjectionMatrix();
    const edge = him.edge(); blur.draw(gone, edge?.[0] ?? null, edge?.[1] ?? null);
    contact.update(world);
    if (said > 0 && (said -= dt) <= 0) says.textContent = '';
    stage.follow(feet); stage.draw();
  };
  const run = (n = 1) => { for (let i = 0; i < n; i++) { Object.assign(was, hero.pos); tick(); } }, step = (n = 1) => { run(n); show(n * M.tick, 1); };
  Object.assign(page.duel, { fight, hero, him, one, get foe() { return one.foe; }, get her() { return one.her; }, get body() { return one.body; }, hand, bot, log, cam, run, step });
  if (film) { stage.size(Number(q.get('w') ?? 1280), Number(q.get('h') ?? 720), 1); for (let i = 0; i < 40; i++) step(); return; }
  const resize = () => stage.size(innerWidth, innerHeight, Math.min(devicePixelRatio, 2));
  addEventListener('resize', resize); resize();
  const clock = new TickClock(); let last = 0;
  stage.renderer.setAnimationLoop((now: number) => {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
    input.consumeLook(turned); if (!bot) cam.turn(turned.x, turned.y);
    for (let n = clock.advance(fight.pace(dt)); n > 0; n--) { Object.assign(was, hero.pos); tick(); }
    show(dt, clock.between);
    touch?.(hero.hook !== null, kit.now());
  });
}
boot().then(() => { page.duel.done = true; }, (e: unknown) => { page.duel.done = 'error ' + String(e instanceof Error ? e.stack : e); });

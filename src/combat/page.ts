// `?arena=1`: the combat arena, played. Real fights with the real input; nothing on it is staged.
//   (nothing)    level 1, three short waves; Restart and Foes in the corner change all of it by thumb
//   ?lv=1..6     the hero's level and the foes'          ?set=carp   whose waves (waves.ts)
//   ?den=toll    no waves: walk the yards, from one door: toll, alleys, stair, yard, pole, mask, hawk
//   ?foes=8      in the yards, foes of another level     ?weapon=butterfly
//   ?bot=1       an ordinary player (combat/bot.ts) holds the pad       ?live=1   frame readings
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { Mover } from '../actors/mover';
import { PageSound } from '../audio/page';
import { CourierBody } from '../game/courier';
import { headFor } from '../heads/heads';
import { COURIER_OUTFIT } from '../hero/garments';
import { create } from '../hero/hero';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rides } from '../core/rides';
import { clamp, TAU } from '../core/rng';
import { KILL_Y } from '../core/safe-ground';
import { livePanel } from '../dev/live';
import { GridNav } from '../foes/nav';
import { M } from '../metrics';
import { FrameGovernor, TickClock } from '../render/frames';
import { fullRatio, type Tier } from '../render/tier';
import { View } from '../render/view';
import { touchControls } from '../ui/touch';
import { AimHelp } from './aim';
import { buildArena } from './arena';
import { BossView } from './boss-view';
import { Bot } from './bot';
import { RULES } from './data';
import { feel } from './feel';
import { Fight } from './fight';
import { Framing } from './framing';
import { ArenaHud } from './hud';
import { Kit } from './kit';
import { fightLens } from './lens';
import { ArenaMenu } from './menu';
import { FightView } from './view';
import { Waves } from './waves';

export async function bootArena(tier: Tier, q: URLSearchParams): Promise<void> {
  const tag = document.getElementById('tag')!, canvas = document.getElementById('gl') as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
  renderer.shadowMap.enabled = true;
  const [phys] = await Promise.all([Physics.create(), renderer.init()]);
  const backend = (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU';

  const level = clamp(Math.round(Number(q.get('lv') ?? 1)) || 1, 1, 20);
  const arena = buildArena(clamp(Math.round(Number(q.get('foes') ?? level)) || level, 1, 20));
  const place = new Place(phys, arena.geo), nav = new GridNav(phys, arena.bounds);
  const den = arena.dens.find((d) => d.id === q.get('den'));
  // at one fight's door: the walkable spot by the street nearest to it
  const mid = den && { x: (den.box.min.x + den.box.max.x) / 2, y: arena.geo.spawn.y, z: (den.box.min.z + den.box.max.z) / 2 };
  const start = (den && mid && nav.nearest({ x: mid.x === 0 ? 0 : mid.x < 0 ? den.box.max.x + 2 : den.box.min.x - 2, y: mid.y, z: Math.abs(mid.z) > 40 ? den.box.max.z + 3 : mid.z }, 6)) || arena.geo.spawn;
  const hero = new Mover(place, start);
  const fight = new Fight({ place, hero, nav, level, dens: den ? arena.dens : [], wet: arena.wetAt, seed: q.get('seed') ?? 'arena' });
  const rides = new Rides(phys, []), cam = new SpringCamera(phys), framing = new Framing(cam, fight), view = new View(renderer, tier, arena.geo, rides), input = new Input(canvas);
  const show = new FightView(view.scene, view.camera, fight, arena, q.get('stand') === '1' ? undefined : { tier: tier.name === 'phone' ? 'phone' : 'desktop' }), hud = new ArenaHud(fight, view.camera, false, show);
  // (the real Courier: a capsule says nothing of how a blow feels)
  let gone = 0;
  if (q.get('stand') !== '1') {
    const heads = tier.name === 'phone' ? 'heroPhone' : 'hero', body = create({}, 1, heads, { head: headFor({ params: {}, seed: 1, tier: heads, outfit: COURIER_OUTFIT }) }), courier = new CourierBody(body, hero, fight, rides, () => null);
    view.setBody(body.group);
    show.sword = body.sword;
    view.onPose = (_m, feet, _shown, k) => courier.draw(gone, feet, null, k);
  }
  const bot = q.get('bot') === '1' ? new Bot(fight, undefined, q.get('seed') ?? 'arena') : null;
  if (q.get('weapon') === 'butterfly' && fight.fighter.has('butterfly')) fight.fighter.melee = 'butterfly';
  if (mid) cam.yaw = Math.atan2(-(mid.x - start.x), -(mid.z - start.z));
  bot?.holds(cam);
  const waves = den ? null : new Waves(fight, start, q.get('set'));
  const kit = new Kit(fight), aim = new AimHelp(cam, fight), drawTouch = touchControls(input, matchMedia('(pointer: coarse)').matches || q.get('touch') === '1');
  const go = (change: Record<string, string | null>) => {
    const u = new URL(location.href);
    for (const [k, v] of Object.entries(change)) if (v === null) u.searchParams.delete(k); else u.searchParams.set(k, v);
    return u;
  };
  const menu = new ArenaMenu({ level: Math.min(level, 6), set: waves?.set.id ?? 'carp' }, {
    restart: () => { if (waves) waves.restart(); else fight.revive(start); },
    pick: (p) => {
      const u = go({ lv: `${p.level}`, set: p.set, den: null, foes: null });
      // a hero's level is fixed for their life, so another level is another page; other foes are not
      if (waves && p.level === level) { history.replaceState(null, '', u); waves.restart(p.set); } else location.assign(u);
    },
    yards: (lv) => location.assign(go({ lv: `${lv}`, set: null, den: 'toll', foes: null })),
  });

  const resize = () => view.resize(innerWidth, innerHeight, fullRatio(tier, innerWidth, innerHeight, devicePixelRatio));
  addEventListener('resize', resize);
  resize();
  const size = () => `${canvas.width}x${canvas.height}`;
  const live = q.get('live') === '1' ? livePanel(tier.fps, () => `${tier.name} tier, ${backend}, ${size()}`) : null;

  feel(fight, cam);
  const boss = new BossView(view.scene, view.camera, fight, cam);

  let time = 0, downFor = 0, stop = 0;
  const rooms = [...(den ? [den] : []), ...arena.dens.filter((d) => d !== den)];
  let room = 0, roomT = 0;
  const tick = () => {
    time += M.tick;
    input.update(time);
    input.rangedMode = fight.fighter.drawn === 'ranged';
    fight.thumb = input.device !== 'desktop';
    if (bot) {
      // on to the next yard when this one is quiet
      roomT += M.tick;
      if (!fight.fighting && (roomT > 25 || fight.dens.cleared(rooms[room].id))) { room = (room + 1) % rooms.length; roomT = 0; }
      const b = rooms[room].box;
      if (!waves) bot.goal = nav.nearest({ x: (b.min.x + b.max.x) / 2, y: arena.geo.spawn.y, z: (b.min.z + b.max.z) / 2 }, 6);
      bot.think();
      fight.tick(bot.hand, bot.look);
    } else fight.tick(input, cam);
    downFor = fight.fighter.down ? downFor + M.tick : 0;
    if (waves) waves.tick(cam.yaw);
    if ((!waves && downFor > 2.5) || hero.pos.y < KILL_Y) { if (waves) waves.restart(); else fight.revive(start); }
    if (hero.st === 'stun' && !stop) cam.shake(0.5);
    stop = hero.st === 'stun' ? 1 : 0;
  };

  const sound = new PageSound(q, tier.name);
  sound.fight(fight);
  const governor = new FrameGovernor(tier.fps), clock = new TickClock(), was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 };
  let last = 0;
  // a phone's page has no words where the thumbs are; a desk's has the keys, at the foot of the page
  tag.textContent = bot ? 'a bot is playing' : 'WASD and mouse. Click cuts, right click or C cuts heavy\nF crossbow (right click sights, hold to charge), 1 swaps blades\nShift dodge, Space jump, Q hook, a cut in the air is a drop strike';
  Object.assign(tag.style, { top: 'auto', bottom: 'calc(var(--safe-bottom) + 10px)' });
  renderer.setAnimationLoop((now: number) => {
    if (!governor.due(now)) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0, f = fight.fighter;
    last = now; gone = menu.open ? 0 : fight.slowed(dt);
    input.consumeLook(turned);
    input.blocked = menu.open;
    tag.style.display = document.body.classList.contains('touch') ? 'none' : '';
    // down the sights, and over a foe for a thumb, the same drag turns less
    if (!bot) cam.turn(turned.x * aim.slow, turned.y * aim.slow);
    if (!menu.open && !bot) aim.update(dt);
    for (let n = clock.advance(menu.open ? 0 : fight.pace(dt)); n > 0; n--) { Object.assign(was, hero.pos); tick(); }
    const k = clock.between;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    const aspect = innerWidth / innerHeight;
    framing.update(dt, feet, aspect);
    cam.update(dt, feet, aspect, fight.fighting || f.fp > 0 ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
    const arm = cam.arm;
    cam.arm = fightLens(cam, phys, feet, aspect, f.fp, f.sights);
    show.draw(fight.slowed(dt), cam);
    const shot = boss.lens(dt, aspect);
    view.draw(hero, feet, shot ?? cam, k);
    boss.draw(fight.slowed(dt));
    cam.arm = arm;
    hud.title = waves?.title ?? `Level ${level}${arena.dens[0].level !== level ? `, foes ${arena.dens[0].level}` : ''}, the yards`;
    hud.word = waves ? waves.word : f.down ? 'Down' : '';
    hud.draw(dt, cam);
    sound.draw(dt, cam.eye, cam.look.yaw, !menu.open);
    drawTouch(hero.hook !== null, kit.now());
    live?.(now);
  });
  (window as any).__arena = { fight, hero, cam, bot, waves, input, view, arena, rules: RULES, turn: TAU, sound };
}

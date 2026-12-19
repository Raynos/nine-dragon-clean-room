// `?arena=1`: the combat arena, played. Real fights with the real input; nothing on it is staged.
//   ?lv=1..6     the hero's level and the foes'          ?foes=8   foes of another level
//   ?den=toll    start at one fight: toll, alleys, stair, yard, pole, mask, hawk
//   ?bot=1       an ordinary player (combat/bot.ts) holds the pad       ?weapon=butterfly
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../actors/camera';
import { Mover } from '../actors/mover';
import { Input } from '../core/input';
import { Physics } from '../core/physics';
import { Place } from '../core/place';
import { Rides } from '../core/rides';
import { clamp, damp, TAU } from '../core/rng';
import { KILL_Y } from '../core/safe-ground';
import { livePanel } from '../dev/live';
import { GridNav } from '../foes/nav';
import { M } from '../metrics';
import { FrameGovernor, TickClock } from '../render/frames';
import type { Tier } from '../render/tier';
import { View } from '../render/view';
import { buildArena } from './arena';
import { Bot } from './bot';
import { RULES, WEAPONS } from './data';
import { Fight } from './fight';
import { Framing } from './framing';
import { ArenaHud } from './hud';
import { fightLens } from './lens';
import { FightView } from './view';

export async function bootArena(tier: Tier, q: URLSearchParams): Promise<void> {
  const tag = document.getElementById('tag')!, canvas = document.getElementById('gl') as HTMLCanvasElement;
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL: q.get('gl') === '1' });
  renderer.shadowMap.enabled = true;
  const [phys] = await Promise.all([Physics.create(), renderer.init()]);
  const backend = (renderer.backend as { isWebGLBackend?: boolean }).isWebGLBackend ? 'WebGL2' : 'WebGPU';

  const level = clamp(Math.round(Number(q.get('lv') ?? 3)) || 3, 1, 20);
  const arena = buildArena(clamp(Math.round(Number(q.get('foes') ?? level)) || level, 1, 20));
  const place = new Place(phys, arena.geo), nav = new GridNav(phys, arena.bounds);
  const den = arena.dens.find((d) => d.id === q.get('den'));
  // at one fight's door: the walkable spot by the street nearest to it
  const mid = den && { x: (den.box.min.x + den.box.max.x) / 2, y: arena.geo.spawn.y, z: (den.box.min.z + den.box.max.z) / 2 };
  const start = (den && mid && nav.nearest({ x: mid.x === 0 ? 0 : mid.x < 0 ? den.box.max.x + 2 : den.box.min.x - 2, y: mid.y, z: Math.abs(mid.z) > 40 ? den.box.max.z + 3 : mid.z }, 6)) || arena.geo.spawn;
  const hero = new Mover(place, start);
  const fight = new Fight({ place, hero, nav, level, dens: arena.dens, wet: arena.wetAt, seed: q.get('seed') ?? 'arena' });
  const cam = new SpringCamera(phys), framing = new Framing(cam, fight), view = new View(renderer, tier, arena.geo, new Rides(phys, [])), input = new Input(canvas);
  const show = new FightView(view.scene, view.camera, fight, arena), hud = new ArenaHud(fight, view.camera);
  const bot = q.get('bot') === '1' ? new Bot(fight, undefined, q.get('seed') ?? 'arena') : null;
  if (q.get('weapon') === 'butterfly' && fight.fighter.has('butterfly')) fight.fighter.melee = 'butterfly';
  if (mid) cam.yaw = Math.atan2(-(mid.x - start.x), -(mid.z - start.z));
  if (bot) bot.look.yaw = cam.yaw;

  const resize = () => view.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, tier.maxDpr));
  addEventListener('resize', resize);
  resize();
  const size = () => `${canvas.width}x${canvas.height}`, name = () => `${tier.name} tier, ${backend}, ${size()}, held to ${tier.fps} fps`;
  const live = q.get('live') === '1' ? livePanel(tier.fps, () => `${tier.name} tier, ${backend}, ${size()}`) : null;

  fight.on((e) => {
    if (e.type === 'hurt') cam.shake(e.tell.attack.heavy ? 0.55 : 0.3);
    if (e.type === 'drop_strike') cam.shake(0.6);
    if (e.type === 'hit' && e.hit.stop >= 5) cam.shake(0.22);
    if (e.type === 'fire') { cam.shake(e.charged ? 0.25 : 0.08); cam.turn(0, e.charged ? -0.03 : -0.006); }
  });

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
      bot.goal = nav.nearest({ x: (b.min.x + b.max.x) / 2, y: arena.geo.spawn.y, z: (b.min.z + b.max.z) / 2 }, 6);
      bot.think();
      fight.tick(bot.hand, bot.look);
      cam.yaw = bot.look.yaw; cam.pitch = fight.fighter.fp > 0 ? bot.look.pitch : damp(cam.pitch, -0.16, 4, M.tick);
    } else fight.tick(input, cam);
    downFor = fight.fighter.down ? downFor + M.tick : 0;
    if (downFor > 2.5 || hero.pos.y < KILL_Y) fight.revive(start);
    if (hero.st === 'stun' && !stop) cam.shake(0.5);
    stop = hero.st === 'stun' ? 1 : 0;
  };

  const governor = new FrameGovernor(tier.fps), clock = new TickClock(), was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 };
  let last = 0, tagged = 0;
  renderer.setAnimationLoop((now: number) => {
    if (!governor.due(now)) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0, f = fight.fighter;
    last = now;
    input.consumeLook(turned);
    // down the sights, and over a foe for a thumb, the same drag turns less
    const ease = (1 - 0.45 * f.sights) * (fight.thumb && f.aimFoe && f.fp > 0.5 ? 0.6 : 1);
    if (!bot) cam.turn(turned.x * ease, turned.y * ease);
    for (let n = clock.advance(dt); n > 0; n--) { Object.assign(was, hero.pos); tick(); }
    const k = clock.between;
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    const aspect = innerWidth / innerHeight;
    framing.update(dt, feet, aspect);
    cam.update(dt, feet, aspect, fight.fighting || f.fp > 0 ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) });
    const arm = cam.arm;
    cam.arm = fightLens(cam, phys, feet, aspect, f.fp, f.sights);
    show.draw(dt, cam);
    view.draw(hero, feet, cam, k);
    cam.arm = arm;
    hud.draw(dt, cam);
    live?.(now);
    if (now - tagged > 250) {
      tagged = now;
      const keys = tier.name === 'desktop' && !bot ? '\nWASD, mouse; click cut, right or C heavy; F crossbow (right: sights, hold to charge); 1 swords; Shift dodge, Space jump, Q hook; cut in the air: drop strike' : '';
      tag.textContent = `${name()}\nlevel ${level}${arena.dens[0].level !== level ? `, foes ${arena.dens[0].level}` : ''}, ${WEAPONS[f.weapon.id].name}${bot ? ', bot playing' : ''}, attackers ${fight.director.attackers} of 2${keys}`;
    }
  });
  (window as any).__arena = { fight, hero, cam, bot, view, arena, rules: RULES, turn: TAU };
}

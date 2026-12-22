// Whole fights, climbs and falls through the game's own cameras, as a player would have them: what the steady-camera test looks at.
import { SpringCamera } from '../../src/actors/camera';
import { ORDINARY } from '../../src/combat/bot';
import { Framing } from '../../src/combat/framing';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { clamp } from '../../src/core/rng';
import type { KindId } from '../../src/foes/data';
import { TalkCam } from '../../src/game/talk-cam';
import { M } from '../../src/metrics';
import { ClimbBot } from '../../src/move/climb-bot';
import { Climber } from '../../src/move/climber';
import { FallCam } from '../../src/move/fall-cam';
import { buildClimbYard, type LaneId } from '../../src/move/yard';
import { box, rig } from '../bot';
import { ring } from '../combat/ring';
import { Hands } from '../move/hands';
import { Watch } from './watch';

export const WIDE = 16 / 9, TALL = 402 / 874;
const WALLS = [box(-0.95, 53, 0, 0.2, 3, 14), box(0.95, 53, 0, 0.2, 3, 14)], BACK = [box(0, 53, 0.8, 8, 3, 0.2), box(0, 50.6, -2.8, 8, 0.6, 0.2), box(-8, 53, -1, 0.2, 3, 2), box(8, 53, -1, 0.2, 3, 2)];
const FIGHTS: Record<string, { boxes?: ReturnType<typeof box>[]; foes: [KindId, number, number][] }> = {
  open: { foes: [['cleaver_boy', -4, -6], ['cleaver_boy', 0, -7], ['toll_shooter', 4, -7]] },
  elite: { foes: [['red_pole', 0, -7]] },
  lane: { boxes: WALLS, foes: [['cleaver_boy', 0, -7], ['cleaver_boy', 0, 9], ['painted_knife', 0, -11], ['visor_blade', 0, 12]] },
  wall: { boxes: BACK, foes: [['cleaver_boy', -2.5, -1.8], ['visor_blade', 2.5, -1.8], ['cleaver_boy', 5, -1]] },
};
export const FIGHT_IDS = Object.keys(FIGHTS);

/** a fight from its first moment to its end, by a bot that looks about with its thumb */
export async function fight(id: string, aspect: number, fps: number, seed = 1): Promise<Watch> {
  const d = FIGHTS[id], r = await ring({ level: 3, seed, boxes: d.boxes });
  for (const [k, x, z] of d.foes) r.fight.spawn(k, 3, { x, y: 50, z }).wake();
  r.play(ORDINARY, seed, { ranged: false, hook: false, heavy: true });
  let w: Watch | null = null, framing: Framing | null = null;
  r.film(aspect, fps, (cam) => { w!.see(1 / fps, cam.hub, `${r.hero.st}${r.fighter.act ? ' ' + r.fighter.act.move.id : ''}`, r.fight.phys); }, (cam, dt) => { w ??= new Watch(cam); (framing ??= new Framing(cam, r.fight)).update(dt, r.hero.pos, aspect); });
  r.run(40, () => r.fighter.down || (r.fight.time > 4 && !r.fight.fighting));
  return w!;
}

const course = buildClimbYard();
/** a page's own frame: so many ticks as are due, then the cameras, with him drawn where he is between two ticks */
function shown(hero: Climber, phys: Physics, aspect: number, fps: number, yaw: number, tick: (look: SpringCamera) => void) {
  const cam = new SpringCamera(phys), over = new FallCam(hero, cam), w = new Watch(cam), at: Vec = { ...hero.pos }, was: Vec = { ...hero.pos };
  cam.yaw = yaw;
  hero.onMove = ((old) => (e) => { old?.(e); if (e.type === 'die') w.cut(); })(hero.onMove);
  let due = 0;
  return { w, cam, frame(): void {
    const dt = 1 / fps;
    for (due += dt * hero.pace; due >= M.tick - 1e-9; due -= M.tick) { Object.assign(was, hero.pos); tick(cam); }
    const k = clamp(due / M.tick, 0, 1);
    for (const a of ['x', 'y', 'z'] as const) at[a] = was[a] + (hero.pos[a] - was[a]) * k;
    over.update(dt, aspect);
    cam.update(dt, at, aspect, hero.grounded || hero.st === 'wallrun' || hero.st === 'glide' ? { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) } : undefined);
    w.see(dt, cam.hub, `${hero.st}${hero.grounded ? ' on the ground' : ''}`, phys);
  } };
}
/** up the whole 100 m tower */
export async function climb(aspect: number, fps: number): Promise<Watch> {
  const place = new Place(await Physics.create(), course.geo), hero = new Climber(place, course.geo.spawn, Math.PI, course.catches), bot = new ClimbBot(hero);
  hero.umbrella = false;
  const s = shown(hero, place.phys, aspect, fps, 0, (look) => { bot.think(look); hero.tick(bot.pad, look); place.phys.step(); });
  for (let n = 0; n < fps * 240 && !bot.done && !hero.dead; n++) s.frame();
  if (!bot.done) throw new Error(`the bot is still on leg ${bot.leg}`);
  return s.w;
}
/** off an edge and down to whatever ends it, and 2 s more; `way`: the way he steers */
export async function fall(drop: number, lane: LaneId, aspect: number, fps: number, way = 0): Promise<Watch> {
  const place = new Place(await Physics.create(), course.geo), d = course.drops[drop], h = new Hands(place, { x: d.x[lane], y: d.height + 0.05, z: d.edge - 6 }, course.catches, 0);
  h.hero.umbrella = false; h.stick(0, 1);
  let after = 0;
  const s = shown(h.hero, place.phys, aspect, fps, Math.PI, (look) => { h.look.yaw = look.yaw; if (h.hero.drop > 3) h.stick(Math.sin(way) * 0.7, Math.cos(way) * 0.7); else if (!h.hero.grounded || h.hero.pos.y > d.height - 1) h.stick(0, 1); else h.pad.push(0, 0); h.tick(); });
  for (let n = 0; n < fps * 20 && after < fps * 2 && !h.hero.dead; n++) { s.frame(); if (h.hero.grounded && h.hero.pos.y < d.height - 1) after++; }
  return s.w;
}
export const DROPS = course.drops;

/** ten places with hardly room for two people and a camera: walls (x, y, z and half sizes, the floor at 0), where he stands and where they do */
export const TIGHT: Record<string, { walls: number[][]; him: [number, number]; them: [number, number][] }> = {
  'a passage 1.2 m wide': { walls: [[-0.8, 1.5, 0, 0.2, 1.5, 9], [0.8, 1.5, 0, 0.2, 1.5, 9]], him: [0, 1], them: [[0, -0.6]] },
  'across a passage': { walls: [[-1.2, 1.5, 0, 0.2, 1.5, 9], [1.2, 1.5, 0, 0.2, 1.5, 9]], him: [-0.6, 0], them: [[0.65, 0.2]] },
  'a lift, 1.6 m square': { walls: [[-1, 1.3, 0, 0.2, 1.3, 1.2], [1, 1.3, 0, 0.2, 1.3, 1.2], [0, 1.3, -1, 1.2, 1.3, 0.2], [0, 1.3, 1, 1.2, 1.3, 0.2], [0, 2.7, 0, 1.2, 0.1, 1.2]], him: [0.4, 0.45], them: [[-0.4, -0.45]] },
  'over a counter': { walls: [[0, 0.5, 0, 1.6, 0.5, 0.3], [0, 1.5, -1.8, 1.6, 1.5, 0.2], [-1.8, 1.5, -0.6, 0.2, 1.5, 1.4], [1.8, 1.5, -0.6, 0.2, 1.5, 1.4], [0, 1.5, 2, 3, 1.5, 0.2]], him: [0, 0.8], them: [[0, -0.9]] },
  'his back in a corner': { walls: [[0.7, 1.5, 0, 0.2, 1.5, 4], [0, 1.5, 0.75, 4, 1.5, 0.2]], him: [0.1, 0.15], them: [[-1, -1.2]] },
  'their back in a corner': { walls: [[-0.7, 1.5, 0, 0.2, 1.5, 4], [0, 1.5, -0.75, 4, 1.5, 0.2]], him: [1.1, 1.3], them: [[-0.1, -0.15]] },
  'under a low roof': { walls: [[0, 2.15, 0, 6, 0.1, 6], [-1.5, 1, 0, 0.2, 1, 6]], him: [0, 0.8], them: [[0, -0.8]] },
  'in a doorway': { walls: [[-2.6, 1.5, 0, 2, 1.5, 0.15], [2.6, 1.5, 0, 2, 1.5, 0.15], [0, 2.6, 0, 0.6, 0.5, 0.15]], him: [0, 0.9], them: [[0, -0.9]] },
  'between two, in a room 2.4 m square': { walls: [[-1.4, 1.4, 0, 0.2, 1.4, 1.6], [1.4, 1.4, 0, 0.2, 1.4, 1.6], [0, 1.4, -1.4, 1.6, 1.4, 0.2], [0, 1.4, 1.4, 1.6, 1.4, 0.2]], him: [0, 0.7], them: [[-0.8, -0.7], [0.8, -0.6]] },
  'between two, one behind him, among posts': { walls: [[-1.1, 1.5, 0.6, 0.15, 1.5, 0.15], [1.1, 1.5, -0.6, 0.15, 1.5, 0.15], [0.9, 1.5, 1.5, 0.15, 1.5, 0.15], [-2, 1.5, 0, 0.2, 1.5, 5]], him: [0, 0], them: [[0.1, -1.5], [-0.3, 1.6]] },
};
/** He looks about, somebody speaks to him for 8 s (two of them: by turns, 2 s each), and then the camera is his again. */
export async function talk(place: string, aspect: number, fps: number): Promise<Watch> {
  const d = TIGHT[place], { phys } = await rig(d.walls.map(([x, y, z, hx, hy, hz]) => box(x, y, z, hx, hy, hz))), cam = new SpringCamera(phys), over = new TalkCam(cam, phys), w = new Watch(cam), feet = { x: d.him[0], y: 0.02, z: d.him[1] }, dt = 1 / fps;
  cam.yaw = Math.atan2(d.him[0] - d.them[0][0], d.him[1] - d.them[0][1]) + 0.6;
  for (let t = 0; t < 12; t += dt) {
    const who = t < 1.5 || t > 9.5 ? null : Math.floor((t - 1.5) / 2) % d.them.length, at = who === null ? null : { x: d.them[who][0], y: 0.02, z: d.them[who][1] };
    cam.shot.boom = 1; over.update(dt, who, at, feet, aspect); cam.update(dt, feet, aspect); w.see(dt, cam.hub, who === null ? 'play' : `they talk, ${who}`, phys);
  }
  return w;
}

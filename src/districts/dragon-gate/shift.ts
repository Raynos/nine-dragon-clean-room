// The pot, the long pole and the tray meet at the turn above the west stalls. The three
// travellers keep a city-time schedule. The two bearers alone wait on the player.
import type { Vec } from '../../core/hook';
import { clamp, smooth } from '../../core/rng';
import type { Pose } from '../../crowd/poses';
import type { Live } from '../../crowd/view';
import type { RGB } from '../../town/clothes';
import { DAY } from '../../zone/clock';
import { along, type Day } from '../../zone/neighbourhood/dragon-gate/day';
import { FRUIT, HEAD, PARADE } from '../../zone/neighbourhood/dragon-gate/orders';
import { brings } from '../../zone/people';
import { both } from './dragon';

type Point = readonly [number, number, number];
type Path = readonly Point[];
// The turn takes the width of one pole. Seven comes first, Sing waits with his back to
// the posts, Lai lets both of them go ahead. The reverse journey passes in the same order.
const seven: Path = [
  [0, -11.8, 90.45], [10, -11.8, 90.45], [13, -9.32, 90.42], [22, -9.32, 98.2],
  [25, -10.88, 100.1], [27, -11.22, 101.8], [55, -11.24, 129.46], [69, -11.21, 143.3],
  [73, -8.4, 145.75], [85, -8.4, 145.75],
];
const sing: Path = [
  [0, -1.7, 130.28], [7, -1.7, 130.28], [14, -11.29, 129.65],
  [32, -11.4, 102.02], [33.8, -10.62, 100.5], [37, -8.3, 99.25],
  [43, -8.3, 99.25], [47, -10.67, 100.54], [49, -11.49, 102.33],
  [68, -11.53, 129.21], [73, -6.24, 129.59], [85, -6.24, 129.59],
];
const lai: Path = [
  [0, -4.72, 100.1], [26, -4.72, 100.1], [29, -6.48, 99.62], [32, -9.75, 99.31],
  [37, -9.75, 99.31], [39, -10.9, 100.3], [41, -11.6, 101.74],
  [46, -12.67, 106.34], [61, -12.67, 106.34], [67, -11.6, 101.74],
  [69, -10.9, 100.3], [72, -9.45, 99], [77, -4.72, 100.1], [85, -4.72, 100.1],
];
const step = (path: Path, t: number) => {
  const out = along(path, t <= 85 ? t : 170 - t);
  if (t > 85) out.yaw += Math.PI;
  return out;
};
export function shiftAt(hour: number) {
  const t = (hour / 24 * Math.round(DAY / 170) * 170) % 170;
  return { a: step(seven, t), b: step(sing, t), c: step(lai, t), leg: Math.min(t, 170 - t) };
}
// Seven puts the last red stool aside by the east wall of the tea house.
export const LAST = { x: -8.62, z: 96.1 };
const toRing: Path = [
  [0, LAST.x, LAST.z], [12, LAST.x, LAST.z], [13.6, -7.8, 95.14],
  [17.3, -3.56, 94.62], [19, -1.67, 94.63], [27, -1.67, 94.63],
];

const OLD: RGB = [.17, .19, .28], JADE: RGB = [.04, .29, .21], ORANGE: RGB = [.66, .19, .04], RED: RGB = [.56, .052, .024];
const voice = ['granny', 'porter', 'shop', 'skewer', 'tiles', 'bun'] as const;
function hand(id: string, n: number, coat: RGB, child = false): Live {
  return {
    who: { id: 'dragon-gate/day/' + id, role: 'watcher', voice: voice[n % voice.length]!, seed: 13840 + 19 * n, pace: 0,
      stops: [], walks: [], ...(child ? { kind: 'child' as const } : {}) },
    pos: { x: 0, y: 250.03, z: 0 }, vel: { x: 0, y: 0, z: 0 }, facing: 0, doing: 'stand', look: null, far: 0,
    idle: true, act: null, job: null, pose: null, holds: [], wears: { coat, trim: [.73, .51, .22], legs: [.062, .045, .05] },
  };
}
type Place = { x: number; z: number; yaw: number; y?: number };
const place = (x: number, z: number, yaw = 0, y = 250.03): Place => ({ x, z, yaw, y });
const AHEAD: Partial<Record<Pose, Live['holds']>> = {
  fan: ['fan'], pole: ['pole'], crate: ['crate'], rakes: ['rod'], bag: ['bag'], bowl: ['bowl', 'sticks'],
};
const EMPTY: NonNullable<Live['holds']> = [];

/** Feet in motion follow their old ground, free of a visitor's shoulders. Table workers stay put. */
function puts(who: Live, q: Place, dt: number, pose: Live['pose'], avoid?: Vec, watch?: Vec | null): void {
  let { x, z } = q;
  const y = q.y ?? 250.03;
  if (avoid && Math.abs(y - avoid.y) < 1.3) {
    const dx = x - avoid.x, dz = z - avoid.z, d = Math.hypot(dx, dz);
    if (d < .89) {
      const f = 1 - d / .89, side = Math.cos(q.yaw) * dx - Math.sin(q.yaw) * dz > 0 ? 1 : -1;
      x += Math.cos(q.yaw) * side * f * .89; z -= Math.sin(q.yaw) * side * f * .89;
    }
  }
  const dx = x - who.pos.x, dz = z - who.pos.z, v = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
  const walk = v > .12 && v < 6;
  who.vel.x = walk ? dx / dt : 0; who.vel.z = walk ? dz / dt : 0; who.doing = walk ? 'walk' : 'stand';
  who.pos.x = x; who.pos.z = z; who.pos.y = y;
  who.look = watch ?? null; who.stare = 0;
  who.facing = watch ? Math.atan2(watch.x - x, watch.z - z) : q.yaw;
  who.pose = pose; who.holds = typeof pose === 'string' ? AHEAD[pose] ?? EMPTY : EMPTY;
}

// Unlike the general crowd, the three market porters work to a shared
// timetable. Step across the route as the umbrella brakes, then drift
// back onto the same round without stopping the other two porters.
class Passing {
  private offset = 0;
  put(who: Live, q: Place, dt: number, pose: Live['pose'], hero: Vec, vel?: Vec): void {
    const high = hero.y - (q.y ?? 250.03);
    const coming = vel && vel.y < -.62 && high >= 0 && high < 3.65;
    if (!coming && !this.offset) { puts(who, q, dt, pose, hero); return; }
    const c = Math.cos(q.yaw), s = Math.sin(q.yaw);
    let want = 0;
    if (coming || Math.abs(high) < 1.3) {
      const lead = coming ? (1 - Math.exp(-1.5 * high / -vel.y)) / 1.5 : 0;
      const dx = q.x - hero.x - (vel?.x ?? 0) * lead, dz = q.z - hero.z - (vel?.z ?? 0) * lead;
      const across = dx * c - dz * s, ahead = -dx * s - dz * c;
      const side = Math.abs(this.offset) > .1 ? Math.sign(this.offset) : across > 0 ? 1 : -1;
      want = side * clamp(1.16 - side * across, 0, .72) * smooth(1.75, .44, Math.abs(ahead - .38));
    }
    const change = (want - this.offset) * (1 - Math.exp(-9 * dt));
    this.offset += clamp(change, -dt * 1.32, dt * 1.32);
    if (Math.abs(this.offset) < .003 && !want) this.offset = 0;
    puts(who, place(q.x + this.offset * c, q.z - this.offset * s, q.yaw, q.y), dt, pose);
  }
}

export class Shift {
  private readonly kettle = new Passing();
  private readonly pole = new Passing();
  private readonly tray = new Passing();
  readonly seven = hand('seven', 0, OLD);
  readonly sing = hand('sing', 1, JADE);
  readonly lai = hand('lai', 2, ORANGE);
  readonly vendor = hand('canopy', 3, RED);
  readonly keeper = hand('counter', 4, JADE);
  readonly sweep = hand('sweep', 5, JADE);
  stroke = 0;
  private readonly brush: Live['pose'] = d => {
    const c=Math.cos(this.stroke), s=Math.sin(this.stroke);
    both(d,[.031*c+.393*s,.855,.393*c-.031*s],[-.046*c+.215*s,1.103,.215*c+.046*s]);
  };
  readonly teacher = hand('teacher', 6, OLD);
  readonly regular: Live = { ...hand('regular', 13, JADE), seat: .43 };
  readonly trainee: Live = { ...hand('return', 14, OLD), seat: .43 };
  readonly left = hand('jaw', 7, RED);
  readonly right = hand('pole', 8, ORANGE);
  readonly children = [hand('orange', 9, RED, true), hand('peel', 10, JADE, true)];
  readonly west = [hand('fish', 11, OLD), hand('purse', 12, JADE)];
  readonly live: Live[] = [];
  private bar = 1;
  private readonly grip: Live['pose'] = d => both(d, [.11, this.bar, .3], [-.11, this.bar, .3]);
  private readonly pot: Live['pose'] = d => both(d, [.05, 1.17, .33], [-.08, .91, .33]);
  private readonly teach: Live['pose'] = (d, t) => {
    const reach = .19 * Math.sin(t * 1.74);
    both(d, [.2 + reach, 1.1 + reach, .32], [-.2 + reach, 1.1 - reach, .32]);
  };
  begin(scene: object): () => void {
    const box = { min: { x: -15, y: 226, z: 85 }, max: { x: 10, y: 254, z: 147 } };
    return brings(scene, { on: 'dragon-gate', box, wakes: 40, mute: true, arrivals: true, sitters: this.west, now: () => this.live });
  }
  tick(day: Day, hero: Vec, dt: number, glide?: Vec): void {
    const { carry: q, life, time, bounced, thief } = day;
    const { a, b, c, leg } = shiftAt(day.hour);
    const teaching = q.inside && q.rest, feeding = q.outside && q.rest;
    this.live.length = 0;
    // During the slow rehearsal the onlookers give the two performers room.
    this.live.push(this.seven, this.sing, this.lai, this.vendor, this.keeper, this.sweep, this.regular, ...this.west);
    this.kettle.put(this.seven, a, dt, this.pot, hero, glide);
    this.pole.put(this.sing, b, dt, leg < 7 ? 'up' : leg >= 73 ? 'rakes' : 'pole', hero, glide);
    this.tray.put(this.lai, c, dt, leg < 26 ? 'over' : leg >= 46 && leg < 61 ? 'bowl' : 'crate', hero, glide);
    puts(this.vendor, place(4.4, 119.78, Math.PI, 231.58), dt, bounced ? 'flings' : 'calls', undefined, bounced ? hero : null);
    puts(this.keeper, place(7.35, 108.25, .5, 226.03), dt, day.life.read(FRUIT)?.result ? 'bowl' : 'over');
    for (const [i, w] of this.west.entries()) {
      w.gaze = w.expression = null;
      const z = 111.1 + i * 7;
      const sees = thief && Math.abs(thief.z - z) < 7;
      puts(w, place(-13.02, z, Math.PI / 2), dt, sees ? 'points' : i ? 'listen' : 'fold', undefined, sees ? thief : null);
    }
    // The broom sweeps an ellipse between the shelf and the table. A heel shifts its path.
    const u = time * .35;
    this.stroke = .48*Math.sin(time*2.48)*(.81+.19*Math.sin(time*.36));
    puts(this.sweep, place(3.6 + Math.sin(u) * 2, 136.75 + Math.cos(u) * 1.33, u + Math.PI / 2, 250.11), dt, this.brush, hero);
    // A previous opponent gives up the stool, waits for the regular to sit, then enters the Ring.
    // Neither the gesture nor the seat starts a fight.
    const open = day.afterRing, t = time % 54, moment = Math.min(t, 54 - t);
    const takes = open ? Math.max(0, Math.min(1, (moment - 13.7) / 1.6)) : Math.max(0, Math.min(1, (leg - 8) / 2));
    puts(this.regular, place(LAST.x, LAST.z + (1 - takes) * 1.2, Math.PI), dt, takes === 1 ? 'cup' : 'listen');
    if (takes === 1) this.regular.doing = 'sit';
    if (open) {
      this.live.push(this.trainee);
      puts(this.trainee, along(toRing, moment), dt, moment < 10 ? 'cup' : moment < 14 ? 'up' : 'proud');
      if (moment < 10) this.trainee.doing = 'sit';
      if (t > 27 && moment > 12) this.trainee.facing += Math.PI;
    }
    if (life.read(PARADE)?.result !== 'won') return;
    if (teaching) {
      this.live.push(this.teacher);
      puts(this.teacher, place(-4.54, 136.85, 1.48 + Math.sin(time * 1.74) * .48, 250.11), dt, this.teach);
    }
    if (feeding) {
      this.live.push(...this.children);
      for (const [i, child] of this.children.entries()) {
        const give = ((time / 2.6) | 0) % 2 === i;
        puts(child, place(-4 + (i ? -.45 : .45), 130.27 + (give ? .15 : 0), i ? .32 : -.32), dt, give ? 'up' : 'points');
      }
    }
    if (feeding || teaching) return;
    if (q.atDoor && !q.slow) {
      this.live.push(this.teacher);
      puts(this.teacher, place(3.8, 130.67, -1.31), dt, 'calls');
    }
    const active = life.read(HEAD);
    this.live.push(this.left, this.right);
    this.bar = q.rest ? .93 : Math.min(1.27, q.lift - .53);
    const s = Math.sin(q.yaw), co = Math.cos(q.yaw);
    for (const [i, actor] of [this.left, this.right].entries()) {
      const side = i ? 1 : -1, fan = q.rest && ((time / 4) | 0) % 2 === i;
      const near = q.rest ? 1.24 : .76, behind = q.rest ? .31 : .3;
      const yaw = q.rest ? q.yaw - side * 1.34 : q.yaw;
      puts(actor, place(q.x + co * side * near - s * behind, q.z - s * side * near - co * behind, yaw,
        q.z > 133.3 && q.x > -6 ? 250.11 : 250.03), dt, q.rest ? fan ? 'fan' : active ? 'over' : 'listen' : this.grip);
    }
  }
}

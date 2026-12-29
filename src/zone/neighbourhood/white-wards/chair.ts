// The same two grips locate the hands and the handles on the chair. The
// legs clear a riser while walking, then descend as the player sets it down.
import type { Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { W } from '../../../districts/white-wards/paint';
import { figure, strokes } from '../../../districts/edge-gate-yard/paint';
import type { Paint, Shape } from '../../../look/parts/shape';
import type { Zone } from '../../open';
import type { Visit } from '../../visit';
import { caption, darkWard, Winder } from './breath';
import { near, post, stops, type Leg } from './places';

export const BRASS: Paint = { scan: 'plain', tint: [.69, .42, .14], wet: .38, metal: .53, grime: .2 };
export const CORD: Paint = { scan: 'plain', tint: [.62, .099, .042], wet: .3 };
export const PAPER: Paint = { scan: 'plain', tint: [.94, .8, .48], grime: .32 };
export const SET = .52;
const SIDE = .254, HEIGHT = .741;
export function number(s: Shape, n: number, width: number): void {
  const h = width * .59;
  s.box([-width / 2, 0, -.012], [width / 2, h * 1.24, .006], PAPER);
  s.box([-width / 2, .015, -.014], [width / 2, .026, .008], CORD);
  strokes(s, figure(n), [-width * .399, h * .25, .011], h * .89, h * .074, W.black);
}

export function seat(s: Shape, tag: boolean): void {
  // The cane insert sits flush at 46 cm, the press tag hangs from the back.
  s.box([-.23, .403, -.205], [.23, .453, .2], W.wood, { bevel: .014 });
  s.box([-.195, .443, -.18], [.195, .46, .18], tag ? W.wood : W.blanket);
  for (const x of [-SIDE, SIDE]) {
    const a = x * .86;
    s.tube([[a, .025, .179], [a, .45, -.152], [a, .89, -.216]], .022, W.chrome, 7, true);
    s.tube([[a, .024, -.17], [a, .428, .152], [x, HEIGHT, .139], [x, HEIGHT, -.191], [a, .685, -.201]], .019, BRASS, 8, true);
    for (const z of [-.17, .179]) s.tube([[a, 0, z], [a, .061, z]], .028, W.rubber, 6, true);
  }
  s.box([-.218, .691, -.237], [.218, .881, -.197], W.wood, { bevel: .013 });
  if (!tag) return;
  s.box([-.08, .881, -.264], [.08, .89, -.175], BRASS);
  for (const side of [-1, 1]) s.at([0, .67, side > 0 ? -.169 : -.269], side > 0 ? 0 : 180, () => number(s, 62, .217));
}

export function grip(p: Vec, facing: number, up: number) {
  const c = Math.cos(facing), s = Math.sin(facing), reach = .46 + (1 - up) * .086;
  const x = p.x + reach * s, z = p.z + reach * c, y = p.y + .324 * up - .03;
  const hand = (side: number) => ({ x: x + c * side, y: y + HEIGHT, z: z - s * side, curl: .83 });
  return { x, y, z, facing, left: hand(SIDE), right: hand(-SIDE) };
}

type Carry = { tag: boolean; held: ReturnType<typeof grip>; rest: number };
const lifting = new WeakMap<Visit, Carry>();
const winding = new WeakMap<Visit, Winder>();
export const carried = (v: Visit) => lifting.get(v);
export const turning = (v: Visit) => winding.get(v);
export const axle = post(7, -1.36, 4.123, 1.16);
export function windingGrip(p: Vec, facing: number, pull: number) {
  const c = Math.cos(facing), s = Math.sin(facing), reach = .424 + .065 * Math.cos(pull * Math.PI * 4);
  return { x: p.x + reach * s - .163 * c, y: p.y + 1.119 + .121 * Math.sin(pull * Math.PI * 4),
    z: p.z + reach * c + .163 * s, curl: .82 };
}

export function bearing(p: Vec, yaw: number, at: Vec): number {
  const x = at.x - p.x, z = at.z - p.z;
  return Math.atan2(x * Math.cos(yaw) - z * Math.sin(yaw), -x * Math.sin(yaw) - z * Math.cos(yaw));
}
export function direction(p: Vec, yaw: number, at: Vec): string {
  return ['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(bearing(p, yaw, at) * 4 / Math.PI) + 8) % 8]!;
}

export function carry(o: Zone, from: Leg, to: Leg, placed: () => void): Playing {
  const { game, visit, input } = o, h = game.hero, soft = h.soft, target = stops[to];
  const load: Carry = { tag: from === 'duplicate', held: grip(h.pos, h.facing, 0), rest: 0 };
  let age = 0, away = 0, released = false, cancel = 0, set = false;
  const ready = () => near(h.pos, target) && h.grounded;
  return {
    hands: 'walk', use: () => null,
    get prompt() {
      const here = ready();
      const word = here ? 'Set down' : 'Up ' + direction(h.pos, game.cam.yaw, target) + ' · pause';
      return { press: 'interact' as const, text: word + ' · ' + caption(), hold: SET, far: (here ? load.rest : cancel) / SET };
    },
    tick(dt) {
      age += dt;
      const hold = input.isHeld('interact');
      input.consume('interact');
      if (!hold) released = true;
      away = h.grounded ? 0 : away + dt;
      if (h.dead || h.st !== 'move' || o.fight.fighting || darkWard(game.scene) || away > .38 ||
          h.pos.y < stops[from].y - .84 || h.pos.y > target.y + .84 ||
          Math.hypot(h.pos.x - target.x, h.pos.z - target.z) > 9.8) return 'done';
      if (lifting.get(visit) !== load) { lifting.set(visit, load); h.soft = 'soft'; }
      const using = hold && released && age > .24;
      load.rest = ready() && using && Math.hypot(h.vel.x, h.vel.z) < .55 ? load.rest + dt : 0;
      cancel = !ready() && using ? cancel + dt : 0;
      load.held = grip(h.pos, h.facing, Math.min(1, age / .32) * Math.max(0, 1 - Math.max(load.rest, cancel) / SET));
      if (load.rest >= SET) { set = true; return 'done'; }
      return cancel >= SET ? 'done' : 'on';
    },
    body() {
      const { left, right } = load.held;
      return { pos: h.pos, facing: h.facing, grounded: h.grounded, vel: h.vel, mode: 'move', armed: false, action: null,
        contact: { left, right, weight: Math.min(1, age / .23), steady: .96, bow: .08 + .18 * load.rest / SET } };
    },
    stop() {
      if (lifting.get(visit) === load) {
        lifting.delete(visit);
        if (h.soft === 'soft') h.soft = soft;
      }
      input.letGo(); input.consume('interact', 9);
      if (set) { set = false; placed(); }
    },
  };
}

export function wind(o: Zone, done: () => void): Playing {
  const { game, input, visit } = o, w = new Winder(), h = game.hero;
  let ready = false, idle = 0, age = 0, signed = false;
  return {
    hands: 'walk', use: () => null,
    get prompt() { return { press: 'interact' as const, text: 'Hold to wind · ' + caption() + ' · move to leave', hold: .88, far: w.pull }; },
    tick(dt) {
      age += dt;
      const held = input.isHeld('interact');
      input.consume('interact');
      if (!held) ready = true;
      idle = ready && held ? 0 : idle + dt;
      if (idle > 14 || !near(h.pos, stops.reel) || !h.grounded || h.dead ||
          (age > .21 && Math.hypot(input.move.x, input.move.y) > .28) || o.fight.fighting || darkWard(game.scene)) return 'done';
      winding.set(visit, w);
      const angle = Math.atan2(axle.x - h.pos.x, axle.z - h.pos.z) - h.facing;
      h.facing += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1, dt * 7);
      signed = w.tick(dt, ready && held);
      return signed ? 'done' : 'on';
    },
    body() {
      return { pos: h.pos, facing: h.facing, grounded: h.grounded, vel: h.vel, mode: 'move', armed: false, lookAt: axle,
        contact: { right: windingGrip(h.pos, h.facing, w.pull), weight: .96, steady: .85, bow: .1 } };
    },
    stop() {
      if (winding.get(visit) === w) winding.delete(visit);
      input.letGo(); input.consume('interact', 9);
      if (signed) { signed = false; done(); }
    },
  };
}

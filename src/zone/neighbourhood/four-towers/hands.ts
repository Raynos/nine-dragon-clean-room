// The same pose places the hands, soup and trolley. Nothing here moves
// the player, starts a camera, or carries over after an interruption.
import type { Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import type { ContactPoint, HeroState } from '../../../hero/state';
import type { Zone } from '../../open';
import type { Visit } from '../../visit';
import { flash, gap, Load, SET, towards } from './route';
import { stops } from './stops';

const hands = new WeakMap<Visit, Load>();
export const held = (visit: Visit) => hands.get(visit);
const greetings = new WeakMap<Visit, number>();
export const greeting = (visit: Visit) => greetings.get(visit);

export function grasp(p: Vec, face: number, load: Load) {
  const c = Math.cos(face), s = Math.sin(face), cart = load.trip.load === 'cart';
  const dip = load.rest / SET;
  const forward = cart ? .75 : .389 + .09 * dip;
  const height = cart ? 0 : 1.071 - .121 * dip;
  const x = p.x + s * forward, y = p.y + height, z = p.z + c * forward;
  const side = (k: number): ContactPoint => {
    const u = cart ? k * .18 : k * .24;
    const ahead = cart ? -.366 : 0;
    const h = cart ? .968 : .057 + u * Math.sin(load.roll);
    return { x: x + c * u + s * ahead, y: y + h, z: z - s * u + c * ahead, curl: .85,
      palm: cart ? { fingers: [0, -1, 0], back: [s, 0, c] }
        : { fingers: [-k * c, 0, k * s], back: [0, -1, 0] } };
  };
  return { x, y, z, face, left: side(1), right: side(-1) };
}

export function carry(o: Zone, load: Load, finish: () => void): Playing {
  const { game, input, visit } = o, { hero } = game, { trip } = load;
  const cart = trip.load === 'cart', soft = hero.soft;
  let age = 0, released = false, cancel = 0, grace = 0, sound = 0, set = false;
  const ready = () => load.reaches(hero.pos) && hero.grounded;
  const loadWord = cart ? 'Park the trolley' : trip.to === 'hall' ? 'Set it on the slide' : 'Rest on the flag';
  const guide = () => {
    const { point } = load;
    if (load.seen) return 'Caught the light · stop';
    if (point.mirror && gap(hero.pos, point.at) < 4) return flash(visit.city.clock.now, load.occurrence)
      ? 'Mirror open · wait' : 'Shut · cross ' + towards(hero.pos, game.cam.yaw, point.at);
    if (ready()) return load.quiet ? loadWord : 'Stop to steady it';
    return point.name + ' ' + towards(hero.pos, game.cam.yaw, point.at);
  };
  return {
    hands: 'walk', use: () => null,
    get prompt() {
      const word = guide();
      if (ready()) return { press: 'interact' as const, text: word, hold: SET, far: load.rest / SET };
      return { press: 'interact' as const, text: 'to pause · ' + word, hold: .82, far: cancel / .82 };
    },
    tick(dt) {
      age += dt;
      const pressed = input.isHeld('interact');
      input.consume('interact');
      if (!pressed) released = true;
      if (!hero.grounded) grace += dt; else grace = 0;
      if (hero.dead || hero.st !== 'move' || grace >= .34 || o.fight.fighting ||
        Math.abs(hero.pos.y - stops[trip.from].y) > .96 || !load.onRoute(hero.pos)) return 'done';
      if (!hands.has(visit)) { hands.set(visit, load); hero.soft = 'soft'; }
      load.move(dt, hero.pos, hero.vel, hero.facing, visit.city.clock.now);
      sound -= dt;
      if (load.alarm > 0 && sound < 0) { game.sound(load.seen ? 'bell' : 'hit_metal', hero.pos); sound = 1.9; }
      const firm = released && pressed && age > .21;
      if (ready()) {
        cancel = 0;
        load.rest = firm && load.quiet && Math.hypot(hero.vel.x, hero.vel.z) < .45 ? load.rest + dt : 0;
        if (load.rest >= SET) { set = true; return 'done'; }
      } else {
        load.rest = 0;
        cancel = firm ? cancel + dt : 0;
        if (cancel >= .82) return 'done';
      }
      return 'on';
    },
    body(): HeroState {
      const { pos, facing, grounded, vel } = hero, { left, right } = grasp(pos, facing, load);
      return { pos, facing, grounded, vel, mode: 'move', armed: false, action: null,
        contact: { left, right, weight: Math.min(1, age / .28), steady: .95, bow: .06 + .16 * load.rest / SET } };
    },
    stop() {
      if (hands.get(visit) === load) {
        hands.delete(visit);
        if (hero.soft === 'soft') hero.soft = soft;
      }
      input.letGo(); input.consume('interact', 9);
      if (set) finish();
    },
  };
}

export function nod(o: Zone): Playing {
  const { hero } = o.game;
  let t = 0;
  return {
    hands: 'none',
    tick(dt) {
      t += dt;
      greetings.set(o.visit, t);
      return t >= 1.25 ? 'done' : 'on';
    },
    body() {
      const { pos, facing, grounded, vel } = hero;
      return { pos, facing, grounded, vel, mode: 'move', armed: false, action: { name: 'nod', t } };
    },
    stop() { greetings.delete(o.visit); o.input.letGo(); },
  };
}

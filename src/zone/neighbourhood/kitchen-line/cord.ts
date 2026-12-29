// The short cord has its own hook outside the original bowl lift. The
// pocket of air between the parapet and the steel face is 1.23 m deep.
import type { Lens, Playing } from '../../../../pages/one/types';
import type { Vec } from '../../../core/hook';
import { HANDS, reserved, trainAt, type KitchenRail } from '../../../districts/kitchen-line/empty-stop-rail';
import type { Zone } from '../../open';
import { stops } from './places';

export const BASE = { x: -163.83, y: 270.49, z: -5.43 };
export const RISE = 8.62;
const LIFT = 2.85, PASS = 2.36;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const ease = (at: number) => { const t = clamp(at); return t * t * (3 - 2 * t); };

// The receiving boy can take it by the basket at his left, turn it over
// the guard rail and rest it on the long paddle through the open sash.
const path = [
  [BASE.x, BASE.y + RISE, BASE.z],
  [-164.84, 279.30, -4.88], [-164.68, 279.59, -4.13],
  [HANDS, 280.79, -3.12], [HANDS, 280.79, -1.94],
  [HANDS, 280.83, -.67], [HANDS, 280.79, 1.31],
] as const;
export function bowlAt(up: number, through: number): Vec {
  const u = clamp(through) * (path.length - 1);
  const i = Math.min(path.length - 2, Math.floor(u)), a = path[i]!, b = path[i + 1]!;
  const t = u - i;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t - RISE * (1 - up),
    z: a[2] + (b[2] - a[2]) * t };
}

/** Stay in front of the lantern string for the first two metres, then
 * pull back to frame both hands above the parapet. No change to free look. */
export function followBowl(up: number, through: number, tall: boolean): Lens {
  const out = ease((up - .23) / .48), pass = ease(through * 2);
  const eye = { x: -161.31 - 1.49 * out, y: BASE.y + RISE * up + 1.34 + .51 * pass,
    z: -6.36 - (tall ? 2.64 : 2.08) * out };
  const target = bowlAt(up, Math.min(.68, through));
  const x = eye.x - (target.x - .23 * out), z = eye.z - (target.z + .31 * out);
  const y = target.y + .26 + .51 * out - .38 * pass;
  return { eye, look: { yaw: Math.atan2(x, z), pitch: Math.atan2(y - eye.y, Math.hypot(x, z)) },
    fov: tall ? 70 : 55 };
}

const ropes = new WeakMap<object, Cord>();
export const cordAt = (hero: object) => ropes.get(hero);

export class Cord {
  up = 0;
  through = 0;
  lifting = false;
  served = false;
  late = false;

  hang(hero: object) {
    ropes.set(hero, this);
    return () => {
      if (ropes.get(hero) === this) ropes.delete(hero);
      this.lifting = false;
    };
  }

  lower(dt: number): void {
    if (this.lifting) return;
    this.through = 0;
    this.up = Math.max(0, this.up - dt / 1.7);
  }

  pull(o: Zone, train: KitchenRail): Playing {
    const tray = this, { game, input, fight } = o, { hero } = game;
    let stopped = false, creaks = 0;
    tray.served = tray.late = false;
    const clear = () => !stopped && !hero.dead && hero.grounded && !fight.fighting &&
      o.near(stops.cord, 1.72) && !reserved() && trainAt(hero) === train && cordAt(hero) === tray;
    return {
      hands: 'all',
      get prompt() {
        if (stopped) return null;
        const text = tray.through ? 'Hold for the far hand' : tray.up < 1 ? 'Hold to lift · release to lower' :
          train.signal('open') ? 'Keep pulling' : 'Wait for the white sleeve · release to lower';
        return { press: 'interact' as const, text };
      },
      tick(dt) {
        if (!clear()) return 'done';
        if (train.signal('missed')) { tray.late = true; return 'done'; }
        if (!input.isHeld('interact')) return 'done';
        tray.lifting = true;
        if (tray.up < 1) {
          tray.up = clamp(tray.up + dt / LIFT);
          if ((creaks += dt) > .55) { creaks = 0; game.sound('rustle', stops.cord); }
        } else if (train.signal('open') && (tray.through || train.left >= PASS + .28)) {
          if (!tray.through) game.sound('lever', stops.cord);
          tray.through = clamp(tray.through + dt / PASS);
          if (tray.through === 1) { tray.served = true; return 'done'; }
        }
        return 'on';
      },
      lens() {
        return tray.lifting && clear() ? followBowl(tray.up, tray.through, game.camera.aspect < 1) : null;
      },
      stop() {
        stopped = true;
        tray.lifting = false;
        input.consume('interact', 9);
      },
    };
  }
}

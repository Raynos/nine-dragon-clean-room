// Mission 7, "Glide back to the gap": off the hoist under Kang's umbrella, two hundred metres down in three goes. Each time it gives out: it carries him level at first, then
// goes down with him, as steeply as the next roof asks for. So whoever steers for the red lamp comes down on that roof, and whoever turns away is carried on until he turns back.
import type { Beat } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
import type { Goes } from '../plain';
import { DOOR, lampOf, ROOFS } from './roofs';

/** how fast it goes down with him at the most (m/s), over how long it begins to (s), and how gently he lands: the last metres of height, and the speed there */
export const GIVES = { most: 13, over: 1.1, last: 7, lands: 4.5 } as const;
const flat = (a: Vec, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** What the umbrella does now, `t` s after it opened: down (m/s), and how much of its speed forward is left. It aims at a spot 1.5 m this side of the roof's middle */
export function gives(high: number, far: number, t: number): { down: number; on: number } {
  const d = Math.max(1.5, far - 1.5), want = (high * M.glideSpeed) / d, k = Math.min(1, t / GIVES.over), steep = Math.min(GIVES.most, Math.max(M.glideSink, want)), soft = high < GIVES.last && d < 9 ? Math.min(steep, GIVES.lands) : steep;
  const down = M.glideSink + (soft - M.glideSink) * k; return { down, on: want > down ? Math.max(0.25, down / want) : 1 };
}

export const glide: Beat = ({ game, fresh }) => {
  const { hero, marks } = game; hero.umbrella = true; if (fresh) { game.put('start'); /* (down there is the lamp, and the town: straight ahead there is only sky) */ game.cam.pitch = -0.42; }
  let on = 0, air = 0, open = 0, gone = false, flown = false; const door = { x: DOOR.x + 1, y: 0, z: DOOR.z };
  // (which roof he stands on, or -1)
  const stands = (): number => (hero.grounded ? ROOFS.findIndex((r) => Math.abs(hero.pos.y - r.y) < 1.2 && flat(hero.pos, r) < Math.hypot(r.hx, r.hz) + 0.5) : -1);
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    hands: 'walk', get to() { return on < 3 ? ROOFS[on]! : door; },
    get todo() { return on === 3 ? { text: 'Go to the door', at: { ...door, y: 1.8 } } : { text: hero.st === 'glide' ? 'Steer for the red lamp' : 'Jump, and open the umbrella', at: lampOf(on) }; },
    get prompt() { return air > 0.25 && !flown ? { press: 'jump' as const, text: 'Hold: the umbrella' } : null; },
    tick(dt) {
      const { pos, vel } = hero, gliding = hero.st === 'glide', at = stands(); air = hero.grounded || gliding ? 0 : air + dt; if (at >= on) on = at + 1;
      if (gliding && on < 3) {
        const r = ROOFS[on]!, { down, on: ahead } = gives(pos.y - r.y, flat(pos, r), (open += dt)); flown = true; vel.y = -down; if (ahead < 1) { vel.x *= ahead ** 0.12; vel.z *= ahead ** 0.12; }
        if (!gone && open > 0.5 && down > 5) { gone = true; game.sound('umbrella_close', pos); }
      } else if (!gliding) { open = 0; gone = false; }
      // (below the roof he was going to: once more from where he jumped)
      const floor = on < 3 ? ROOFS[on]!.y : 0; if (pos.y < floor - 7 || hero.dead) { hero.fold(); game.put(on ? `roof${on}` : 'start'); air = open = 0; gone = false; }
      return on === 3 && hero.grounded && pos.y > -1 && flat(pos, door) < 1.1 ? 'done' : 'on';
    },
    skip() { hero.fold(); if (on < 3) { on++; game.put(`roof${on}`); } else game.put(marks.door); },
    stop() { hero.umbrella = false; hero.fold(); },
  };
  return playing;
};

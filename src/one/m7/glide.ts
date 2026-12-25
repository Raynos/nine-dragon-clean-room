// Mission 7, "Glide back to the gap": off the hoist under Kang's umbrella, two hundred metres down in three goes, over real roofs of the city (its own metres). Each time it gives out: it carries him level at first, then
// goes down with him, as steeply as the next roof asks for. So whoever steers for the red lamp comes down on that roof, and whoever turns away is carried on until he turns back.
import type { Beat, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { M } from '../../metrics';
import type { Goes } from '../plain';
import { HOIST, HUT, HUT_FRONT, LAMPS, RAILS, ROOFS } from './where';

/** how fast it goes down with him at the most (m/s), over how long it begins to (s), and how gently he lands: the last metres of height, and the speed there */
export const GIVES = { most: 13, over: 1.1, last: 7, lands: 4.5 } as const;
const flat = (a: Vec, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
/** What the umbrella does now, `t` s after it opened: down (m/s), and how much of its speed forward is left. It aims at a spot 1.5 m this side of the roof's middle */
export function gives(high: number, far: number, t: number): { down: number; on: number } {
  const d = Math.max(1.5, far - 1.5), want = (high * M.glideSpeed) / d, k = Math.min(1, t / GIVES.over), steep = Math.min(GIVES.most, Math.max(M.glideSink, want)), soft = high < GIVES.last && d < 9 ? Math.min(steep, GIVES.lands) : steep;
  const down = M.glideSink + (soft - M.glideSink) * k; return { down, on: want > down ? Math.max(0.25, down / want) : 1 };
}

/** where he begins each of the three, and begins it again: the hoist, and the two roofs on the way, each time looking at the next */
const FROM: readonly Vec[] = [RAILS.to(HOIST.x, HOIST.y + 0.05, HOIST.z + 0.3), ...ROOFS.slice(0, 2).map((r) => ({ x: r.x, y: r.y + 0.05, z: r.z }))];
export const starts = (i: number): Mark => { const at = FROM[i]!, to = ROOFS[i]!; return { at, facing: Math.atan2(to.x - at.x, to.z - at.z) }; };
/** The edge of the rock lies between the second roof and the last, 27 m over that one. Straight down on to it he struck the rock each time, 1 m under its edge, and began again for good: first out over the edge, to a point in
 *  the air behind it, and once he is past it (x) down */
export const ROUND = { on: 2, by: { x: 165, y: 258, z: 10 }, past: 169.5 } as const;
/** s he may stand on some other roof on the way before he is set back */ const LOST = 6;
export const glide = (city: Game, /** the place there is made */ comes: (at: Vec) => Promise<void>): Beat => ({ fresh }) => {
  const { hero } = city, rides = city.aboard, end: Mark = { at: HUT_FRONT, facing: HUT.out + Math.PI }; hero.umbrella = true; /* (on the way he is over closed ground: this beat catches him, not the city's border) */ city.aboard = () => true;
  let on = 0, air = 0, open = 0, gone = false, lost = 0, past = false; /** what the umbrella carries him to, and the arrow shows */ const aim = (): Vec => (on === ROUND.on && !past ? ROUND.by : ROOFS[on]!); const begins = (i: number): void => { hero.fold(); city.put(i < 3 ? starts(i) : end); /* (down there is the lamp, and the town: straight ahead there is only sky) */ city.cam.pitch = -0.42; air = open = lost = 0; gone = past = false; if (i < 3) void comes(ROOFS[i]!); };
  if (fresh || flat(hero.pos, FROM[0]!) > 3) begins(0); else void comes(ROOFS[0]!); void comes(ROOFS[1]!);
  const stands = (): number => (hero.grounded ? ROOFS.findIndex((r) => hero.pos.y > r.y - 1.2 && hero.pos.y < r.y + r.over && flat(hero.pos, r) < r.r) : -1);
  const playing: Goes & { readonly todo: { text: string; at?: Vec } | null } = {
    hands: 'walk', /* (he flies there: by the streets it was 1,080 m, and more with every metre he steered right) */ get to() { return on < 3 ? { ...aim(), sees: true as const } : HUT_FRONT; },
    get todo() { return on === 3 ? { text: 'Go to the door', at: { ...HUT_FRONT, y: HUT_FRONT.y + 1.8 } } : { text: hero.st === 'glide' ? 'Steer for the red lamp' : 'Jump, and open the umbrella', at: LAMPS[on]! }; },
    /** (before he leaps, not when he is already falling) */
    get prompt() { return hero.st === 'hang' ? { press: 'jump' as const, text: 'Jump' } : air > 0.25 ? { press: 'jump' as const, text: 'Hold: the umbrella' } : on < 3 && hero.grounded && (on ? stands() === on - 1 : flat(hero.pos, FROM[0]!) < 6) ? { press: 'jump' as const, text: 'Jump, and hold: the umbrella' } : null; },
    tick(dt) {
      const { pos, vel } = hero, gliding = hero.st === 'glide', at = stands(); air = hero.grounded || gliding || hero.st === 'hang' ? 0 : air + dt; if (at >= on && on < 3) { on = at + 1; if (on < 3) void comes(ROOFS[on]!); }
      if (on === ROUND.on && pos.x < ROUND.past) past = true;
      if (gliding && on < 3) {
        const r = aim(), { down, on: ahead } = gives(pos.y - r.y, flat(pos, r), (open += dt)); vel.y = -down; if (ahead < 1) { vel.x *= ahead ** 0.12; vel.z *= ahead ** 0.12; }
        if (!gone && open > 0.5 && down > 5) { gone = true; city.sound('umbrella_close', pos); }
      } else if (!gliding) { open = 0; gone = false; }
      // (below the roof he was going to, or too long on one that is none of the three: once more from where he jumped)
      const other = /* (or he hangs by his hands on something there: he hung at the second roof for 40 s, and the hint said to hold the umbrella) */ (hero.grounded || hero.st === 'hang') && on < 3 && at < 0 && flat(pos, FROM[on]!) > HOIST.half + 1.5; lost = other ? lost + dt : 0; if (pos.y < (on < 3 ? ROOFS[on]!.y : ROOFS[2]!.y) - 7 || hero.dead || lost > LOST) begins(on);
      return on === 3 && hero.grounded && Math.abs(pos.y - HUT_FRONT.y) < 1.5 && flat(pos, HUT_FRONT) < 1.1 ? 'done' : 'on';
    },
    skip() { if (on < 3) on++; begins(on); }, stop() { hero.umbrella = false; hero.fold(); city.aboard = rides; },
  };
  return playing;
};

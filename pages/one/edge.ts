// Off the edge of a place with nothing under it. A city's ground may still come in as he nears it, so src/move lets him fall to the end of the world,
// 300 m down: ten seconds of nothing. A mission's place is all there at once, and here he is over it as soon as nothing can catch him.
import type { Climber } from '../../src/move/climber';

/** so far he has fallen, or is under the lowest spot of the place, before anybody asks (m) */
export const GONE = 9;
/** `low`: the height of that lowest spot; `gone`: the height the place itself names, for a floor nobody comes up from */
/* Under the umbrella he steers, however fast it goes down with him: that is no fall. (Mission 7's glide was cut off here 8 m over its first roof, every time) */
export function offTheEdge(hero: Climber, low: number, gone = -Infinity): boolean {
  const { pos } = hero; if (!hero.dead && !hero.hook && pos.y < gone) return true; if (hero.grounded || hero.dead || hero.hook || hero.vel.y >= 0 || ((hero.drop < GONE || hero.st === 'glide') && pos.y > low - GONE)) return false;
  // (straight down, and past the arms of whatever only slows him)
  return !hero.catches.foresee({ ...pos }, { x: 0, y: 0, z: 0 }, hero.drop, 300, true);
}

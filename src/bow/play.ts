import type { Lens, PlayedGame, Playing } from '../../pages/one/types';
import { RULES } from '../combat/data';
import type { Vec } from '../core/hook';
import type { Input } from '../core/input';
import type { Arc } from './arc';

type Stage = Pick<PlayedGame, 'fight' | 'armed' | 'cam' | 'filmed'> & {
  hero: Pick<PlayedGame['hero'], 'people' | 'swordFree'>;
  rides: { carrying: { onTop: boolean } | null };
};
const released = new WeakMap<Arc, number>();

/** A passenger has no free hands. The roofs of the running trains are
 * fighting ground in their own right, including the King's rematch. */
export function bowHands(g: Stage, input: Pick<Input, 'consume' | 'releases' | 'blocked' | 'rangedMode'>, hands: Playing['hands'], roof?: string): void {
  const { fighter } = g.fight, { arc } = fighter;
  input.consume('nextRanged');
  if (!arc) { input.rangedMode = false; input.consume('holster'); return; }
  const ride = g.rides.carrying;
  arc.restriction = roof ? roof :
    roof === undefined && ride && !ride.onTop ? 'Step off the ride to draw.' :
    roof === undefined && (g.hero.people.length || !g.hero.swordFree) ? 'Free both hands to draw.' :
    !g.armed || fighter.instead ? 'This exchange needs empty hands.' :
    hands !== 'all' || g.filmed || input.blocked ? 'Finish this exchange before drawing.' :
    g.fight.boss.holds ? 'Break the hold before drawing.' : '';
  const before = released.get(arc);
  released.set(arc, input.releases);
  if (arc.restriction || before !== undefined && before !== input.releases) {
    if (arc.drawn || arc.banked) arc.cancel();
    if (input.consume('holster')) arc.explain();
  }
  input.rangedMode = arc.drawn;
}

/** Keep the familiar action on the very next press, including a press
 * between a dodge and the following tick. */
export function bowMode(g: Pick<Stage, 'cam' | 'fight'>, input: Input): void {
  g.cam.aims = input.rangedMode = !!g.fight.fighter.arc?.drawn;
}

/** Leave the spring and its travel arm running. Stowing restores the very
 * same lens, without a second orbit or a correction to the player's aim.
 * On the train feet and look are expressed in the interpolated car frame. */
export function bowLens(arc: Arc | undefined, feet: Vec, look: Lens['look'], given?: Lens | null): Lens | null {
  if (given) {
    if (arc?.drawn) arc.cancel();
    return given;
  }
  if (!arc?.drawn) return null;
  const { x, y, z } = feet;
  return { eye: { x, y: y + RULES.eyeHeight, z }, look, near: .035, fov: 66 - 22 * arc.fight.fighter.sights, hero: false };
}

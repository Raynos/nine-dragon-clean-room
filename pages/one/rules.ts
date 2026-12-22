// Where the page may let him die or lose. On 22 December the rule for falls off the car also struck in C3, where he falls off it because he
// should: black in the middle of the film, and the film again from its beginning. So both rules ask here first.
import type { Playing } from './types';

/** he can be beaten, or left alone for too long, and the beat begins again. Not in a film, nor in a talk, nor while a film's lens looks on */
export const mayLose = (p: Pick<Playing, 'film' | 'hands'> | null, filmed = false): boolean => !!p && !p.film && !filmed && p.hands !== 'none';
/** a fall off the car is over after so many metres. The duel puts him back by itself */
export const mayFall = (p: Pick<Playing, 'film' | 'hands' | 'duel'> | null, filmed = false): boolean => mayLose(p, filmed) && !p!.duel;
/** What a beat's tick says, as the page takes it. A deadly fall is no lost beat: he is back where he left the ground, with the same men, even if the
 *  beat itself calls it lost because he is down; only where a beat says `fallLoses` it is. `alone`: he has been where no man can reach him for too long */
export function verdict(is: ReturnType<Playing['tick']>, p: Pick<Playing, 'film' | 'hands' | 'duel' | 'fallLoses'>, game: { readonly lost: boolean; readonly filmed: boolean; readonly hero: { readonly dead: boolean } }, alone: () => boolean): ReturnType<Playing['tick']> {
  if (is === 'lost') return game.hero.dead && mayFall(p, game.filmed) && !p.fallLoses ? 'on' : is;
  return is === 'on' && mayLose(p, game.filmed) && (game.lost || alone()) ? 'lost' : is;
}

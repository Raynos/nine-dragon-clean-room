// Where the page may let him die or lose. On 22 December the rule for falls off the car also struck in C3, where he falls off it because he
// should: black in the middle of the film, and the film again from its beginning. So both rules ask here first.
import type { Playing } from './types';

/** he can be beaten, or left alone for too long, and the beat begins again. Not in a film, nor in a talk, nor while a film's lens looks on */
export const mayLose = (p: Pick<Playing, 'film' | 'hands'> | null, filmed = false): boolean => !!p && !p.film && !filmed && p.hands !== 'none';
/** a fall off the car is over after so many metres. The duel puts him back by itself */
export const mayFall = (p: Pick<Playing, 'film' | 'hands' | 'duel'> | null, filmed = false): boolean => mayLose(p, filmed) && !p!.duel;

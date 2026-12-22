import type { Action, Input } from '../core/input';
import type { Hands } from './ask';

/** the game's own buttons, as a press asks after them */
export const handsOf = (input: Pick<Input, 'isHeld' | 'consume'>): Hands => ({ held: (b) => input.isHeld(b as Action), hit: (b, early) => input.consume(b as Action, early) });

// One line for the start of each fight on this page: what is in his way, and what to do about it. The game itself does not say
// this; there the button is shown once at most, and only to somebody who has not found it (moves/hints.ts). {aside} is said
// in the words of what he plays on (moves/words.ts), and `ways` are the presses it takes, in their order.
import type { WayId } from '../../core/sheet';

export interface Line { ways: readonly WayId[]; next: string; zhen: string }
export const LINES: Readonly<Record<string, Line>> = {
  slide: { ways: ['dodge'], next: 'The gate stops at his knees. Dash under it.', zhen: 'When her shoulder drops, dash into it.' },
  stop: { ways: ['parry'], next: 'There is no room to step aside. Stand still and hold.', zhen: 'When her back heel lifts, stand still and hold.' },
  listen: { ways: ['parry'], next: 'The lamps are out. Stand still, hold, and listen.', zhen: 'The blow is under her robe. Stand still and hold.' },
  inch: { ways: ['attack'], next: 'The brass is live. Stop at the end of your reach, and strike.', zhen: 'When her back comes round, stop at the end of your reach, and strike.' },
  wrap: { ways: ['parry', 'heavy'], next: 'Parry his sword, then a heavy blow.', zhen: 'Parry her cut, then a heavy blow.' },
  'false-cut': { ways: ['heavy', 'attack'], next: 'He parries everything. Begin a heavy blow, and let it go into a light one.', zhen: 'Her sword is ready. Begin a heavy blow, and let it go into a light one.' },
  break: { ways: ['heavy'], next: 'He does not stop striking. Put a heavy blow through a light one.', zhen: 'When she cuts, put a heavy blow through it.' },
  turn: { ways: ['parry'], next: 'He is all shield in front. Parry, then {aside}.', zhen: 'Parry her cut, then {aside}.' },
  change: { ways: ['attack'], next: 'He covers one side. Cut, then {aside} and cut again.', zhen: 'Her left side is open. Cut, then {aside} and cut again.' },
  pull: { ways: ['grapple'], next: 'His pole keeps you out. Hook him as he comes.', zhen: 'When she thrusts, hook her as she comes.' },
  drop: { ways: ['jump', 'attack'], next: 'He is covered from the front. Jump, and strike as you fall.', zhen: 'Her sword is before her, not over her. Jump, and strike as you fall.' },
  draw: { ways: ['heavy'], next: 'He waits for you. Hold a heavy blow until the steel rings.', zhen: 'When she waits, hold a heavy blow until the steel rings.' },
};
/** how long it stands (s): gone before the game's own prompt could come */
export const STANDS = 5.5;

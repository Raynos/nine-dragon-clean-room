// One line for the start of each fight on this page: what is in his way, and what to do about it. The game itself does not say
// this; there the button is shown once at most, and only to somebody who has not found it (moves/hints.ts).
import type { WayId } from '../../core/sheet';

export interface Line { way: WayId; next: string; zhen: string }
export const LINES: Readonly<Record<string, Line>> = {
  slide: { way: 'dodge', next: 'The gate stops at his knees. Dash under it.', zhen: 'When her shoulder drops, dash into it.' },
  stop: { way: 'parry', next: 'There is no room to step aside. Stand still and hold.', zhen: 'When her back heel lifts, stand still and hold.' },
  listen: { way: 'parry', next: 'The lamps are out. Stand still, hold, and hear him.', zhen: 'The blow is under her robe. Stand still and hold.' },
  inch: { way: 'attack', next: 'The brass is live. Strike from the end of your reach.', zhen: 'When her back comes round, strike from the end of your reach.' },
  wrap: { way: 'heavy', next: 'Parry his sword, then a heavy blow.', zhen: 'Parry her cut, then a heavy blow.' },
  'false-cut': { way: 'heavy', next: 'He parries everything. Begin a heavy blow, and let it go into a light one.', zhen: 'Her sword is ready. Begin a heavy blow, and let it go into a light one.' },
  break: { way: 'heavy', next: 'He does not stop striking. Put a heavy blow through a light one.', zhen: 'When she cuts, put a heavy blow through it.' },
  turn: { way: 'parry', next: 'He is all shield in front. Parry, then lean the stick.', zhen: 'Parry her cut, then lean the stick.' },
  change: { way: 'attack', next: 'He covers one side. Lean the stick for the second cut.', zhen: 'Her left side is open. Lean the stick for the second cut.' },
  pull: { way: 'grapple', next: 'His pole keeps you out. Hook him as he comes.', zhen: 'When she thrusts, hook her as she comes.' },
  drop: { way: 'attack', next: 'He is covered from the front. Jump, and strike as you fall.', zhen: 'Her sword is before her, not over her. Jump, and strike as you fall.' },
  draw: { way: 'heavy', next: 'He waits for you. Hold a heavy blow until the steel rings.', zhen: 'When she waits, hold a heavy blow until the steel rings.' },
};
/** how long it stands (s): gone before the game's own prompt could come */
export const STANDS = 5.5;

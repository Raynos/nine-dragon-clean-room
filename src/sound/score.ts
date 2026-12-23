// What plays when: the one list of the game's music. To change a piece, change its line here and nothing else.
//   'made:x'   is computed in code (made.ts): stand-ins, no recording and no model in them
//   'x'        is src/sound/files/loops/x.json with its layers beside it, as tools/sound/pack.mjs writes them
import type { Tune } from './deck';

/** `up`: how loud each layer is. A layer that is not named is silent */
export interface Entry { play: string; up: Readonly<Record<string, number>>; /** the same while they only look for him */ seen?: Readonly<Record<string, number>> }

/** by height (m), lowest first: each from there up to the next */
export const HEIGHTS: readonly (Entry & { from: number })[] = [
  { from: -Infinity, play: 'made:under', up: { bed: 0.8, tune: 0.7 } },
  { from: 120, play: 'made:street', up: { bed: 0.6, tune: 0.8, beat: 0.6 } },
  // (not 250, where the square lies: whoever came up the stairs to it kept the music of the streets)
  { from: 240, play: 'made:high', up: { bed: 0.6, tune: 0.9 } },
];
export const FIGHT: Entry = { play: 'made:fight', seen: { drums: 0.55, bass: 0.6 }, up: { drums: 0.9, bass: 0.8, tune: 0.8 } };

export const PIECES: readonly string[] = [...new Set([...HEIGHTS.map((h) => h.play), FIGHT.play])];
export type Book = ReadonlyMap<string, Tune>;
